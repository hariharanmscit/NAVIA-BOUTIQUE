import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api from '../lib/api'
import { useAuth } from './AuthContext'

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const { user } = useAuth()
  const [cart, setCart] = useState(null)

  const refresh = useCallback(async () => {
    if (!user) { setCart(null); return null }
    try {
      const { data } = await api.get('/cart')
      setCart(data)
      return data
    } catch {
      return null
    }
  }, [user])

  useEffect(() => { refresh() }, [refresh])

  const add = async (productId, quantity = 1, size) => {
    const { data } = await api.post('/cart/items', { productId, quantity, ...(size ? { size } : {}) })
    setCart(data)
    return data
  }
  const update = async (itemId, quantity) => {
    const { data } = await api.put(`/cart/items/${itemId}`, { quantity })
    setCart(data)
    return data
  }
  const remove = async (itemId) => {
    const { data } = await api.delete(`/cart/items/${itemId}`)
    setCart(data)
    return data
  }

  const count = cart?.itemCount ?? cart?.items?.reduce((n, i) => n + i.quantity, 0) ?? 0

  return (
    <CartContext.Provider value={{ cart, count, refresh, add, update, remove, setCart }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
