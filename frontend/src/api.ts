import type { ChatRole } from './types'

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''

interface ChatApiMessage {
  role: ChatRole
  content: string
}

interface ChatApiResponse {
  reply?: unknown
  detail?: unknown
}

export async function sendChat(
  message: string,
  history: Array<{ role: ChatRole; content: string }>,
): Promise<string> {
  const payloadHistory: ChatApiMessage[] = history.map(({ role, content }) => ({ role, content }))

  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, history: payloadHistory }),
  })

  const data = (await response.json().catch(() => ({}))) as ChatApiResponse

  if (!response.ok) {
    const detail = typeof data.detail === 'string' ? data.detail : `Request failed with status ${response.status}`
    throw new Error(detail)
  }

  if (typeof data.reply !== 'string' || !data.reply.trim()) {
    throw new Error('The concierge returned an empty reply.')
  }

  return data.reply
}
