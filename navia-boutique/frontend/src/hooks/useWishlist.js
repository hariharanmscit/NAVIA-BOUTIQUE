import { useEffect, useState } from 'react'

const KEY = 'navia_wishlist'
const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || [] } catch { return [] }
}

/** Wishlist kept in the browser (array of lightweight product snapshots). */
export default function useWishlist() {
  const [items, setItems] = useState(read)

  useEffect(() => {
    const sync = () => setItems(read())
    window.addEventListener('navia:wishlist', sync)
    window.addEventListener('storage', sync)
    return () => { window.removeEventListener('navia:wishlist', sync); window.removeEventListener('storage', sync) }
  }, [])

  const save = (next) => {
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* storage unavailable */ }
    setItems(next)
    window.dispatchEvent(new Event('navia:wishlist'))
  }

  const has = (id) => items.some((p) => p.id === id)
  const toggle = (p) => {
    if (has(p.id)) { save(items.filter((x) => x.id !== p.id)); return false }
    const snap = { id: p.id, slug: p.slug, name: p.name, price: p.price, originalPrice: p.originalPrice,
      discountPercent: p.discountPercent, imageUrl: p.imageUrl, categoryName: p.categoryName, stockQuantity: p.stockQuantity }
    save([snap, ...items])
    return true
  }
  return { items, has, toggle, count: items.length }
}
