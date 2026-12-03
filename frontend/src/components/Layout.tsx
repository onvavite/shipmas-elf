import { Link, Outlet } from 'react-router-dom'

import { ChatIcon, HeartIcon } from './icons'

const BASE_URL = import.meta.env.BASE_URL

export default function Layout() {
  return (
    <div className="page-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <img className="brand-logo" src={`${BASE_URL}logo.svg`} alt="" />
          <span>Elf on the Chat</span>
        </Link>
        <nav className="topnav" aria-label="Primary">
          <Link to="/">
            <ChatIcon />
            Chat
          </Link>
          <Link to="/wishlist/demo">
            <HeartIcon />
            Wishlist
          </Link>
        </nav>
      </header>

      <main className="site-main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <p>NERDCONF Merry Shipmas · December 12-19, 2026</p>
      </footer>
    </div>
  )
}
