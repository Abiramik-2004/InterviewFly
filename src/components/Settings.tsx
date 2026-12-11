import { useEffect, useState } from 'react'
import {
  KEY_NAMES,
  getKey,
  isDesktop,
  keyStatus,
  removeKey,
  saveKey,
  testKey,
  type KeyName,
  type KeyStatus,
} from '../lib/keys'

const INFO: Record<KeyName, { label: string; use: string; where: string }> = {
  groq: { label: 'Groq', use: 'Interview questions, grading, chat', where: 'console.groq.com → API Keys' },
  gemini: { label: 'Google Gemini', use: 'Problem helper (screenshots)', where: 'aistudio.google.com/apikey' },
  deepgram: { label: 'Deepgram', use: 'Voice answers (speech-to-text)', where: 'console.deepgram.com → API Keys' },
}

function KeyRow({ name, saved, canSave, onChanged }: { name: KeyName; saved: boolean; canSave: boolean; onChanged: () => void }) {
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null)
  const info = INFO[name]

  async function test() {
    setBusy(true)
    setResult(null)
    const candidate = value.trim()
    // Test what is typed; with an empty box, test the saved key
    const key = candidate || (await getKey(name))
    setResult(await testKey(name, key))
    setBusy(false)
  }

  async function save() {
    setBusy(true)
    setResult(null)
    try {
      await saveKey(name, value)
      setValue('')
      setResult({ ok: true, message: 'Saved.' })
      onChanged()
    } catch (e) {
      setResult({ ok: false, message: (e as Error).message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '') })
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!window.confirm(`Remove the saved ${info.label} key?`)) return
    await removeKey(name)
    setResult({ ok: true, message: 'Removed.' })
    onChanged()
  }

  return (
    <div className="bg-slate-800 rounded-xl p-4 space-y-3">
      <div className="flex justify-between gap-3">
        <div>
          <p className="font-semibold">{info.label}</p>
          <p className="text-xs text-slate-400">
            {info.use} · get a key at {info.where}
          </p>
        </div>
        <span className={`text-xs h-fit px-2 py-1 rounded ${saved ? 'bg-green-900 text-green-300' : 'bg-slate-700 text-slate-400'}`}>
          {saved ? 'Saved' : 'Not set'}
        </span>
      </div>

      <input
        type="password"
        value={value}
        onChange={(e) => {
          setValue(e.target.value)
          setResult(null)
        }}
        autoComplete="off"
        spellCheck={false}
        placeholder={saved ? 'Saved. Paste a new key to replace it' : 'Paste your key'}
        className="w-full bg-slate-900 rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={save}
          disabled={busy || !value.trim() || !canSave}
          className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 px-4 py-1.5 rounded-lg text-sm"
        >
          Save
        </button>
        <button
          onClick={test}
          disabled={busy || (!value.trim() && !saved)}
          className="bg-slate-700 hover:bg-slate-600 disabled:opacity-40 px-4 py-1.5 rounded-lg text-sm"
        >
          {busy ? 'Working…' : 'Test'}
        </button>
        {saved && (
          <button onClick={remove} disabled={busy} className="text-red-400 hover:text-red-300 text-sm px-2">
            Remove
          </button>
        )}
        {result && <span className={`text-sm ${result.ok ? 'text-green-400' : 'text-red-400'}`}>{result.message}</span>}
      </div>
    </div>
  )
}

export default function Settings() {
  const [status, setStatus] = useState<KeyStatus | null>(null)

  const refresh = () => {
    keyStatus().then(setStatus).catch(() => setStatus(null))
  }
  useEffect(refresh, [])

  const desktop = isDesktop()

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-5">
      <div>
        <h2 className="text-2xl font-bold">Settings</h2>
        <p className="text-sm text-slate-400 mt-1">
          {desktop
            ? 'Keys are encrypted with your Windows account and stored only on this computer. They are never added to the app files and never sent anywhere except to the service they belong to.'
            : 'Browser mode: keys are saved in plain text in this browser’s local storage. Use the desktop app for encrypted storage.'}
        </p>
      </div>

      {status && !status.available && (
        <p className="text-yellow-400 text-sm">
          Secure storage is not available on this device, so keys can’t be saved safely. Nothing will be stored.
        </p>
      )}

      {KEY_NAMES.map((n) => (
        <KeyRow key={n} name={n} saved={!!status?.saved[n]} canSave={status?.available ?? true} onChanged={refresh} />
      ))}
    </div>
  )
}