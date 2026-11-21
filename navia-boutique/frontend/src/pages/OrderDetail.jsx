import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import api, { errorMessage, imageSrc } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { dateTime, money, PAYMENT_LABELS, shortId, sizeLabel } from '../lib/format'
import Icon from '../components/Icon'
import { EmptyState, Spinner, StatusBadge } from '../components/ui'

const STEPS = [['pending', 'Placed'], ['paid', 'Confirmed'], ['processing', 'Packed'], ['shipped', 'Shipped'], ['delivered', 'Delivered']]

export default function OrderDetail() {
  const { id } = useParams()
  const location = useLocation()
  const { isAdmin } = useAuth()
  const toast = useToast()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(false)

  useEffect(() => {
    api.get(`/orders/${id}`).then((r) => setOrder(r.data)).catch(() => setError('Order not found'))
  }, [id])

  if (error) return <div className="container page"><EmptyState icon="orders" title={error} action={<Link to="/orders" className="btn btn-primary">My orders</Link>} /></div>
  if (!order) return <div className="container"><Spinner /></div>

  const cancelled = order.status === 'cancelled'
  const stepIndex = Math.max(0, STEPS.findIndex(([s]) => s === order.status))
  const canCancel = ['pending', 'paid', 'processing'].includes(order.status) && !isAdmin

  const cancel = async () => {
    if (!window.confirm('Cancel this order? Items will be returned to stock.')) return
    setCancelling(true)
    try {
      const { data } = await api.post(`/orders/${order.id}/cancel`)
      setOrder(data)
      toast.info('Your order has been cancelled')
    } catch (err) {
      toast.error(errorMessage(err, 'Could not cancel the order'))
    } finally {
      setCancelling(false)
    }
  }

  return (
    <div className="container page narrow">
      {location.state?.justPlaced && (
        <div className="success-hero">
          <span className="success-icon"><Icon name="check" size={30} /></span>
          <h1>Thank you! Your order is placed.</h1>
          <p>We&apos;ve received order {shortId(order.id)} and will start packing it soon.</p>
        </div>
      )}
      <div className="order-head">
        <div>
          <Link to={isAdmin ? '/admin/orders' : '/orders'} className="link-arrow"><Icon name="chevronLeft" size={16} /> {isAdmin ? 'All orders' : 'My orders'}</Link>
          <h1 className="page-title">Order {shortId(order.id)}</h1>
          <span className="muted">Placed on {dateTime(order.createdAt)}</span>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {!cancelled ? (
        <div className="tracker card">
          {STEPS.map(([s, label], i) => (
            <div key={s} className={`trk ${i <= stepIndex ? 'done' : ''} ${i === stepIndex ? 'now' : ''}`}>
              <span className="trk-dot">{i <= stepIndex ? <Icon name="check" size={14} /> : i + 1}</span>
              <span>{label}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="notice notice-warn"><Icon name="info" /> This order was cancelled. Any items have been returned to stock.</div>
      )}

      <div className="order-grid">
        <section className="card">
          <h3>Items</h3>
          {order.items.map((it, i) => (
            <div key={i} className="mini-item lg">
              <span className="mini-thumb"><img src={imageSrc(it.productImageUrl)} alt="" /></span>
              <span className="mini-name">
                {it.productSlug ? <Link to={`/products/${it.productSlug}`}>{it.productName}</Link> : it.productName}
                <small>{it.quantity} × {money(it.unitPrice)}{it.size ? ` · ${sizeLabel(it.size)}` : ''}</small>
              </span>
              <span>{money(it.subtotal)}</span>
            </div>
          ))}
          <div className="sum-total"><span>Total</span><span>{money(order.totalAmount)}</span></div>
        </section>
        <section className="card">
          <h3>Delivery</h3>
          <p className="address">{order.shippingAddress}</p>
          <h3>Payment</h3>
          <p>{PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}</p>
          {canCancel && <button className="btn btn-outline btn-block danger" onClick={cancel} disabled={cancelling}>{cancelling ? 'Cancelling…' : 'Cancel order'}</button>}
        </section>
      </div>
    </div>
  )
}
