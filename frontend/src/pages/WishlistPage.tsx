import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'

import { HeartIcon, LinkIcon, PlusIcon, TrashIcon } from '../components/icons'

const BASE_URL = import.meta.env.BASE_URL

type WishlistItem = {
  name: string
  note: string
  price: string
}

const sampleItems: WishlistItem[] = [
  {
    name: 'Insulated trail bottle',
    note: 'For early hikes and cold-weather gifting.',
    price: '$38',
  },
  {
    name: 'Wool beanie',
    note: 'A practical layer for December markets.',
    price: '$24',
  },
  {
    name: 'Field notebook',
    note: 'For sketches, lists, and gift ideas.',
    price: '$16',
  },
]

// URL-safe base64 of the JSON list, so the shared link carries the list
// itself: no account, no backend, no database (PLAN Phase 5, URL-encoded).
function encodeItems(items: WishlistItem[]): string {
  const utf8 = encodeURIComponent(JSON.stringify(items)).replace(
    /%([0-9A-F]{2})/g,
    (_match, hex: string) => String.fromCharCode(parseInt(hex, 16)),
  )
  return btoa(utf8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function decodeItems(encoded: string): WishlistItem[] | null {
  try {
    const bin = atob(encoded.replace(/-/g, '+').replace(/_/g, '/'))
    const json = decodeURIComponent(
      bin
        .split('')
        .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    )
    const parsed: unknown = JSON.parse(json)
    if (!Array.isArray(parsed)) {
      return null
    }
    const items: WishlistItem[] = []
    for (const entry of parsed) {
      if (typeof entry === 'object' && entry !== null) {
        const e = entry as Record<string, unknown>
        if (typeof e.name === 'string' && typeof e.note === 'string' && typeof e.price === 'string') {
          items.push({ name: e.name, note: e.note, price: e.price })
        }
      }
    }
    return items.length > 0 ? items : null
  } catch {
    return null
  }
}

function loadItems(slug: string): WishlistItem[] {
  const hash = window.location.hash
  if (hash.startsWith('#items=')) {
    const fromHash = decodeItems(hash.slice(7))
    if (fromHash) {
      return fromHash
    }
  }
  try {
    const stored = window.localStorage.getItem(`elf-wishlist:${slug}`)
    if (stored) {
      const fromStorage = decodeItems(stored)
      if (fromStorage) {
        return fromStorage
      }
    }
  } catch {
    // Private mode or disabled storage: fall through to samples.
  }
  return sampleItems
}

export default function WishlistPage() {
  const { slug } = useParams()
  const name = slug ?? 'a friend'
  const [items, setItems] = useState<WishlistItem[]>(() => loadItems(name))
  const [loadedSlug, setLoadedSlug] = useState(name)
  const [copied, setCopied] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [draftNote, setDraftNote] = useState('')
  const [draftPrice, setDraftPrice] = useState('')

  // React Router reuses this component when only the slug changes.
  if (loadedSlug !== name) {
    setLoadedSlug(name)
    setItems(loadItems(name))
  }

  useEffect(() => {
    try {
      window.localStorage.setItem(`elf-wishlist:${name}`, encodeItems(items))
    } catch {
      // Private mode or disabled storage: the share link still works.
    }
  }, [items, name])

  function shareUrl(): string {
    return `${window.location.origin}${window.location.pathname}#items=${encodeItems(items)}`
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl())
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const itemName = draftName.trim()
    if (!itemName) {
      return
    }
    setItems((current) => [
      ...current,
      { name: itemName, note: draftNote.trim(), price: draftPrice.trim() || '—' },
    ])
    setDraftName('')
    setDraftNote('')
    setDraftPrice('')
  }

  function removeItem(index: number) {
    setItems((current) => current.filter((_, i) => i !== index))
  }

  return (
    <section className="wishlist-page">
      <Link to="/" className="back-link">
        Back to chat
      </Link>

      <article className="wishlist-card">
        <img
          className="wishlist-banner"
          src={`${BASE_URL}wishlist-gifts.jpg`}
          alt="Wrapped Christmas gifts with gold ribbons, pine sprigs and dried oranges"
        />
        <div className="wishlist-header">
          <div>
            <p className="eyebrow">
              <HeartIcon className="inline-icon" /> Shared wishlist
            </p>
            <h1>Wishlist for {name}</h1>
            <p className="wishlist-subtitle">
              Saved on this device and carried inside the shared link — no account needed.
              Anyone opening your link sees this exact list.
            </p>
          </div>
          <button className="copy-button" type="button" onClick={() => void copyLink()}>
            <LinkIcon className="inline-icon" />
            {copied ? 'Link copied' : 'Copy link'}
          </button>
        </div>

        <p className="share-url" title={shareUrl()}>
          {(() => {
            const url = shareUrl()
            return url.length > 72 ? `${url.slice(0, 72)}…` : url
          })()}
        </p>

        <ul className="wishlist-list">
          {items.map((item, index) => (
            <li className="wishlist-item" key={`${item.name}-${index}`}>
              <div>
                <strong>{item.name}</strong>
                <p>{item.note}</p>
              </div>
              <span className="wishlist-price">{item.price}</span>
              <button
                className="item-remove"
                type="button"
                aria-label={`Remove ${item.name}`}
                onClick={() => removeItem(index)}
              >
                <TrashIcon />
              </button>
            </li>
          ))}
        </ul>

        <form className="wishlist-add-form" onSubmit={addItem}>
          <label className="sr-only" htmlFor="add-name">
            Item name
          </label>
          <input
            id="add-name"
            className="add-input"
            type="text"
            value={draftName}
            onChange={(event) => setDraftName(event.target.value)}
            placeholder="Add a gift idea"
            autoComplete="off"
          />
          <label className="sr-only" htmlFor="add-note">
            Note
          </label>
          <input
            id="add-note"
            className="add-input"
            type="text"
            value={draftNote}
            onChange={(event) => setDraftNote(event.target.value)}
            placeholder="Note (optional)"
            autoComplete="off"
          />
          <label className="sr-only" htmlFor="add-price">
            Price
          </label>
          <input
            id="add-price"
            className="add-input add-input-price"
            type="text"
            value={draftPrice}
            onChange={(event) => setDraftPrice(event.target.value)}
            placeholder="$0"
            autoComplete="off"
          />
          <button className="add-button" type="submit" disabled={!draftName.trim()}>
            <PlusIcon />
            Add
          </button>
        </form>
      </article>
    </section>
  )
}
