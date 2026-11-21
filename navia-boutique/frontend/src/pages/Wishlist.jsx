import { Link } from 'react-router-dom'
import useWishlist from '../hooks/useWishlist'
import ProductCard from '../components/ProductCard'
import { EmptyState } from '../components/ui'

export default function Wishlist() {
  const { items } = useWishlist()
  return (
    <div className="container page">
      <h1 className="page-title">Wishlist <span className="muted">({items.length})</span></h1>
      {items.length === 0 ? (
        <EmptyState icon="heart" title="Your wishlist is empty" text="Tap the heart on any product to save it here." action={<Link to="/products" className="btn btn-primary">Explore the boutique</Link>} />
      ) : (
        <div className="product-grid">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      )}
    </div>
  )
}
