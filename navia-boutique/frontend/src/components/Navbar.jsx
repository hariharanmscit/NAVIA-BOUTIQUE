import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Logo from './Logo'
import Icon from './Icon'
import api from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import useWishlist from '../hooks/useWishlist'

export default function Navbar() {
  const { user, isAdmin, signOut } = useAuth()
  const { count } = useCart()
  const wish = useWishlist()
  const navigate = useNavigate()
  const location = useLocation()
  const [categories, setCategories] = useState([])
  const [menuOpen, setMenuOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const [q, setQ] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const userRef = useRef(null)

  useEffect(() => { api.get('/categories').then((r) => setCategories(r.data)).catch(() => {}) }, [])
  useEffect(() => { setMenuOpen(false); setUserOpen(false) }, [location.pathname, location.search])
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    const onClick = (e) => { if (userRef.current && !userRef.current.contains(e.target)) setUserOpen(false) }
    window.addEventListener('scroll', onScroll)
    document.addEventListener('mousedown', onClick)
    return () => { window.removeEventListener('scroll', onScroll); document.removeEventListener('mousedown', onClick) }
  }, [])

  const search = (e) => {
    e.preventDefault()
    navigate(q.trim() ? `/products?q=${encodeURIComponent(q.trim())}` : '/products')
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  const primary = categories.slice(0, 6)
  const isShop = location.pathname === '/products'
  const params = new URLSearchParams(location.search)

  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="announce">
        <span><Icon name="truck" size={14} /> Free shipping on every order</span>
        <span className="hide-sm"><Icon name="refresh" size={14} /> 7-day easy returns</span>
        <span className="hide-sm"><Icon name="sparkle" size={14} /> Handpicked by Navia stylists</span>
      </div>
      <div className="nav-main container">
        <button className="icon-btn show-md" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Icon name="menu" /></button>
        <Logo />
        <form className="nav-search hide-md" onSubmit={search} role="search">
          <Icon name="search" size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search sarees, kurtis, jhumkas…" aria-label="Search products" />
        </form>
        <div className="nav-icons">
          <Link to="/wishlist" className="icon-btn" aria-label="Wishlist">
            <Icon name="heart" />{wish.count > 0 && <span className="dot-count">{wish.count}</span>}
          </Link>
          <Link to="/cart" className="icon-btn" aria-label="Shopping bag">
            <Icon name="bag" />{count > 0 && <span className="dot-count">{count}</span>}
          </Link>
          {user ? (
            <div className="user-menu" ref={userRef}>
              <button className="avatar-btn" onClick={() => setUserOpen((v) => !v)} aria-expanded={userOpen}>
                <span className="avatar">{(user.fullName || user.email || '?').charAt(0).toUpperCase()}</span>
                <span className="hide-sm">{(user.fullName || '').split(' ')[0]}</span>
                <Icon name="chevronDown" size={16} />
              </button>
              {userOpen && (
                <div className="dropdown">
                  <div className="dropdown-head"><strong>{user.fullName}</strong><small>{user.email}</small></div>
                  {isAdmin && <Link to="/admin"><Icon name="chart" size={17} /> Admin panel</Link>}
                  <Link to="/account"><Icon name="user" size={17} /> My account</Link>
                  <Link to="/orders"><Icon name="orders" size={17} /> My orders</Link>
                  <Link to="/wishlist"><Icon name="heart" size={17} /> Wishlist</Link>
                  <button onClick={handleSignOut}><Icon name="logout" size={17} /> Sign out</button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn btn-sm btn-outline hide-sm">Sign in</Link>
          )}
        </div>
      </div>
      <nav className="nav-cats hide-md" aria-label="Categories">
        <div className="container">
          <Link to="/products" className={isShop && !location.search ? 'active' : ''}>All</Link>
          <Link to="/products?featured=true" className={isShop && params.get('featured') === 'true' ? 'active' : ''}>Bestsellers</Link>
          {primary.map((c) => (
            <Link key={c.id} to={`/products?category=${c.slug}`} className={isShop && params.get('category') === c.slug ? 'active' : ''}>{c.name}</Link>
          ))}
          <Link to="/products?onSale=true" className={`sale-link ${isShop && params.get('onSale') === 'true' ? 'active' : ''}`}>Sale</Link>
        </div>
      </nav>

      {menuOpen && <div className="scrim" onClick={() => setMenuOpen(false)} />}
      <aside className={`mobile-nav ${menuOpen ? 'open' : ''}`} aria-hidden={!menuOpen}>
        <div className="mobile-nav-head">
          <Logo compact />
          <button className="icon-btn" onClick={() => setMenuOpen(false)} aria-label="Close menu"><Icon name="close" /></button>
        </div>
        <form className="nav-search" onSubmit={search}>
          <Icon name="search" size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the boutique" />
        </form>
        <Link to="/products">Shop all</Link>
        <Link to="/products?featured=true">Bestsellers</Link>
        <Link to="/products?onSale=true">Sale</Link>
        <div className="mobile-nav-label">Categories</div>
        {categories.map((c) => <Link key={c.id} to={`/products?category=${c.slug}`}>{c.name}</Link>)}
        <div className="mobile-nav-label">Account</div>
        {user ? (
          <>
            {isAdmin && <Link to="/admin">Admin panel</Link>}
            <Link to="/account">My account</Link>
            <Link to="/orders">My orders</Link>
            <button onClick={handleSignOut}>Sign out</button>
          </>
        ) : (
          <><Link to="/login">Sign in</Link><Link to="/register">Create account</Link></>
        )}
      </aside>
    </header>
  )
}
