import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Logo from '../../components/Logo'
import Icon from '../../components/Icon'
import { useAuth } from '../../context/AuthContext'

const NAV = [
  ['/admin', 'Dashboard', 'chart', true],
  ['/admin/products', 'Products', 'box'],
  ['/admin/categories', 'Categories', 'folder'],
  ['/admin/orders', 'Orders', 'orders'],
]

export default function AdminLayout() {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const current = NAV.find(([to, , , end]) => (end ? location.pathname === to : location.pathname.startsWith(to)))

  return (
    <div className="admin">
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`admin-side ${open ? 'open' : ''}`}>
        <div className="admin-brand"><Logo to="/admin" compact light /><span className="admin-pill">Admin</span></div>
        <nav>
          {NAV.map(([to, label, icon, end]) => (
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}><Icon name={icon} size={19} /> {label}</NavLink>
          ))}
        </nav>
        <div className="admin-side-foot">
          <Link to="/" className="side-link"><Icon name="store" size={18} /> View store</Link>
          <button className="side-link" onClick={async () => { await signOut(); navigate('/') }}><Icon name="logout" size={18} /> Sign out</button>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-top">
          <button className="icon-btn show-md" onClick={() => setOpen(true)} aria-label="Menu"><Icon name="menu" /></button>
          <h1>{current?.[1] || 'Admin'}</h1>
          <div className="admin-user">
            <span className="avatar">{(profile?.fullName || 'A').charAt(0)}</span>
            <span className="hide-sm"><strong>{profile?.fullName}</strong><small>{profile?.email}</small></span>
          </div>
        </header>
        <div className="admin-content"><Outlet /></div>
      </div>
    </div>
  )
}
