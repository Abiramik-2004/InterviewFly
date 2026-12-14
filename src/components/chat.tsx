
import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import 'highlight.js/styles/github-dark.css'
import { streamChat, type Message } from '../lib/groq'

const SYSTEM_PROMPT: Message = {
  role: 'system',
  content: 'You are a helpful technical interview coach. Answer in plain, simple language, in a few short sentences. Do not include code or examples unless the user asks for them.',
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const abortRef = useRef<AbortController | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send() {
    const text = input.trim()

    if (!text || loading) return

    const history: Message[] = [
      ...messages,
      { role: 'user', content: text },
    ]

    setMessages([
      ...history,
      { role: 'assistant', content: '' },
    ])

    setInput('')
    setError('')
    setLoading(true)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      await streamChat(
        [SYSTEM_PROMPT, ...history],
        (token) =>
          setMessages((prev) => {
            const copy = [...prev]
            const last = copy[copy.length - 1]

            copy[copy.length - 1] = {
              ...last,
              content: last.content + token,
            }

            return copy
          }),
        controller.signal
      )
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        setError((e as Error).message)
      }
    } finally {
      setLoading(false)
      abortRef.current = null
    }
  }

  function stop() {
    abortRef.current?.abort()
  }

  return (
    <div className="flex flex-col h-full max-w-3xl mx-auto">

      <header className="p-4 border-b border-slate-700 flex justify-between items-center">
        <h1 className="text-lg font-semibold">
          InterviewFly
        </h1>

        <button
          onClick={() => setMessages([])}
          className="text-sm text-slate-400 hover:text-white"
        >
          Clear
        </button>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-4">

        {messages.length === 0 && (
          <p className="text-slate-400 text-center mt-20">
            Ask anything, e.g. "Explain two-pointer technique with an example."
          </p>
        )}

        {messages.map((m, i) => (
          <div
            key={i}
            className={
              m.role === 'user'
                ? 'flex justify-end'
                : 'flex justify-start'
            }
          >
            <div
              className={
                m.role === 'user'
                  ? 'bg-blue-600 rounded-2xl px-4 py-2 max-w-[85%] whitespace-pre-wrap'
                  : 'bg-slate-800 rounded-2xl px-4 py-2 max-w-[85%] prose prose-invert prose-sm'
              }
            >
              {m.role === 'user' ? (
                m.content
              ) : (
                <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
                  {m.content || '…'}
                </ReactMarkdown>
              )}
            </div>
          </div>
        ))}

        {error && (
          <p className="text-red-400 text-sm">
            {error}
          </p>
        )}

        <div ref={bottomRef} />

      </main>

      <footer className="p-4 border-t border-slate-700 flex gap-2">

        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send()
            }
          }}
          rows={2}
          placeholder="Type a message (Enter to send, Shift+Enter for new line)"
          className="flex-1 bg-slate-800 rounded-lg p-3 resize-none outline-none focus:ring-2 focus:ring-blue-500"
        />

        {loading ? (
          <button
            onClick={stop}
            className="bg-red-600 hover:bg-red-500 px-4 rounded-lg"
          >
            Stop
          </button>
        ) : (
          <button
            onClick={send}
            disabled={!input.trim()}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 px-4 rounded-lg"
          >
            Send
          </button>
        )}

      </footer>
    </div>
  )
}
