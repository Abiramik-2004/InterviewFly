import { getKey } from './keys'
const MODEL = 'gemini-2.5-flash'

const URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`

export async function analyzeImage(
  base64: string,
  mimeType: string,
  prompt: string,
  signal?: AbortSignal
): Promise<string> {
  const key = await getKey('gemini')
  if (!key) throw new Error('No Gemini key yet. Add it in the Settings tab.')

  const res = await fetch(URL, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': key,
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: mimeType,
                data: base64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.4,
      },
    }),
  })

  if (!res.ok) {
    const body = await res.text()

    if (res.status === 400 && /API key/i.test(body)) {
      throw new Error('Invalid Gemini API key.')
    }

    if (res.status === 403) {
      throw new Error('Gemini rejected the key (403). Check that it is enabled.')
    }

    if (res.status === 429) {
      throw new Error('Gemini rate limit reached. Wait a minute and try again.')
    }

    throw new Error(`Gemini error ${res.status}: ${body.slice(0, 200)}`)
  }

  const data = await res.json()

  if (data.promptFeedback?.blockReason) {
    throw new Error(
      `Gemini blocked this request (${data.promptFeedback.blockReason}).`
    )
  }

  const text = (data.candidates?.[0]?.content?.parts ?? [])
    .map((p: any) => p.text ?? '')
    .join('')
    .trim()

  if (!text) {
    throw new Error(
      'Gemini returned an empty response. Try again, or use a clearer screenshot.'
    )
  }

  return text
}
