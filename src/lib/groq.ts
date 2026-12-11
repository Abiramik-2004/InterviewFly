
export type Message = {
  role: 'system' | 'user' | 'assistant'
  content: string
}

const API_URL = 'https://api.groq.com/openai/v1/chat/completions'
const MODEL = 'openai/gpt-oss-120b'

// Streaming AI chat
export async function streamChat(
  messages: Message[],
  onToken: (token: string) => void,
  signal?: AbortSignal
): Promise<void> {
  const key = import.meta.env.VITE_GROQ_API_KEY

  if (!key) {
    throw new Error('Missing VITE_GROQ_API_KEY in .env')
  }

  const res = await fetch(API_URL, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      stream: true,
      temperature: 0.7,
    }),
  })

  if (!res.ok) {
    const text = await res.text()

    if (res.status === 401) {
      throw new Error('Invalid Groq API key.')
    }

    if (res.status === 429) {
      throw new Error('Rate limit reached. Wait a moment and try again.')
    }

    throw new Error(`Groq error ${res.status}: ${text}`)
  }

  if (!res.body) {
    throw new Error('Groq returned an empty response.')
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()

    if (done) break

    buffer += decoder.decode(value, { stream: true })

    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      const trimmed = line.trim()

      if (!trimmed.startsWith('data:')) continue

      const data = trimmed.slice(5).trim()

      if (data === '[DONE]') return

      try {
        const token = JSON.parse(data).choices?.[0]?.delta?.content

        if (token) {
          onToken(token)
        }
      } catch {
        // Ignore malformed chunks.
      }
    }
  }
}

// Non-streaming AI response
export async function completeChat(
  messages: Message[],
  opts: { json?: boolean; temperature?: number } = {}
): Promise<string> {
  const key = import.meta.env.VITE_GROQ_API_KEY

  if (!key) {
    throw new Error(
      'Missing VITE_GROQ_API_KEY in .env (restart npm run dev after editing it)'
    )
  }

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: opts.temperature ?? 0.7,
      ...(opts.json
        ? { response_format: { type: 'json_object' } }
        : {}),
    }),
  })

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error('Invalid Groq API key.')
    }

    if (res.status === 429) {
      throw new Error('Rate limit reached. Wait a moment and try again.')
    }

    throw new Error(`Groq error ${res.status}: ${await res.text()}`)
  }

  const data = await res.json()

  return data.choices?.[0]?.message?.content ?? ''
}
