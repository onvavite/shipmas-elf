import { useEffect, useRef, useState, type FormEvent } from 'react'

import { sendChat } from '../api'
import type { ChatMessage } from '../types'

let nextMessageId = 0

function createMessageId() {
  nextMessageId += 1
  return `message-${nextMessageId}`
}

const greeting: ChatMessage = {
  id: 'greeting',
  role: 'assistant',
  content:
    'Hello. I can help you find gifts, write cards, track parcels, and share wishlists for Merry Shipmas.',
}

// GitHub Pages demo is frontend-only: no backend is deployed there.
// In local dev the Vite proxy forwards /api to the backend, so the
// banner only appears in production builds without VITE_API_URL.
const isDemoMode = !import.meta.env.DEV && !import.meta.env.VITE_API_URL

const suggestions = [
  'Find a gift for a hiker who loves photography',
  'Write a short card for my sister',
  'Track a parcel with a carrier link',
]

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([greeting])
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    endRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'end' })
  }, [messages, isSending])

  async function sendMessage(content: string): Promise<boolean> {
    const trimmed = content.trim()
    if (!trimmed || isSending) {
      return false
    }

    setError(null)
    const userMessage: ChatMessage = { id: createMessageId(), role: 'user', content: trimmed }
    const history = messages.map(({ role, content: messageContent }) => ({
      role,
      content: messageContent,
    }))

    setMessages((current) => [...current, userMessage])
    setIsSending(true)

    try {
      const reply = await sendChat(trimmed, history)
      setMessages((current) => [
        ...current,
        { id: createMessageId(), role: 'assistant', content: reply },
      ])
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while contacting the concierge.')
      return false
    } finally {
      setIsSending(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = draft
    if (!text.trim() || isSending) {
      return
    }

    const sent = await sendMessage(text)
    if (sent) {
      setDraft('')
    }
  }

  return (
    <section className="chat-page" aria-labelledby="chat-title">
      <div className="chat-panel">
        <div className="chat-header">
          <p className="eyebrow">NERDCONF Merry Shipmas</p>
          <h1 id="chat-title" className="chat-title">
            Christmas concierge
          </h1>
          <p className="chat-subtitle">
            Ask for gift ideas, parcel tracking links, card wording, or a shared wishlist.
          </p>
          {isDemoMode && (
            <p className="demo-banner" role="note">
              Frontend-only demo — the chat backend isn&apos;t deployed yet, so messages
              can&apos;t be answered here. The wishlist page works fully.
            </p>
          )}
        </div>

        {error && (
          <p className="error-banner" role="alert">
            {error}
          </p>
        )}

        <div className="messages" role="log" aria-live="polite" aria-label="Conversation">
          {messages.map((message) => (
            <article className={`message ${message.role}`} key={message.id}>
              <span className="message-role">{message.role === 'assistant' ? 'Elf' : 'You'}</span>
              <div className="bubble">{message.content}</div>
            </article>
          ))}

          {isSending && (
            <article className="message assistant is-typing" aria-label="Elf is typing">
              <span className="message-role">Elf</span>
              <div className="bubble typing">
                <span />
                <span />
                <span />
              </div>
            </article>
          )}

          <div ref={endRef} />
        </div>

        <div className="suggestions" aria-label="Suggested prompts">
          {suggestions.map((suggestion) => (
            <button
              className="chip"
              type="button"
              key={suggestion}
              disabled={isSending}
              onClick={() => void sendMessage(suggestion)}
            >
              {suggestion}
            </button>
          ))}
        </div>

        <form className="composer" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="chat-input">
            Message Elf on the Chat
          </label>
          <input
            id="chat-input"
            className="composer-input"
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Ask about gifts, cards, parcels, or wishlists"
            disabled={isSending}
            autoComplete="off"
          />
          <button className="send-button" type="submit" disabled={isSending || !draft.trim()}>
            Send
          </button>
        </form>
      </div>
    </section>
  )
}
