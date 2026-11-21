import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api, { errorMessage, imageSrc } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import useWishlist from '../hooks/useWishlist'
import Icon from '../components/Icon'
import ProductCard from '../components/ProductCard'
import { Breadcrumbs, EmptyState, Price, QtyStepper, SectionTitle, Spinner } from '../components/ui'

export default function ProductDetail() {
  const { slug } = useParams()
  const { user } = useAuth()
  const { add } = useCart()
  const toast = useToast()
  const wish = useWishlist()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])
  const [notFound, setNotFound] = useState(false)
  const [active, setActive] = useState(0)
  const [size, setSize] = useState('')
  const [qty, setQty] = useState(1)
  const [adding, setAdding] = useState(false)
  const [sizeError, setSizeError] = useState(false)
  const [tab, setTab] = useState('details')

  useEffect(() => {
    setProduct(null); setNotFound(false); setActive(0); setSize(''); setQty(1); setSizeError(false)
    api.get(`/products/slug/${slug}`)
      .then((r) => {
        setProduct(r.data)
        if ((r.data.sizes || []).length === 1) setSize(r.data.sizes[0])
        return api.get(`/products/${r.data.id}/related`, { params: { limit: 4 } })
      })
      .then((r) => r && setRelated(r.data))
      .catch(() => setNotFound(true))
    window.scrollTo({ top: 0 })
  }, [slug])

  if (notFound) {
    return <div className="container"><EmptyState icon="search" title="We couldn't find that product" text="It may have been moved or is no longer available." action={<Link to="/products" className="btn btn-primary">Back to shop</Link>} /></div>
  }
  if (!product) return <div className="container"><Spinner label="Loading product…" /></div>

  const images = product.galleryUrls?.length ? product.galleryUrls : [product.imageUrl]
  const sizes = product.sizes || []
  const soldOut = product.stockQuantity === 0
  const needsSize = sizes.length > 1

  const addToBag = async (goToCart = false) => {
    if (!user) { navigate('/login', { state: { from: `/products/${slug}` } }); return }
    if (needsSize && !size) { setSizeError(true); return }
    setAdding(true)
    try {
      await add(product.id, qty, size || undefined)
      if (goToCart) navigate('/cart')
      else toast.success(`Added ${qty} × ${product.name}${size && size !== 'Free Size' ? ` (size ${size})` : ''}`, { action: { label: 'View bag', onClick: () => navigate('/cart') } })
    } catch (err) {
      toast.error(errorMessage(err, 'Could not add to bag'))
    } finally {
      setAdding(false)
    }
  }

  const liked = wish.has(product.id)

  return (
    <div className="container pdp">
      <Breadcrumbs items={[
        { label: 'Home', to: '/' }, { label: 'Shop', to: '/products' },
        ...(product.categoryName ? [{ label: product.categoryName, to: `/products?category=${product.categorySlug}` }] : []),
        { label: product.name },
      ]} />

      <div className="pdp-grid">
        <div className="gallery">
          <div className="gallery-thumbs">
            {images.map((src, i) => (
              <button key={src + i} className={i === active ? 'active' : ''} onClick={() => setActive(i)} aria-label={`Image ${i + 1}`}>
                <img src={imageSrc(src)} alt="" />
              </button>
            ))}
          </div>
          <div className="gallery-main">
            <img src={imageSrc(images[active])} alt={product.name} onError={(e) => { e.currentTarget.src = '/placeholder-product.svg' }} />
            {product.discountPercent > 0 && <span className="badge badge-sale">-{product.discountPercent}%</span>}
          </div>
        </div>

        <div className="pdp-info">
          {product.categoryName && <Link to={`/products?category=${product.categorySlug}`} className="pdp-cat">{product.categoryName}</Link>}
          <h1>{product.name}</h1>
          <Price price={product.price} originalPrice={product.originalPrice} discountPercent={product.discountPercent} size="lg" />
          <p className="tax-note">Inclusive of all taxes · Free shipping</p>

          <div className={`stock-pill ${soldOut ? 'out' : product.stockQuantity <= 5 ? 'low' : 'in'}`}>
            <span className="dot" />
            {soldOut ? 'Sold out' : product.stockQuantity <= 5 ? `Hurry — only ${product.stockQuantity} left` : 'In stock, ready to ship'}
          </div>

          {sizes.length > 0 && (
            <div className="opt-block">
              <div className="opt-head"><span>Size{size ? `: ${size}` : ''}</span><span className="muted"><Icon name="ruler" size={14} /> Size guide</span></div>
              <div className="size-row">
                {sizes.map((s) => (
                  <button key={s} className={`size-btn ${size === s ? 'active' : ''}`} onClick={() => { setSize(s); setSizeError(false) }} disabled={soldOut}>{s}</button>
                ))}
              </div>
              {sizeError && <p className="field-error">Please select a size</p>}
            </div>
          )}

          {product.color && (
            <div className="opt-block"><div className="opt-head"><span>Colour: <strong>{product.color}</strong></span></div></div>
          )}

          {!soldOut && (
            <div className="buy-row">
              <QtyStepper value={qty} max={Math.min(product.stockQuantity, 10)} onChange={setQty} />
              <button className="btn btn-primary btn-lg grow" onClick={() => addToBag(false)} disabled={adding}>
                <Icon name="bag" size={18} /> {adding ? 'Adding…' : 'Add to bag'}
              </button>
              <button className={`icon-btn wish-lg ${liked ? 'on' : ''}`} aria-label="Wishlist" onClick={() => toast.info(wish.toggle(product) ? 'Saved to wishlist' : 'Removed from wishlist')}>
                <Icon name="heart" fill={liked ? 'currentColor' : 'none'} />
              </button>
            </div>
          )}
          {!soldOut && <button className="btn btn-gold btn-lg btn-block" onClick={() => addToBag(true)} disabled={adding}>Buy now</button>}
          {soldOut && (
            <button className={`btn btn-outline btn-lg btn-block ${liked ? 'on' : ''}`} onClick={() => toast.info(wish.toggle(product) ? 'Saved to wishlist — we\'ll keep it handy' : 'Removed from wishlist')}>
              <Icon name="heart" size={18} fill={liked ? 'currentColor' : 'none'} /> {liked ? 'Saved to wishlist' : 'Save to wishlist'}
            </button>
          )}

          <div className="assurance">
            <div><Icon name="truck" size={18} /><span>Free delivery in 4–7 days</span></div>
            <div><Icon name="refresh" size={18} /><span>7-day easy returns</span></div>
            <div><Icon name="shield" size={18} /><span>Cash on delivery available</span></div>
          </div>

          <div className="tabs">
            <div className="tab-bar" role="tablist">
              {[['details', 'Details'], ['care', 'Fabric & care'], ['shipping', 'Shipping']].map(([k, l]) => (
                <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{l}</button>
              ))}
            </div>
            {tab === 'details' && (
              <div className="tab-body">
                <p>{product.description || 'A beautiful piece from the Navia Boutique collection.'}</p>
                <dl className="spec">
                  {product.sku && <><dt>SKU</dt><dd>{product.sku}</dd></>}
                  {product.color && <><dt>Colour</dt><dd>{product.color}</dd></>}
                  {product.fabric && <><dt>Fabric</dt><dd>{product.fabric}</dd></>}
                  {sizes.length > 0 && <><dt>Sizes</dt><dd>{sizes.join(', ')}</dd></>}
                </dl>
                {product.tags?.length > 0 && <div className="tag-row">{product.tags.map((t) => <Link key={t} to={`/products?q=${encodeURIComponent(t)}`} className="tag">#{t}</Link>)}</div>}
              </div>
            )}
            {tab === 'care' && (
              <div className="tab-body">
                <p><strong>{product.fabric || 'Premium fabric'}.</strong> Dry clean recommended for silks and embellished pieces. Hand wash cottons separately in cold water, dry in shade and iron on reverse.</p>
                <p className="muted">Slight variations in weave and colour are a hallmark of handcrafted products.</p>
              </div>
            )}
            {tab === 'shipping' && (
              <div className="tab-body">
                <p>Ships within 1–2 business days. Delivered in 4–7 days across India. Returns accepted within 7 days of delivery for unworn items with tags.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section">
          <SectionTitle eyebrow="Complete the look" title="You may also like" />
          <div className="product-grid">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}
    </div>
  )
}
