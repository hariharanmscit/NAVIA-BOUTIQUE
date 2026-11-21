import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { errorMessage } from '../lib/api'
import Icon from '../components/Icon'

export default function Account() {
  const { profile, updateProfile, isAdmin } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ fullName: profile?.fullName || '', phone: profile?.phone || '', address: profile?.address || '' })
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try { await updateProfile(form); toast.success('Profile updated') } catch (err) { toast.error(errorMessage(err)) } finally { setSaving(false) }
  }

  return (
    <div className="container page narrow">
      <div className="account-head">
        <span className="avatar xl">{(profile?.fullName || '?').charAt(0).toUpperCase()}</span>
        <div>
          <h1 className="page-title">{profile?.fullName}</h1>
          <span className="muted">{profile?.email}{isAdmin && ' · Administrator'}</span>
        </div>
      </div>
      <div className="account-links">
        <Link to="/orders" className="card link-card"><Icon name="orders" /><span><strong>My orders</strong><small>Track, cancel and view past orders</small></span></Link>
        <Link to="/wishlist" className="card link-card"><Icon name="heart" /><span><strong>Wishlist</strong><small>Pieces you saved for later</small></span></Link>
        {isAdmin && <Link to="/admin" className="card link-card"><Icon name="chart" /><span><strong>Admin panel</strong><small>Products, orders and categories</small></span></Link>}
      </div>
      <form className="card" onSubmit={save}>
        <h3>Profile details</h3>
        <div className="form-grid">
          <label className="field"><span>Full name</span><input value={form.fullName} onChange={set('fullName')} required /></label>
          <label className="field"><span>Phone</span><input value={form.phone} onChange={set('phone')} inputMode="tel" /></label>
          <label className="field span-2"><span>Default delivery address</span><textarea rows={3} value={form.address} onChange={set('address')} /></label>
        </div>
        <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
      </form>
    </div>
  )
}
