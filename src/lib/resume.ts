
import * as pdfjsLib from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import mammoth from 'mammoth/mammoth.browser'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

const KEY = 'interview-coach:resume:v1'
export const MAX_RESUME_CHARS = 8000
const MAX_FILE_BYTES = 5 * 1024 * 1024

export function loadResume(): string {
  try {
    return localStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

export function saveResume(text: string): boolean {
  try {
    localStorage.setItem(KEY, text.slice(0, MAX_RESUME_CHARS))
    return true
  } catch {
    return false
  }
}

export function clearResume() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

export function redactContact(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
    .replace(/\+?\d[\d\s().-]{8,}\d/g, (m) => {
      const digits = m.replace(/\D/g, '').length
      return digits >= 10 && digits <= 15 ? '[phone]' : m
    })
}

function tidy(text: string): string {
  return text
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

async function readPdf(file: File): Promise<string> {
  const pdf = await pdfjsLib.getDocument({
    data: await file.arrayBuffer(),
  }).promise

  const pages = Math.min(pdf.numPages, 10)
  let out = ''

  for (let i = 1; i <= pages; i++) {
    const content = await (await pdf.getPage(i)).getTextContent()
    out += content.items
      .map((it: any) => (it.str ?? '') + (it.hasEOL ? '\n' : ' '))
      .join('') + '\n\n'
  }

  return out
}

async function readDocx(file: File): Promise<string> {
  const result = await mammoth.extractRawText({
    arrayBuffer: await file.arrayBuffer(),
  })
  return result.value
}

export async function extractResumeText(file: File): Promise<string> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('File is larger than 5 MB.')
  }

  const name = file.name.toLowerCase()
  let raw = ''

  if (name.endsWith('.pdf')) {
    raw = await readPdf(file)
  } else if (name.endsWith('.docx')) {
    raw = await readDocx(file)
  } else if (name.endsWith('.txt')) {
    raw = await file.text()
  } else {
    throw new Error('Unsupported file type. Use PDF, DOCX or TXT.')
  }

  const text = tidy(redactContact(raw))

  if (text.length < 50) {
    throw new Error(
      'Could not read any text. This is often a scanned PDF (an image). Paste your resume text into the box instead.'
    )
  }

  return text.slice(0, MAX_RESUME_CHARS)
}
