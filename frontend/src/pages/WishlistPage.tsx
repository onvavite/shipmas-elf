import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

const wishlistItems = [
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

export default function WishlistPage() {
  const { slug } = useParams()
  const [copied, setCopied] = useState(false)
  const name = slug ?? 'a friend'

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section className="wishlist-page">
      <Link to="/" className="back-link">
        Back to chat
      </Link>

      <article className="wishlist-card">
        <div className="wishlist-header">
          <div>
            <p className="eyebrow">Shared wishlist</p>
            <h1>Wishlist for {name}</h1>
            <p className="wishlist-subtitle">
              Sample items Elf can help turn into gifts, cards, and tracking links.
            </p>
          </div>
          <button className="copy-button" type="button" onClick={() => void copyLink()}>
            {copied ? 'Link copied' : 'Copy link'}
          </button>
        </div>

        <p className="share-url">{window.location.href}</p>

        <ul className="wishlist-list">
          {wishlistItems.map((item) => (
            <li className="wishlist-item" key={item.name}>
              <div>
                <strong>{item.name}</strong>
                <p>{item.note}</p>
              </div>
              <span className="wishlist-price">{item.price}</span>
            </li>
          ))}
        </ul>
      </article>
    </section>
  )
}
