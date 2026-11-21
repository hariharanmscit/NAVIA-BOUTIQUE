import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { errorMessage, imageSrc } from '../../lib/api'
import { money } from '../../lib/format'
import Icon from '../../components/Icon'
import { EmptyState, Spinner } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import ProductFormDrawer from './ProductFormDrawer'

const TABS = [['all', 'All'], ['active', 'Live'], ['inactive', 'Hidden'], ['featured', 'Bestsellers'], ['low-stock', 'Low stock']]

export default function AdminProducts() {
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [data, setData] = useState(null)
  const [categories, setCategories] = useState([])
  const [q, setQ] = useState('')
  const [drawer, setDrawer] = useState({ open: false, product: null })
  const [busy, setBusy] = useState(null)

  const status = params.get('status') || 'all'
  const categoryId = params.get('categoryId') || ''
  const page = Number(params.get('page') || 0)
  const query = params.get('q') || ''
  const sort = params.get('sort') || 'createdAt,desc'

  const load = useCallback(() => {
    const p = { status, page, size: 15, sort }
    if (categoryId) p.categoryId = categoryId
    if (query) p.q = query
    return api.get('/admin/products', { params: p }).then((r) => setData(r.data)).catch((err) => { toast.error(errorMessage(err)); setData({ content: [], totalElements: 0, totalPages: 0 }) })
  }, [status, page, categoryId, query, sort]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load() }, [load])
  useEffect(() => { setQ(query) }, [query])
  useEffect(() => { api.get('/categories').then((r) => setCategories(r.data)).catch(() => {}) }, [])
  useEffect(() => { if (params.get('new') === '1') { setDrawer({ open: true, product: null }); const n = new URLSearchParams(params); n.delete('new'); setParams(n, { replace: true }) } }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  const openEdit = async (p) => {
    try { const { data: full } = await api.get(`/admin/products/${p.id}`); setDrawer({ open: true, product: full }) } catch { setDrawer({ open: true, product: p }) }
  }

  const patch = async (p, body, msg) => {
    setBusy(p.id)
    try {
      const { data: updated } = await api.patch(`/admin/products/${p.id}/flags`, body)
      setData((d) => ({ ...d, content: d.content.map((x) => (x.id === p.id ? updated : x)) }))
      toast.success(msg(updated))
    } catch (err) { toast.error(errorMessage(err)) } finally { setBusy(null) }
  }

  const saveStock = async (p, value) => {
    const n = Number(value)
    if (!Number.isInteger(n) || n < 0 || n === p.stockQuantity) return
    setBusy(p.id)
    try {
      const { data: updated } = await api.patch(`/admin/products/${p.id}/stock`, { stockQuantity: n })
      setData((d) => ({ ...d, content: d.content.map((x) => (x.id === p.id ? updated : x)) }))
      toast.success(`Stock for “${p.name}” set to ${n}`)
    } catch (err) { toast.error(errorMessage(err)) } finally { setBusy(null) }
  }

  const remove = async (p) => {
    if (!window.confirm(`Delete “${p.name}”?\n\nIf it has been ordered before, it will be hidden from the shop instead so order history stays intact.`)) return
    setBusy(p.id)
    try {
      const { data: res } = await api.delete(`/products/${p.id}`)
      toast[res?.archived ? 'info' : 'success'](res?.message || 'Product deleted')
      load()
    } catch (err) { toast.error(errorMessage(err)) } finally { setBusy(null) }
  }

  const onSaved = (saved, { addAnother }) => {
    if (!addAnother) setDrawer({ open: false, product: null })
    load()
  }

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>Products</h2>
          <p className="muted">{data ? `${data.totalElements} product${data.totalElements === 1 ? '' : 's'}` : 'Loading…'} · manage your catalogue, prices and stock</p>
        </div>
        <button className="btn btn-primary" onClick={() => setDrawer({ open: true, product: null })}><Icon name="plus" size={18} /> Add product</button>
      </div>

      <div className="card admin-card">
        <div className="tabs-inline">
          {TABS.map(([k, l]) => <button key={k} className={status === k ? 'active' : ''} onClick={() => set({ status: k === 'all' ? '' : k })}>{l}</button>)}
        </div>
        <div className="admin-filters">
          <form className="filter-search" onSubmit={(e) => { e.preventDefault(); set({ q: q.trim() }) }}>
            <Icon name="search" size={17} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, SKU, tag, colour…" />
          </form>
          <select value={categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={sort} onChange={(e) => set({ sort: e.target.value })}>
            <option value="createdAt,desc">Newest</option>
            <option value="name,asc">Name A–Z</option>
            <option value="price,desc">Price high–low</option>
            <option value="price,asc">Price low–high</option>
            <option value="stockQuantity,asc">Stock low–high</option>
          </select>
        </div>

        {!data ? <Spinner /> : data.content.length === 0 ? (
          <EmptyState icon="box" title="No products here" text={query || categoryId || status !== 'all' ? 'Try a different filter.' : 'Add your first product to start selling.'}
            action={<button className="btn btn-primary" onClick={() => setDrawer({ open: true, product: null })}><Icon name="plus" size={16} /> Add product</button>} />
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Visible</th><th>Bestseller</th><th aria-label="Actions" /></tr>
              </thead>
              <tbody>
                {data.content.map((p) => (
                  <tr key={p.id} className={`${busy === p.id ? 'is-busy' : ''} ${!p.isActive ? 'is-hidden' : ''}`}>
                    <td>
                      <div className="prod-cell">
                        <img src={imageSrc(p.imageUrl)} alt="" onError={(e) => { e.currentTarget.src = '/placeholder-product.svg' }} />
                        <div>
                          <button className="link-strong" onClick={() => openEdit(p)}>{p.name}</button>
                          <small>{p.sku || 'No SKU'}{p.sizes?.length ? ` · ${p.sizes.join(', ')}` : ''}</small>
                        </div>
                      </div>
                    </td>
                    <td>{p.categoryName || <span className="muted">—</span>}</td>
                    <td>
                      <strong>{money(p.price)}</strong>
                      {p.discountPercent > 0 && <small className="block muted"><s>{money(p.originalPrice)}</s> · {p.discountPercent}% off</small>}
                    </td>
                    <td>
                      <input className={`stock-cell ${p.stockQuantity === 0 ? 'out' : p.stockQuantity <= 5 ? 'low' : ''}`} type="number" min="0" defaultValue={p.stockQuantity} key={p.stockQuantity}
                        onBlur={(e) => saveStock(p, e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} aria-label={`Stock for ${p.name}`} />
                    </td>
                    <td>
                      <input type="checkbox" className="switch" checked={!!p.isActive} disabled={busy === p.id}
                        onChange={(e) => patch(p, { isActive: e.target.checked }, (u) => (u.isActive ? `“${u.name}” is live` : `“${u.name}” hidden from shop`))} aria-label="Visible in shop" />
                    </td>
                    <td>
                      <button className={`star-btn ${p.isFeatured ? 'on' : ''}`} disabled={busy === p.id} aria-label="Toggle bestseller"
                        onClick={() => patch(p, { isFeatured: !p.isFeatured }, (u) => (u.isFeatured ? `“${u.name}” marked as bestseller` : `“${u.name}” removed from bestsellers`))}>
                        <Icon name="star" size={18} fill={p.isFeatured ? 'currentColor' : 'none'} />
                      </button>
                    </td>
                    <td>
                      <div className="row-actions">
                        {p.isActive && <Link to={`/products/${p.slug}`} target="_blank" className="icon-btn sm" title="View in shop"><Icon name="eye" size={17} /></Link>}
                        <button className="icon-btn sm" title="Edit" onClick={() => openEdit(p)}><Icon name="edit" size={17} /></button>
                        <button className="icon-btn sm danger" title="Delete" onClick={() => remove(p)}><Icon name="trash" size={17} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && data.totalPages > 1 && (
          <div className="pager">
            <button className="btn btn-outline btn-sm" disabled={page === 0} onClick={() => set({ page: page - 1 })}><Icon name="chevronLeft" size={16} /></button>
            <span className="muted">Page {page + 1} of {data.totalPages}</span>
            <button className="btn btn-outline btn-sm" disabled={page >= data.totalPages - 1} onClick={() => set({ page: page + 1 })}><Icon name="chevronRight" size={16} /></button>
          </div>
        )}
      </div>

      <ProductFormDrawer open={drawer.open} product={drawer.product} categories={categories}
        onClose={() => setDrawer({ open: false, product: null })} onSaved={onSaved}
        onCategoryCreated={(c) => setCategories((cs) => [...cs, c])} />
    </div>
  )
}
