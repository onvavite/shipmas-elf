import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { sendChat } from '../api'
import {
  GiftIcon,
  HeartIcon,
  MailIcon,
  SendIcon,
  SparklesIcon,
  TruckIcon,
} from '../components/icons'
import type { ChatMessage } from '../types'

const BASE_URL = import.meta.env.BASE_URL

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

type Carrier = {
  name: string
  url: string
}

// Client-side carrier detection (PLAN Phase 3, no backend needed).
// Patterns are heuristics: a matching number "looks like" the carrier.
function detectCarrier(raw: string): Carrier | null {
  const n = raw.replace(/[\s-]/g, '')
  if (/^1Z[0-9A-Z]{16}$/i.test(n)) {
    return {
      name: 'UPS',
      url: `https://www.ups.com/track?tracknum=${encodeURIComponent(n)}`,
    }
  }
  if (/^(96\d{20}|\d{12}|\d{15}|\d{20})$/.test(n)) {
    return {
      name: 'FedEx',
      url: `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(n)}`,
    }
  }
  if (/^9\d{21}$/.test(n) || /^[A-Z]{2}\d{9}US$/i.test(n)) {
    return {
      name: 'USPS',
      url: `https://tools.usps.com/go/TrackConfirmAction?tLabels=${encodeURIComponent(n)}`,
    }
  }
  if (/^\d{10}$/.test(n) || /^JD\d{18}$/i.test(n)) {
    return {
      name: 'DHL Express',
      url: `https://www.dhl.com/en/express/tracking.html?AWB=${encodeURIComponent(n)}`,
    }
  }
  return null
}

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([greeting])
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tracking, setTracking] = useState('')
  const [trackingResult, setTrackingResult] = useState<Carrier | 'unknown' | null>(null)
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

  function handleTrack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = tracking.trim()
    if (!trimmed) {
      return
    }
    setTrackingResult(detectCarrier(trimmed) ?? 'unknown')
  }

  return (
    <div className="home">
      <section className="hero" aria-labelledby="hero-title">
        <img
          className="hero-image"
          src={`${BASE_URL}hero-elf.jpg`}
          alt="Elf's desk by a snowy window: wrapped gifts, a glowing lantern and an elf hat"
        />
        <div className="hero-snow" aria-hidden="true" />
        <div className="hero-overlay">
          <div className="hero-lights" aria-hidden="true">
            {Array.from({ length: 14 }, (_, i) => (
              <span key={i} style={{ animationDelay: `${(i % 7) * 0.35}s` }} />
            ))}
          </div>
          <p className="eyebrow hero-eyebrow">NERDCONF Merry Shipmas · December 12–19, 2026</p>
          <h1 id="hero-title" className="hero-title">
            The elf who sorts Christmas.
          </h1>
          <p className="hero-subtitle">
            Gift ideas under budget, parcel tracking, warm card words and a wishlist your
            whole family can share — in one short conversation.
          </p>
          <div className="hero-actions">
            <a className="hero-cta" href="#chat-input">
              Start chatting
            </a>
            <Link className="hero-cta hero-cta-ghost" to="/wishlist/demo">
              See a wishlist
            </Link>
          </div>
        </div>
      </section>

      <section className="chat-page" aria-labelledby="chat-title">
        <div className="chat-panel">
          <div className="chat-header">
            <p className="eyebrow">Chat with Elf</p>
            <h2 id="chat-title" className="chat-title">
              Ask Elf
            </h2>
            <p className="chat-subtitle">
              Gift ideas, parcel links, card wording, or a shared wishlist.
            </p>
            {isDemoMode && (
              <p className="demo-banner" role="note">
                Frontend-only demo — the chat backend isn&apos;t deployed yet, so messages
                can&apos;t be answered here. The parcel tracker and the wishlist below work fully.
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
              <SendIcon />
              Send
            </button>
          </form>
        </div>
      </section>

      <section className="workshop" aria-labelledby="workshop-title">
        <img
          className="garland-divider"
          src={`${BASE_URL}garland.svg`}
          alt=""
          aria-hidden="true"
        />
        <h2 id="workshop-title" className="workshop-title">
          <SparklesIcon />
          Elf&apos;s workshop
        </h2>
        <p className="workshop-subtitle">
          Four tools, one elf. The parcel tracker works right here — no account, no backend needed.
        </p>

        <div className="workshop-grid">
          <article className="tool-card tool-card-tracker">
            <div className="tool-icon">
              <TruckIcon />
            </div>
            <h3>Track a parcel</h3>
            <p>
              Paste a tracking number — Elf recognises UPS, FedEx, USPS and DHL and opens the
              carrier&apos;s official tracking page.
            </p>
            <form className="tracker-form" onSubmit={handleTrack}>
              <label className="sr-only" htmlFor="tracking-input">
                Tracking number
              </label>
              <input
                id="tracking-input"
                className="tracker-input"
                type="text"
                value={tracking}
                onChange={(event) => setTracking(event.target.value)}
                placeholder="e.g. 1Z999AA10123456784"
                autoComplete="off"
              />
              <button className="tracker-button" type="submit" disabled={!tracking.trim()}>
                Track
              </button>
            </form>
            {trackingResult && trackingResult !== 'unknown' && (
              <p className="tracker-result" role="status">
                Looks like <strong>{trackingResult.name}</strong> —{' '}
                <a href={trackingResult.url} target="_blank" rel="noreferrer">
                  open official tracking
                </a>
              </p>
            )}
            {trackingResult === 'unknown' && (
              <p className="tracker-result" role="status">
                Carrier not recognised — check the number, or paste a link from the carrier instead.
              </p>
            )}
          </article>

          <article className="tool-card">
            <div className="tool-icon tool-icon-gift">
              <GiftIcon />
            </div>
            <h3>Find a gift</h3>
            <p>
              Describe the person, their interests and your budget in the chat — Elf suggests
              thoughtful directions, not generic lists.
            </p>
          </article>

          <article className="tool-card">
            <div className="tool-icon tool-icon-card">
              <MailIcon />
            </div>
            <h3>Write a card</h3>
            <p>
              A short, warm Christmas message for a sister, a coworker or a host — two or three
              options, under eighty words by default.
            </p>
          </article>

          <article className="tool-card">
            <div className="tool-icon tool-icon-wishlist">
              <HeartIcon />
            </div>
            <h3>Share a wishlist</h3>
            <p>
              Collect gift ideas into a page your family can open by link — no account, the list
              travels inside the shared URL.
            </p>
            <Link className="tool-link" to="/wishlist/demo">
              Open the demo wishlist
            </Link>
          </article>
        </div>
      </section>
    </div>
  )
}
