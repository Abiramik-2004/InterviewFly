import { app, BrowserWindow, ipcMain, protocol, safeStorage, session, shell } from 'electron'
import path from 'node:path'
import fs from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// `electron . --dev` talks to the Vite dev server; everything else uses the built files.
const isDev = !app.isPackaged && process.argv.includes('--dev')
const DEV_URL = 'http://localhost:5173'
const APP_ORIGIN = 'app://bundle'
const DIST = path.join(__dirname, '..', 'dist')

const KEY_NAMES = ['groq', 'gemini', 'deepgram']

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "connect-src 'self' https://api.groq.com https://generativelanguage.googleapis.com https://api.deepgram.com wss://api.deepgram.com",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-src 'none'",
  "form-action 'none'",
].join('; ')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
}

// Must run before the app is ready.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
])

const isTrustedUrl = (url = '') =>
  url.startsWith(APP_ORIGIN + '/') || (isDev && url.startsWith(DEV_URL))

// ---------- Serve the built app from app://bundle/ (safer than file://) ----------
function registerAppProtocol() {
  protocol.handle('app', async (request) => {
    const url = new URL(request.url)
    if (url.host !== 'bundle') return new Response('Not found', { status: 404 })

    let rel = decodeURIComponent(url.pathname)
    if (rel === '/') rel = '/index.html'

    const full = path.normalize(path.join(DIST, rel))
    if (!full.startsWith(DIST + path.sep)) return new Response('Forbidden', { status: 403 }) // path traversal guard

    try {
      const data = await fs.readFile(full)
      return new Response(data, {
        headers: {
          'Content-Type': MIME[path.extname(full).toLowerCase()] ?? 'application/octet-stream',
          'Content-Security-Policy': CSP,
        },
      })
    } catch {
      return new Response('Not found', { status: 404 })
    }
  })
}

// ---------- API keys, encrypted with the OS (Windows DPAPI) ----------
const keyFile = () => path.join(app.getPath('userData'), 'keys.json')
let lock = Promise.resolve()
const serialized = (fn) => (lock = lock.then(fn, fn))

async function readStore() {
  try {
    const obj = JSON.parse(await fs.readFile(keyFile(), 'utf8'))
    return obj && typeof obj === 'object' ? obj : {}
  } catch {
    return {}
  }
}

async function writeStore(obj) {
  const tmp = keyFile() + '.tmp'
  await fs.writeFile(tmp, JSON.stringify(obj), { mode: 0o600 })
  await fs.rename(tmp, keyFile())
}

function assertTrusted(event) {
  if (!isTrustedUrl(event.senderFrame?.url)) throw new Error('Untrusted sender')
}

function assertName(name) {
  if (!KEY_NAMES.includes(name)) throw new Error('Unknown key name')
}

function registerIpc() {
  ipcMain.handle('keys:status', async (event) => {
    assertTrusted(event)
    const store = await readStore()
    return {
      available: safeStorage.isEncryptionAvailable(),
      saved: Object.fromEntries(KEY_NAMES.map((n) => [n, typeof store[n] === 'string' && store[n].length > 0])),
    }
  })

  ipcMain.handle('keys:get', async (event, name) => {
    assertTrusted(event)
    assertName(name)
    if (!safeStorage.isEncryptionAvailable()) return ''
    const store = await readStore()
    if (!store[name]) return ''
    try {
      return safeStorage.decryptString(Buffer.from(store[name], 'base64'))
    } catch {
      return '' // e.g. the file was copied from another Windows account
    }
  })

  ipcMain.handle('keys:set', (event, name, value) => {
    assertTrusted(event)
    assertName(name)
    const v = typeof value === 'string' ? value.trim() : ''
    if (v.length < 8 || v.length > 512 || /\s/.test(v)) throw new Error('That does not look like a valid key.')
    if (!safeStorage.isEncryptionAvailable()) {
      throw new Error('Secure storage is not available on this device, so the key was NOT saved.')
    }
    return serialized(async () => {
      const store = await readStore()
      store[name] = safeStorage.encryptString(v).toString('base64')
      await writeStore(store)
    })
  })

  ipcMain.handle('keys:remove', (event, name) => {
    assertTrusted(event)
    assertName(name)
    return serialized(async () => {
      const store = await readStore()
      delete store[name]
      await writeStore(store)
    })
  })
}

// ---------- Permissions: only the microphone, only for our own pages ----------
function lockDownPermissions() {
  const ses = session.defaultSession
  ses.setPermissionRequestHandler((_wc, permission, callback, details) => {
    const audioOnly = (details.mediaTypes ?? []).every((t) => t === 'audio')
    callback(permission === 'media' && audioOnly && isTrustedUrl(details.requestingUrl))
  })
  ses.setPermissionCheckHandler((_wc, permission, origin) => permission === 'media' && isTrustedUrl(origin))
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1100,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    show: false,
    backgroundColor: '#0f172a',
    title: 'InterviewFly',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  win.once('ready-to-show', () => win.show())

  // Links open in the normal browser; the app window never navigates away.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (event, url) => {
    if (!isTrustedUrl(url)) event.preventDefault()
  })

  if (!isDev) win.removeMenu()
  win.loadURL(isDev ? DEV_URL : `${APP_ORIGIN}/index.html`)
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows()
    if (win) {
      if (win.isMinimized()) win.restore()
      win.focus()
    }
  })

  app.whenReady().then(() => {
    app.setAppUserModelId('com.interviewfly.app')
    if (!isDev) registerAppProtocol()
    registerIpc()
    lockDownPermissions()
    createWindow()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}