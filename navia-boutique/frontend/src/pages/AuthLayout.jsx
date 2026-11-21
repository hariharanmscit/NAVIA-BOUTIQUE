import { Link } from 'react-router-dom'
import { LogoMark } from '../components/Logo'

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth">
      <div className="auth-art">
        <div className="auth-art-inner">
          <img src="/catalog/navy-floor-length-anarkali.svg" alt="" className="a1" />
          <img src="/catalog/bridal-lehenga-crimson-zardozi.svg" alt="" className="a2" />
          <img src="/catalog/temple-gold-jhumkas-ruby.svg" alt="" className="a3" />
        </div>
        <blockquote>“Every piece tells the story of the hands that made it.”<span>— The Navia promise</span></blockquote>
      </div>
      <div className="auth-panel">
        <div className="auth-card">
          <Link to="/" className="auth-logo"><LogoMark size={52} /></Link>
          <h1>{title}</h1>
          {subtitle && <p className="muted">{subtitle}</p>}
          {children}
          {footer && <div className="auth-foot">{footer}</div>}
        </div>
      </div>
    </div>
  )
}
