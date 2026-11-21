import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { imageSrc } from '../lib/api'
import { date, money, shortId } from '../lib/format'
import Icon from '../components/Icon'
import { EmptyState, Spinner, StatusBadge } from '../components/ui'

export default function Orders() {
  const [orders, setOrders] = useState(null)

  useEffect(() => {
    api.get('/orders', { params: { size: 50 } }).then((r) => setOrders(r.data.content ?? r.data)).catch(() => setOrders([]))
  }, [])

  if (!orders) return <div className="container"><Spinner label="Loading orders…" /></div>
  if (orders.length === 0) {
    return <div className="container page"><EmptyState icon="orders" title="No orders yet" text="When you place an order it will show up here." action={<Link to="/products" className="btn btn-primary">Start shopping</Link>} /></div>
  }

  return (
    <div className="container page narrow">
      <h1 className="page-title">My orders</h1>
      <div className="order-list">
        {orders.map((o) => (
          <Link key={o.id} to={`/orders/${o.id}`} className="order-card">
            <div className="order-card-head">
              <div><strong>Order {shortId(o.id)}</strong><span className="muted">Placed {date(o.createdAt)}</span></div>
              <StatusBadge status={o.status} />
            </div>
            <div className="order-card-body">
              <div className="thumb-stack">
                {o.items.slice(0, 4).map((i, k) => <img key={k} src={imageSrc(i.productImageUrl)} alt="" />)}
                {o.items.length > 4 && <span>+{o.items.length - 4}</span>}
              </div>
              <div className="order-card-sum">
                <span className="muted">{o.itemCount ?? o.items.length} item(s)</span>
                <strong>{money(o.totalAmount)}</strong>
              </div>
              <Icon name="chevronRight" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
