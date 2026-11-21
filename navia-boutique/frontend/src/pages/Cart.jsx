import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { errorMessage, imageSrc } from '../lib/api'
import { money } from '../lib/format'
import Icon from '../components/Icon'
import { EmptyState, QtyStepper, Spinner } from '../components/ui'

export default function Cart() {
  const { cart, refresh, update, remove } = useCart()
  const toast = useToast()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(null)

  useEffect(() => { refresh() }, [refresh])

  const changeQty = async (item, q) => {
    setBusy(item.id)
    try { await update(item.id, q) } catch (err) { toast.error(errorMessage(err, 'Could not update quantity')) } finally { setBusy(null) }
  }
  const removeItem = async (item) => {
    setBusy(item.id)
    try { await remove(item.id); toast.info(`${item.productName} removed`) } catch (err) { toast.error(errorMessage(err)) } finally { setBusy(null) }
  }

  if (!cart) return <div className="container"><Spinner label="Loading your bag…" /></div>

  if (cart.items.length === 0) {
    return (
      <div className="container page">
        <EmptyState icon="bag" title="Your bag is empty" text="Looks like you haven't added anything yet. Let's find something lovely."
          action={<Link to="/products" className="btn btn-primary">Start shopping</Link>} />
      </div>
    )
  }

  const outOfStock = cart.items.some((i) => i.quantity > i.availableStock)

  return (
    <div className="container page">
      <h1 className="page-title">Shopping bag <span className="muted">({cart.itemCount ?? cart.items.length} items)</span></h1>
      <div className="cart-layout">
        <div className="cart-items">
          {cart.items.map((item) => (
            <div key={item.id} className={`cart-item ${busy === item.id ? 'is-busy' : ''}`}>
              <Link to={item.productSlug ? `/products/${item.productSlug}` : '#'} className="cart-thumb">
                <img src={imageSrc(item.productImageUrl)} alt={item.productName} />
              </Link>
              <div className="cart-info">
                {item.categoryName && <span className="pcard-cat">{item.categoryName}</span>}
                <Link to={item.productSlug ? `/products/${item.productSlug}` : '#'} className="cart-name">{item.productName}</Link>
                <div className="cart-meta">
                  {item.size && <span>Size: <strong>{item.size}</strong></span>}
                  <span>{money(item.unitPrice)} each</span>
                  {item.originalPrice > item.unitPrice && <span className="mrp">{money(item.originalPrice)}</span>}
                </div>
                {item.quantity > item.availableStock && <p className="field-error">Only {item.availableStock} left — please reduce quantity</p>}
                <div className="cart-actions">
                  <QtyStepper size="sm" value={item.quantity} max={Math.max(1, Math.min(item.availableStock, 10))} disabled={busy === item.id} onChange={(q) => changeQty(item, q)} />
                  <button className="link-btn" onClick={() => removeItem(item)} disabled={busy === item.id}><Icon name="trash" size={15} /> Remove</button>
                </div>
              </div>
              <div className="cart-sub">{money(item.subtotal)}</div>
            </div>
          ))}
          <Link to="/products" className="link-arrow"><Icon name="chevronLeft" size={16} /> Continue shopping</Link>
        </div>

        <aside className="summary card">
          <h3>Order summary</h3>
          <div className="sum-row"><span>Bag total (MRP)</span><span>{money(Number(cart.total) + Number(cart.savings || 0))}</span></div>
          {Number(cart.savings) > 0 && <div className="sum-row save"><span>Discount</span><span>− {money(cart.savings)}</span></div>}
          <div className="sum-row"><span>Shipping</span><span className="free">FREE</span></div>
          <div className="sum-total"><span>Total</span><span>{money(cart.total)}</span></div>
          {Number(cart.savings) > 0 && <p className="save-note"><Icon name="tag" size={15} /> You save {money(cart.savings)} on this order</p>}
          <button className="btn btn-primary btn-lg btn-block" disabled={outOfStock} onClick={() => navigate('/checkout')}>
            Checkout securely <Icon name="arrowRight" size={18} />
          </button>
          <div className="secure-note"><Icon name="shield" size={15} /> Cash on delivery, UPI &amp; cards accepted</div>
        </aside>
      </div>
    </div>
  )
}
