import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api, { errorMessage } from '../lib/api'
import ProductCard from '../components/ProductCard'
import Icon from '../components/Icon'
import { Breadcrumbs, EmptyState, ProductSkeleton } from '../components/ui'

const SORTS = [
  ['createdAt,desc', 'Newest first'],
  ['price,asc', 'Price: low to high'],
  ['price,desc', 'Price: high to low'],
  ['name,asc', 'Name: A to Z'],
]
const PRICES = [
  ['', '', 'Any price'],
  ['', '1000', 'Under ₹1,000'],
  ['1000', '3000', '₹1,000 – ₹3,000'],
  ['3000', '10000', '₹3,000 – ₹10,000'],
  ['10000', '', 'Above ₹10,000'],
]

export default function Products() {
  const [params, setParams] = useSearchParams()
  const [categories, setCategories] = useState([])
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState(params.get('q') || '')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const category = params.get('category') || ''
  const sort = params.get('sort') || 'createdAt,desc'
  const page = Number(params.get('page') || 0)
  const minPrice = params.get('minPrice') || ''
  const maxPrice = params.get('maxPrice') || ''
  const inStock = params.get('inStock') === 'true'
  const onSale = params.get('onSale') === 'true'
  const featured = params.get('featured') === 'true'
  const query = params.get('q') || ''

  useEffect(() => { api.get('/categories').then((r) => setCategories(r.data)).catch(() => {}) }, [])
  useEffect(() => { setQ(query) }, [query])

  useEffect(() => {
    setData(null); setError('')
    const p = { page, size: 12, sort }
    if (category) p.category = category
    if (query) p.q = query
    if (minPrice) p.minPrice = minPrice
    if (maxPrice) p.maxPrice = maxPrice
    if (inStock) p.inStock = true
    if (onSale) p.onSale = true
    if (featured) p.featured = true
    api.get('/products', { params: p })
      .then((r) => setData(r.data))
      .catch((err) => { setError(errorMessage(err, 'Could not load products')); setData({ content: [], totalElements: 0, totalPages: 0 }) })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [category, sort, page, minPrice, maxPrice, inStock, onSale, featured, query])

  const set = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => (v === '' || v === false || v == null ? next.delete(k) : next.set(k, v)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  const current = categories.find((c) => c.slug === category)
  const title = query ? `Results for “${query}”` : current?.name || (featured ? 'Bestsellers' : onSale ? 'Sale' : 'All products')
  const activeChips = useMemo(() => {
    const chips = []
    if (current) chips.push(['category', current.name])
    if (query) chips.push(['q', `“${query}”`])
    if (minPrice || maxPrice) chips.push([['minPrice', 'maxPrice'], PRICES.find(([a, b]) => a === minPrice && b === maxPrice)?.[2] || 'Price'])
    if (inStock) chips.push(['inStock', 'In stock'])
    if (onSale) chips.push(['onSale', 'On sale'])
    if (featured) chips.push(['featured', 'Bestsellers'])
    return chips
  }, [current, query, minPrice, maxPrice, inStock, onSale, featured])

  const clearChip = (key) => set(Array.isArray(key) ? Object.fromEntries(key.map((k) => [k, ''])) : { [key]: '' })

  return (
    <div className="container shop">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Shop', to: current || query ? '/products' : undefined }, ...(current ? [{ label: current.name }] : [])]} />
      <div className="shop-head">
        <div>
          <h1>{title}</h1>
          <p className="muted">{current?.description || 'Handpicked styles from the Navia Boutique collection.'}</p>
        </div>
      </div>

      <div className="shop-layout">
        {filtersOpen && <div className="scrim show-md" onClick={() => setFiltersOpen(false)} />}
        <aside className={`filters ${filtersOpen ? 'open' : ''}`}>
          <div className="filters-head show-md"><strong>Filters</strong><button className="icon-btn" onClick={() => setFiltersOpen(false)}><Icon name="close" /></button></div>
          <form className="filter-search" onSubmit={(e) => { e.preventDefault(); set({ q: q.trim() }) }}>
            <Icon name="search" size={17} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" aria-label="Search products" />
          </form>

          <div className="filter-group">
            <h4>Category</h4>
            <button className={!category ? 'active' : ''} onClick={() => set({ category: '' })}>All categories</button>
            {categories.map((c) => (
              <button key={c.id} className={category === c.slug ? 'active' : ''} onClick={() => set({ category: c.slug })}>
                <span>{c.name}</span><small>{c.productCount ?? ''}</small>
              </button>
            ))}
          </div>

          <div className="filter-group">
            <h4>Price</h4>
            {PRICES.map(([min, max, label]) => (
              <label key={label} className="radio">
                <input type="radio" name="price" checked={minPrice === min && maxPrice === max} onChange={() => set({ minPrice: min, maxPrice: max })} />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="filter-group">
            <h4>Availability</h4>
            <label className="check"><input type="checkbox" checked={inStock} onChange={(e) => set({ inStock: e.target.checked })} /><span>In stock only</span></label>
            <label className="check"><input type="checkbox" checked={onSale} onChange={(e) => set({ onSale: e.target.checked })} /><span>On sale</span></label>
            <label className="check"><input type="checkbox" checked={featured} onChange={(e) => set({ featured: e.target.checked })} /><span>Bestsellers</span></label>
          </div>
        </aside>

        <section>
          <div className="shop-toolbar">
            <button className="btn btn-outline btn-sm show-md" onClick={() => setFiltersOpen(true)}><Icon name="filter" size={16} /> Filters</button>
            <span className="muted">{data ? `${data.totalElements} item${data.totalElements === 1 ? '' : 's'}` : 'Loading…'}</span>
            <label className="sort">
              <span className="hide-sm">Sort by</span>
              <select value={sort} onChange={(e) => set({ sort: e.target.value })}>
                {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          </div>

          {activeChips.length > 0 && (
            <div className="chips">
              {activeChips.map(([k, label]) => (
                <button key={label} className="chip" onClick={() => clearChip(k)}>{label}<Icon name="close" size={13} /></button>
              ))}
              <button className="chip chip-clear" onClick={() => setParams(new URLSearchParams())}>Clear all</button>
            </div>
          )}

          {error && <div className="notice notice-warn"><Icon name="alert" /> {error}</div>}

          <div className="product-grid">
            {!data && <ProductSkeleton count={9} />}
            {data?.content?.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
          {data && data.content.length === 0 && !error && (
            <EmptyState icon="search" title="No styles match these filters" text="Try removing a filter or searching for something else."
              action={<button className="btn btn-primary" onClick={() => setParams(new URLSearchParams())}>Clear filters</button>} />
          )}

          {data && data.totalPages > 1 && (
            <div className="pager">
              <button className="btn btn-outline btn-sm" disabled={page === 0} onClick={() => set({ page: page - 1 })}><Icon name="chevronLeft" size={16} /> Prev</button>
              {Array.from({ length: data.totalPages }).map((_, i) => (
                <button key={i} className={`pager-num ${i === page ? 'active' : ''}`} onClick={() => set({ page: i })}>{i + 1}</button>
              ))}
              <button className="btn btn-outline btn-sm" disabled={page >= data.totalPages - 1} onClick={() => set({ page: page + 1 })}>Next <Icon name="chevronRight" size={16} /></button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
