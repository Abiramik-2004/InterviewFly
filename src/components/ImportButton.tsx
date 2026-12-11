
import { useRef, useState } from 'react'
import { importSessions } from '../lib/storage'

export default function ImportButton({ onDone }: { onDone: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')

  async function onFile(file: File | undefined) {
    if (!file) return

    if (file.size > 10 * 1024 * 1024) {
      setMessage('That file is larger than 10 MB.')
      return
    }

    const result = importSessions(await file.text())

    if (result.error) {
      setMessage(result.error)
    } else {
      setMessage(
        `Imported ${result.added} interview${result.added === 1 ? '' : 's'}` +
          (result.skipped ? `, skipped ${result.skipped} (duplicates or invalid).` : '.')
      )

      if (result.added > 0) onDone()
    }

    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <span className="inline-flex items-center gap-3">
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0])}
      />

      <button
        onClick={() => inputRef.current?.click()}
        className="text-slate-300/80 hover:text-white"
      >
        Import from JSON
      </button>

      {message && (
        <span className="text-xs text-slate-300/80">{message}</span>
      )}
    </span>
  )
}
