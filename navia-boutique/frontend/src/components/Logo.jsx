import { Link } from 'react-router-dom'

export function LogoMark({ size = 40 }) {
  return <img src="/logo-mark.svg" alt="" width={size * 0.857} height={size} className="logo-mark" />
}

export default function Logo({ to = '/', compact = false, light = false }) {
  return (
    <Link to={to} className={`logo ${light ? 'logo-light' : ''}`} aria-label="Navia Boutique - home">
      <LogoMark size={compact ? 36 : 44} />
      <span className="logo-text">
        <span className="logo-name">NAVIA</span>
        <span className="logo-sub">BOUTIQUE</span>
      </span>
    </Link>
  )
}
