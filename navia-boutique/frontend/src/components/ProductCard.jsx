import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from './Icon'
import { Price } from './ui'
import { imageSrc, errorMessage } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import useWishlist from '../hooks/useWishlist'

export default function ProductCard({ product }) {
  const { user } = useAuth()
  const { add } = useCart()
  const toast = useToast()
  const navigate = useNavigate()
  const wish = useWishlist()
  const [adding, setAdding] = useState(false)
  const soldOut = product.stockQuantity === 0
  const fewLeft = product.stockQuantity > 0 && product.stockQuantity <= 5
  const hasSizes = (product.sizes || []).some((s) => s !== 'Free Size')

  const quickAdd = async (e) => {
    e.preventDefault()
    if (!user) { navigate('/login', { state: { from: `/products/${product.slug}` } }); return }
    if (hasSizes) { navigate(`/products/${product.slug}`); return }
    setAdding(true)
    try {
      await add(product.id, 1, product.sizes?.length === 1 ? product.sizes[0] : undefined)
      toast.success(`${product.name} added to bag`, { action: { label: 'View bag', onClick: () => navigate('/cart') } })
    } catch (err) {
      toast.error(errorMessage(err, 'Could not add to bag'))
    } finally {
      setAdding(false)
    }
  }

  const toggleWish = (e) => {
    e.preventDefault()
    const added = wish.toggle(product)
    toast.info(added ? 'Saved to wishlist' : 'Removed from wishlist')
  }

  return (
    <Link to={`/products/${product.slug}`} className={`pcard ${soldOut ? 'is-soldout' : ''}`}>
      <div className="pcard-media">
        <img src={imageSrc(product.imageUrl)} alt={product.name} loading="lazy"
          onError={(e) => { e.currentTarget.src = '/placeholder-product.svg' }} />
        <div className="pcard-badges">
          {product.discountPercent > 0 && <span className="badge badge-sale">-{product.discountPercent}%</span>}
          {product.isFeatured && <span className="badge badge-gold">Bestseller</span>}
          {soldOut && <span className="badge badge-dark">Sold out</span>}
        </div>
        <button className={`pcard-wish ${wish.has(product.id) ? 'on' : ''}`} onClick={toggleWish}
          aria-label={wish.has(product.id) ? 'Remove from wishlist' : 'Add to wishlist'}>
          <Icon name="heart" size={18} fill={wish.has(product.id) ? 'currentColor' : 'none'} />
        </button>
        {!soldOut && (
          <button className="pcard-quick" onClick={quickAdd} disabled={adding}>
            <Icon name={hasSizes ? 'ruler' : 'bag'} size={16} />
            {adding ? 'Adding…' : hasSizes ? 'Choose size' : 'Add to bag'}
          </button>
        )}
      </div>
      <div className="pcard-body">
        {product.categoryName && <span className="pcard-cat">{product.categoryName}</span>}
        <h3 className="pcard-title">{product.name}</h3>
        <Price price={product.price} originalPrice={product.originalPrice} discountPercent={product.discountPercent} size="sm" />
        {fewLeft && <span className="pcard-stock">Only {product.stockQuantity} left</span>}
      </div>
    </Link>
  )
}
