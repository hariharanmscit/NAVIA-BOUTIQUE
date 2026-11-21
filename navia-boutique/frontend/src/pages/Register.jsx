import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import AuthLayout from './AuthLayout'
import Icon from '../components/Icon'

export default function Register() {
  const { signUp } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const strength = Math.min(3, [/.{8,}/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((r) => r.test(form.password)).length - (form.password.length < 8 ? 3 : 0))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await signUp(form.email, form.password, form.fullName)
      toast.success(`Welcome to Navia, ${form.fullName.split(' ')[0]}!`)
      navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="Save your favourites and check out faster."
      footer={<>Already have an account? <Link to="/login" state={location.state}>Sign in</Link></>}>
      {error && <div className="notice notice-error"><Icon name="alert" size={18} /> {error}</div>}
      <form onSubmit={handleSubmit} className="stack">
        <label className="field"><span>Full name</span><input value={form.fullName} onChange={set('fullName')} required autoComplete="name" /></label>
        <label className="field"><span>Email</span><input type="email" value={form.email} onChange={set('email')} required autoComplete="email" /></label>
        <label className="field"><span>Password</span>
          <div className="pw-wrap">
            <input type={show ? 'text' : 'password'} value={form.password} minLength={8} onChange={set('password')} required autoComplete="new-password" />
            <button type="button" className="pw-toggle" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'}><Icon name={show ? 'eyeOff' : 'eye'} size={18} /></button>
          </div>
          {form.password && (
            <span className={`pw-meter s${Math.max(0, strength)}`}><i /><i /><i /><em>{form.password.length < 8 ? 'At least 8 characters' : ['Weak', 'Okay', 'Good', 'Strong'][Math.max(0, strength)]}</em></span>
          )}
        </label>
        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
      </form>
    </AuthLayout>
  )
}
