import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { imageSrc } from '../lib/api'
import ProductCard from '../components/ProductCard'
import Icon from '../components/Icon'
import { SectionTitle, ProductSkeleton } from '../components/ui'

const HERO = [
  ['bridal-lehenga-crimson-zardozi', 'Bridal Lehenga - Crimson Zardozi'],
  ['kanjivaram-silk-saree-maroon-gold', 'Kanjivaram Silk Saree'],
  ['navy-floor-length-anarkali', 'Navy Anarkali'],
]

export default function Home() {
  const [categories, setCategories] = useState([])
  const [featured, setFeatured] = useState(null)
  const [arrivals, setArrivals] = useState(null)
  const [sale, setSale] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data)).catch(() => setError(true))
    api.get('/products', { params: { featured: true, size: 8 } }).then((r) => setFeatured(r.data.content)).catch(() => setFeatured([]))
    api.get('/products', { params: { size: 8, sort: 'createdAt,desc' } }).then((r) => setArrivals(r.data.content)).catch(() => setArrivals([]))
    api.get('/products', { params: { onSale: true, inStock: true, size: 4, sort: 'price,desc' } }).then((r) => setSale(r.data.content)).catch(() => setSale([]))
  }, [])

  const totalStyles = categories.reduce((n, c) => n + (c.productCount || 0), 0)

  return (
    <div className="home">
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">The Festive Edit · 2026</span>
            <h1>Draped in <em>heritage</em>,<br />made for today.</h1>
            <p>Kanjivarams, lehengas, everyday kurtis and finishing jewellery — handpicked from weavers and artisans across India.</p>
            <div className="hero-ctas">
              <Link to="/products" className="btn btn-primary btn-lg">Shop the collection <Icon name="arrowRight" size={18} /></Link>
              <Link to="/products?category=lehengas" className="btn btn-ghost btn-lg">Wedding edit</Link>
            </div>
            <div className="hero-stats">
              <div><strong>{totalStyles || '60+'}</strong><span>curated styles</span></div>
              <div><strong>{categories.length || 11}</strong><span>collections</span></div>
              <div><strong>7-day</strong><span>easy returns</span></div>
            </div>
          </div>
          <div className="hero-art">
            {HERO.map(([slug, label], i) => (
              <Link key={slug} to={`/products/${slug}`} className={`hero-tile t${i}`}>
                <img src={`/catalog/${slug}.svg`} alt={label} />
                {i === 0 && <span className="hero-tag">{label}</span>}
              </Link>
            ))}
            <div className="hero-seal"><img src="/logo-mark.svg" alt="" /><span>Since<br />2026</span></div>
          </div>
        </div>
      </section>

      {error && (
        <div className="container"><div className="notice notice-warn"><Icon name="alert" /> Couldn&apos;t reach the store server. Start the backend on port 5000 and refresh.</div></div>
      )}

      <section className="container section">
        <SectionTitle eyebrow="Shop by category" title="Find your favourite" action={<Link to="/products" className="link-arrow">View all <Icon name="arrowRight" size={16} /></Link>} />
        <div className="cat-rail">
          {categories.map((c) => (
            <Link key={c.id} to={`/products?category=${c.slug}`} className="cat-chip">
              <span className="cat-img"><img src={imageSrc(c.imageUrl)} alt="" loading="lazy" /></span>
              <span className="cat-name">{c.name}</span>
              <small>{c.productCount ?? 0} styles</small>
            </Link>
          ))}
        </div>
      </section>

      <section className="container section">
        <SectionTitle eyebrow="Loved by our customers" title="Bestsellers" action={<Link to="/products?featured=true" className="link-arrow">Shop bestsellers <Icon name="arrowRight" size={16} /></Link>} />
        <div className="product-grid">
          {featured ? featured.map((p) => <ProductCard key={p.id} product={p} />) : <ProductSkeleton count={4} />}
        </div>
      </section>

      <section className="container section">
        <div className="promo-split">
          <Link to="/products?category=sarees" className="promo promo-plum">
            <div>
              <span className="eyebrow">Handloom heroes</span>
              <h3>Silk sarees woven to last generations</h3>
              <span className="btn btn-gold btn-sm">Explore sarees</span>
            </div>
            <img src="/catalog/kanjivaram-silk-saree-maroon-gold.svg" alt="" />
          </Link>
          <Link to="/products?category=jewellery" className="promo promo-cream">
            <div>
              <span className="eyebrow">Finishing touches</span>
              <h3>Jhumkas, kundan &amp; bangles from ₹499</h3>
              <span className="btn btn-primary btn-sm">Shop jewellery</span>
            </div>
            <img src="/catalog/temple-gold-jhumkas-ruby.svg" alt="" />
          </Link>
        </div>
      </section>

      <section className="container section">
        <SectionTitle eyebrow="Just landed" title="New arrivals" action={<Link to="/products" className="link-arrow">See everything <Icon name="arrowRight" size={16} /></Link>} />
        <div className="product-grid">
          {arrivals ? arrivals.map((p) => <ProductCard key={p.id} product={p} />) : <ProductSkeleton count={8} />}
        </div>
      </section>

      {sale && sale.length > 0 && (
        <section className="sale-band">
          <div className="container sale-inner">
            <div className="sale-copy">
              <span className="eyebrow">Limited time</span>
              <h2>Festive prices<br />across the boutique</h2>
              <p>Prices already reduced — no code needed.</p>
              <Link to="/products?onSale=true" className="btn btn-gold btn-lg">Shop the sale</Link>
            </div>
            <div className="sale-grid">
              {sale.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      <section className="container section perks">
        {[
          ['truck', 'Free shipping', 'On every order, across India'],
          ['refresh', 'Easy returns', '7-day hassle-free returns'],
          ['shield', 'Secure checkout', 'COD, UPI and cards'],
          ['sparkle', 'Artisan made', 'Direct from weavers & makers'],
        ].map(([icon, t, s]) => (
          <div className="perk" key={t}><span className="perk-icon"><Icon name={icon} size={22} /></span><div><strong>{t}</strong><span>{s}</span></div></div>
        ))}
      </section>

      <section className="container section newsletter">
        <div>
          <span className="eyebrow">The Navia letter</span>
          <h2>New drops, styling notes &amp; early sale access</h2>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); e.currentTarget.reset() }}>
          <input type="email" required placeholder="Your email address" aria-label="Email address" />
          <button className="btn btn-primary">Subscribe</button>
        </form>
      </section>
    </div>
  )
}
