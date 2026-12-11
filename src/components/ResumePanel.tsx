
import { useRef, useState } from 'react'
import {
  MAX_RESUME_CHARS,
  clearResume,
  extractResumeText,
  loadResume,
  redactContact,
  saveResume,
} from '../lib/resume'

export default function ResumePanel() {
  const [saved, setSaved] = useState(() => loadResume())
  const [text, setText] = useState(() => loadResume())
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const dirty = text !== saved

  async function onFile(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setError('')
    setMsg('')

    try {
      setText(await extractResumeText(file))
      setMsg('Imported. Review the text below, fix anything wrong, then click Save.')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  function save() {
    const clean = text.trim().slice(0, MAX_RESUME_CHARS)

    if (saveResume(clean)) {
      setText(clean)
      setSaved(clean)
      setError('')
      setMsg('Saved.')
    } else {
      setError('Could not save (browser storage is full or blocked).')
    }
  }

  function remove() {
    if (!window.confirm('Delete your saved resume?')) return

    clearResume()
    setText('')
    setSaved('')
    setMsg('Resume deleted.')
  }

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-5">
      <div>
        <h2 className="text-2xl font-bold">Your resume</h2>
        <p className="text-sm text-slate-400 mt-1">
          The text is extracted in your browser and saved only on this device.
          When you turn on "Personalize with my resume" in a mock interview,
          this text is sent to Groq along with the question request.
          Emails and phone numbers are removed automatically on import,
          but check for anything else you don't want shared
          (addresses, IDs, links).
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.docx,.txt"
          onChange={(e) => onFile(e.target.files?.[0])}
          disabled={busy}
          className="text-sm file:mr-3 file:px-4 file:py-2 file:rounded-lg file:border-0 file:bg-slate-700 hover:file:bg-slate-600 file:text-white file:cursor-pointer"
        />
        {busy && (
          <span className="text-sm text-slate-400">Reading file…</span>
        )}
      </div>

      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value.slice(0, MAX_RESUME_CHARS))
          setMsg('')
        }}
        rows={16}
        placeholder="Import a file above, or paste your resume text here…"
        className="w-full bg-slate-800 rounded-lg p-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
      />

      <p className="text-xs text-slate-500 -mt-3">
        {text.length}/{MAX_RESUME_CHARS} characters
      </p>

      {error && <p className="text-red-400 text-sm">{error}</p>}
      {msg && <p className="text-green-400 text-sm">{msg}</p>}

      <div className="flex flex-wrap gap-3">
        <button
          onClick={save}
          disabled={!dirty || !text.trim()}
          className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 px-5 py-2 rounded-lg"
        >
          Save
        </button>

        <button
          onClick={() => {
            setText(redactContact(text))
            setMsg('Contact details removed. Click Save to keep the change.')
          }}
          disabled={!text}
          className="bg-slate-700 hover:bg-slate-600 disabled:opacity-40 px-4 py-2 rounded-lg text-sm"
        >
          Remove emails &amp; phones again
        </button>

        {saved && (
          <button
            onClick={remove}
            className="text-red-400 hover:text-red-300 text-sm px-2"
          >
            Delete saved resume
          </button>
        )}
      </div>
    </div>
  )
}