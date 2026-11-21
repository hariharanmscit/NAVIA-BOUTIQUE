import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage, imageSrc } from '../../lib/api'
import { date, money, shortId } from '../../lib/format'
import Icon from '../../components/Icon'
import { Spinner, StatusBadge } from '../../components/ui'

const STATUS_COLORS = { pending: '#c98a1b', paid: '#2f6fb0', processing: '#7a4fb0', shipped: '#1f8a8a', delivered: '#2f7a4f', cancelled: '#a33' }

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => { api.get('/admin/dashboard').then((r) => setStats(r.data)).catch((e) => setError(errorMessage(e))) }, [])

  if (error) return <div className="notice notice-error"><Icon name="alert" /> {error}</div>
  if (!stats) return <Spinner label="Loading dashboard…" />

  const totalByStatus = Object.values(stats.ordersByStatus || {}).reduce((a, b) => a + b, 0)
  const maxCat = Math.max(1, ...(stats.categories || []).map((c) => c.productCount || 0))

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div><h2>Good to see you 👋</h2><p className="muted">Here&apos;s how Navia Boutique is doing.</p></div>
        <Link to="/admin/products?new=1" className="btn btn-primary"><Icon name="plus" size={18} /> Add product</Link>
      </div>

      <div className="kpis">
        <div className="kpi"><span className="kpi-icon plum"><Icon name="chart" /></span><div><small>Revenue</small><strong>{money(stats.totalRevenue)}</strong><em>excl. cancelled</em></div></div>
        <div className="kpi"><span className="kpi-icon gold"><Icon name="orders" /></span><div><small>Orders</small><strong>{stats.totalOrders}</strong><em>avg. {money(stats.averageOrderValue)}</em></div></div>
        <div className="kpi"><span className="kpi-icon green"><Icon name="box" /></span><div><small>Products</small><strong>{stats.totalProducts}</strong><em>{stats.activeProducts} live in shop</em></div></div>
        <div className="kpi"><span className="kpi-icon blue"><Icon name="user" /></span><div><small>Customers</small><strong>{stats.totalCustomers}</strong><em>registered</em></div></div>
        <div className="kpi warn"><span className="kpi-icon red"><Icon name="alert" /></span><div><small>Low stock</small><strong>{stats.lowStockProducts}</strong><em>{stats.outOfStockProducts} sold out</em></div></div>
      </div>

      <div className="dash-grid">
        <section className="card admin-card span-2">
          <div className="card-head"><h3>Recent orders</h3><Link to="/admin/orders" className="link-arrow">All orders <Icon name="arrowRight" size={15} /></Link></div>
          {stats.recentOrders?.length ? (
            <div className="table-wrap">
              <table className="admin-table compact">
                <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>
                  {stats.recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td><Link to={`/orders/${o.id}`} className="link-strong">{shortId(o.id)}</Link></td>
                      <td>{o.customerName || '—'}<small className="block muted">{o.customerEmail}</small></td>
                      <td>{date(o.createdAt)}</td>
                      <td>{o.itemCount}</td>
                      <td><strong>{money(o.totalAmount)}</strong></td>
                      <td><StatusBadge status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="muted pad">No orders yet. They will appear here as customers check out.</p>}
        </section>

        <section className="card admin-card">
          <div className="card-head"><h3>Orders by status</h3></div>
          <div className="status-bar">
            {Object.entries(stats.ordersByStatus || {}).map(([s, n]) => n > 0 && <i key={s} style={{ flex: n, background: STATUS_COLORS[s] }} title={`${s}: ${n}`} />)}
            {totalByStatus === 0 && <i style={{ flex: 1, background: 'var(--line)' }} />}
          </div>
          <ul className="legend">
            {Object.entries(stats.ordersByStatus || {}).map(([s, n]) => (
              <li key={s}><span className="sw" style={{ background: STATUS_COLORS[s] }} /><span className="cap">{s}</span><strong>{n}</strong></li>
            ))}
          </ul>
        </section>

        <section className="card admin-card">
          <div className="card-head"><h3>Needs restocking</h3><Link to="/admin/products?status=low-stock" className="link-arrow">View <Icon name="arrowRight" size={15} /></Link></div>
          {stats.lowStockItems?.length ? (
            <ul className="restock">
              {stats.lowStockItems.map((p) => (
                <li key={p.id}>
                  <img src={imageSrc(p.imageUrl)} alt="" />
                  <span>{p.name}<small>{p.categoryName}</small></span>
                  <b className={p.stockQuantity === 0 ? 'out' : 'low'}>{p.stockQuantity === 0 ? 'Sold out' : `${p.stockQuantity} left`}</b>
                </li>
              ))}
            </ul>
          ) : <p className="muted pad">All products are well stocked. 🎉</p>}
        </section>

        <section className="card admin-card span-2">
          <div className="card-head"><h3>Catalogue by category</h3><Link to="/admin/categories" className="link-arrow">Manage <Icon name="arrowRight" size={15} /></Link></div>
          <div className="cat-bars">
            {(stats.categories || []).map((c) => (
              <Link key={c.id} to={`/admin/products?categoryId=${c.id}`} className="cat-bar">
                <span>{c.name}</span>
                <span className="bar"><i style={{ width: `${((c.productCount || 0) / maxCat) * 100}%` }} /></span>
                <strong>{c.productCount || 0}</strong>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
