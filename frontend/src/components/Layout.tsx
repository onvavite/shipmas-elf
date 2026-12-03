import { Link, Outlet } from 'react-router-dom'

export default function Layout() {
  return (
    <div className="page-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            ✦
          </span>
          <span>Elf on the Chat</span>
        </Link>
        <nav className="topnav" aria-label="Primary">
          <Link to="/">Chat</Link>
          <Link to="/wishlist/demo">Wishlist</Link>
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
