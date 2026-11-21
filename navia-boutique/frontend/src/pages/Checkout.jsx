import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { errorMessage, imageSrc } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { money, sizeLabel } from '../lib/format'
import Icon from '../components/Icon'
import { EmptyState, Spinner } from '../components/ui'

const METHODS = [
  ['cod', 'Cash on Delivery', 'Pay when your order arrives', 'box'],
  ['upi', 'UPI', 'GPay, PhonePe, Paytm and more', 'phone'],
  ['card', 'Credit / Debit card', 'Visa, Mastercard, RuPay', 'shield'],
]

export default function Checkout() {
  const { profile, updateProfile } = useAuth()
  const { cart, refresh, setCart } = useCart()
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: profile?.fullName || '', phone: profile?.phone || '', line: profile?.address || '' })
  const [paymentMethod, setPaymentMethod] = useState('cod')
  const [saveAddress, setSaveAddress] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => { refresh() }, [refresh])

  if (!cart) return <div className="container"><Spinner /></div>
  if (cart.items.length === 0) {
    return <div className="container page"><EmptyState title="Nothing to check out" text="Your bag is empty." action={<Link to="/products" className="btn btn-primary">Shop now</Link>} /></div>
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const placeOrder = async (e) => {
    e.preventDefault()
    setError('')
    if (!/^[0-9+\-\s]{10,15}$/.test(form.phone.trim())) { setError('Please enter a valid phone number'); return }
    setSubmitting(true)
    try {
      const shippingAddress = `${form.fullName.trim()}\n${form.line.trim()}\nPhone: ${form.phone.trim()}`
      if (saveAddress) await updateProfile({ phone: form.phone.trim(), address: form.line.trim() }).catch(() => {})
      const { data } = await api.post('/orders/checkout', { shippingAddress, paymentMethod })
      setCart({ items: [], total: 0, itemCount: 0, savings: 0 })
      navigate(`/orders/${data.id}`, { state: { justPlaced: true } })
    } catch (err) {
      setError(errorMessage(err, 'Checkout failed'))
      refresh()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container page">
      <h1 className="page-title">Checkout</h1>
      <form className="checkout-layout" onSubmit={placeOrder}>
        <div className="checkout-main">
          <section className="card">
            <h3><span className="step">1</span> Delivery address</h3>
            <div className="form-grid">
              <label className="field"><span>Full name</span><input required value={form.fullName} onChange={set('fullName')} autoComplete="name" /></label>
              <label className="field"><span>Phone</span><input required value={form.phone} onChange={set('phone')} placeholder="10-digit mobile" autoComplete="tel" inputMode="tel" /></label>
              <label className="field span-2"><span>Address</span>
                <textarea required rows={3} value={form.line} onChange={set('line')} placeholder="House no., street, area, city, state, PIN code" autoComplete="street-address" />
              </label>
            </div>
            <label className="check"><input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} /><span>Save this address to my account</span></label>
          </section>

          <section className="card">
            <h3><span className="step">2</span> Payment method</h3>
            <div className="pay-options">
              {METHODS.map(([v, title, sub, icon]) => (
                <label key={v} className={`pay-option ${paymentMethod === v ? 'active' : ''}`}>
                  <input type="radio" name="pay" value={v} checked={paymentMethod === v} onChange={() => setPaymentMethod(v)} />
                  <span className="pay-icon"><Icon name={icon} size={20} /></span>
                  <span><strong>{title}</strong><small>{sub}</small></span>
                </label>
              ))}
            </div>
            {paymentMethod !== 'cod' && <p className="muted small"><Icon name="info" size={14} /> Demo store: online payments are recorded as paid without a real payment gateway.</p>}
          </section>
        </div>

        <aside className="summary card">
          <h3>Your order</h3>
          <div className="mini-items">
            {cart.items.map((i) => (
              <div key={i.id} className="mini-item">
                <span className="mini-thumb"><img src={imageSrc(i.productImageUrl)} alt="" /><b>{i.quantity}</b></span>
                <span className="mini-name">{i.productName}{i.size && <small>{sizeLabel(i.size)}</small>}</span>
                <span>{money(i.subtotal)}</span>
              </div>
            ))}
          </div>
          {Number(cart.savings) > 0 && <div className="sum-row save"><span>You save</span><span>{money(cart.savings)}</span></div>}
          <div className="sum-row"><span>Shipping</span><span className="free">FREE</span></div>
          <div className="sum-total"><span>Total</span><span>{money(cart.total)}</span></div>
          {error && <div className="notice notice-error"><Icon name="alert" size={18} /> {error}</div>}
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
            {submitting ? 'Placing order…' : `Place order · ${money(cart.total)}`}
          </button>
          <Link to="/cart" className="link-arrow center"><Icon name="chevronLeft" size={16} /> Back to bag</Link>
        </aside>
      </form>
    </div>
  )
}
