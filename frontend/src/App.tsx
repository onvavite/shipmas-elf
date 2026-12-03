import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import Layout from './components/Layout'
import ChatPage from './pages/ChatPage'
import WishlistPage from './pages/WishlistPage'

export default function App() {
  return (
    <BrowserRouter basename="/shipmas-elf">
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<ChatPage />} />
          <Route path="wishlist" element={<WishlistPage />} />
          <Route path="wishlist/:slug" element={<WishlistPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
