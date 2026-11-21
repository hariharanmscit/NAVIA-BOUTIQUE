import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { errorMessage, imageSrc } from '../../lib/api'
import { dateTime, money, ORDER_STATUSES, PAYMENT_LABELS, shortId, sizeLabel } from '../../lib/format'
import Icon from '../../components/Icon'
import { EmptyState, Spinner, StatusBadge } from '../../components/ui'
import { useToast } from '../../context/ToastContext'

export default function AdminOrders() {
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [data, setData] = useState(null)
  const [openId, setOpenId] = useState(null)
  const status = params.get('status') || ''
  const page = Number(params.get('page') || 0)

  const load = useCallback(() => {
    const p = { page, size: 20 }
    if (status) p.status = status
    api.get('/admin/orders', { params: p }).then((r) => setData(r.data)).catch((e) => { toast.error(errorMessage(e)); setData({ content: [], totalPages: 0 }) })
  }, [status, page]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [load])

  const updateStatus = async (o, next) => {
    if (next === 'cancelled' && !window.confirm('Cancel this order? Stock will be returned and the order cannot be reopened.')) return
    try {
      const { data: updated } = await api.put(`/admin/orders/${o.id}/status`, { status: next })
      setData((d) => ({ ...d, content: d.content.map((x) => (x.id === o.id ? updated : x)) }))
      toast.success(`Order ${shortId(o.id)} → ${next}`)
    } catch (err) { toast.error(errorMessage(err)) }
  }

  const setFilter = (s) => { const n = new URLSearchParams(); if (s) n.set('status', s); setParams(n) }

  return (
    <div className="admin-page">
      <div className="admin-page-head"><div><h2>Orders</h2><p className="muted">Update status as you pack and ship. Cancelling returns stock automatically.</p></div></div>
      <div className="card admin-card">
        <div className="tabs-inline">
          <button className={!status ? 'active' : ''} onClick={() => setFilter('')}>All</button>
          {ORDER_STATUSES.map((s) => <button key={s} className={status === s ? 'active' : ''} onClick={() => setFilter(s)}><span className="cap">{s}</span></button>)}
        </div>
        {!data ? <Spinner /> : data.content.length === 0 ? <EmptyState icon="orders" title="No orders found" /> : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>Order</th><th>Customer</th><th>Placed</th><th>Payment</th><th>Total</th><th>Status</th><th aria-label="Expand" /></tr></thead>
              <tbody>
                {data.content.map((o) => (
                  <FragmentRow key={o.id} o={o} open={openId === o.id} onToggle={() => setOpenId(openId === o.id ? null : o.id)} onStatus={updateStatus} />
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && data.totalPages > 1 && (
          <div className="pager">
            <button className="btn btn-outline btn-sm" disabled={page === 0} onClick={() => { const n = new URLSearchParams(params); n.set('page', page - 1); setParams(n) }}><Icon name="chevronLeft" size={16} /></button>
            <span className="muted">Page {page + 1} of {data.totalPages}</span>
            <button className="btn btn-outline btn-sm" disabled={page >= data.totalPages - 1} onClick={() => { const n = new URLSearchParams(params); n.set('page', page + 1); setParams(n) }}><Icon name="chevronRight" size={16} /></button>
          </div>
        )}
      </div>
    </div>
  )
}

function FragmentRow({ o, open, onToggle, onStatus }) {
  return (
    <>
      <tr className={open ? 'is-selected' : ''}>
        <td><Link to={`/orders/${o.id}`} className="link-strong">{shortId(o.id)}</Link><small className="block muted">{o.itemCount} item(s)</small></td>
        <td>{o.customerName || '—'}<small className="block muted">{o.customerEmail}</small></td>
        <td>{dateTime(o.createdAt)}</td>
        <td>{PAYMENT_LABELS[o.paymentMethod] || o.paymentMethod}</td>
        <td><strong>{money(o.totalAmount)}</strong></td>
        <td>
          {o.status === 'cancelled' ? <StatusBadge status="cancelled" /> : (
            <select className={`status-select status-${o.status}`} value={o.status} onChange={(e) => onStatus(o, e.target.value)}>
              {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          )}
        </td>
        <td><button className="icon-btn sm" onClick={onToggle} aria-expanded={open} aria-label="Show items"><Icon name={open ? 'chevronDown' : 'chevronRight'} size={17} /></button></td>
      </tr>
      {open && (
        <tr className="expand-row">
          <td colSpan={7}>
            <div className="expand">
              <div className="expand-items">
                {o.items.map((it, i) => (
                  <div key={i} className="mini-item">
                    <span className="mini-thumb"><img src={imageSrc(it.productImageUrl)} alt="" /><b>{it.quantity}</b></span>
                    <span className="mini-name">{it.productName}<small>{money(it.unitPrice)}{it.size ? ` · ${sizeLabel(it.size)}` : ''}</small></span>
                    <span>{money(it.subtotal)}</span>
                  </div>
                ))}
              </div>
              <div className="expand-addr"><strong>Ship to</strong><p className="address">{o.shippingAddress}</p></div>
            </div>
          </td>
        </tr>
      )}
    </>
  )
}
