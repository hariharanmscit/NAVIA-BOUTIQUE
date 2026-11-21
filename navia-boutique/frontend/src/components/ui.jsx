import { Link } from 'react-router-dom'
import Icon from './Icon'
import { money } from '../lib/format'

export function Price({ price, originalPrice, discountPercent, size = 'md' }) {
  const showMrp = originalPrice && Number(originalPrice) > Number(price)
  return (
    <div className={`price-row price-${size}`}>
      <span className="price">{money(price)}</span>
      {showMrp && <span className="mrp">{money(originalPrice)}</span>}
      {showMrp && discountPercent > 0 && <span className="off">{discountPercent}% off</span>}
    </div>
  )
}

export function QtyStepper({ value, min = 1, max = 99, onChange, disabled, size = 'md' }) {
  return (
    <div className={`qty qty-${size}`}>
      <button type="button" aria-label="Decrease" disabled={disabled || value <= min} onClick={() => onChange(value - 1)}><Icon name="minus" size={16} /></button>
      <span aria-live="polite">{value}</span>
      <button type="button" aria-label="Increase" disabled={disabled || value >= max} onClick={() => onChange(value + 1)}><Icon name="plus" size={16} /></button>
    </div>
  )
}

export function Spinner({ label }) {
  return <div className="spinner-wrap"><span className="spinner" />{label && <span>{label}</span>}</div>
}

export function EmptyState({ icon = 'bag', title, text, action }) {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon name={icon} size={30} /></div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  )
}

export function StatusBadge({ status }) {
  return <span className={`status status-${status}`}>{status}</span>
}

export function Breadcrumbs({ items }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      {items.map((it, i) => (
        <span key={i}>
          {it.to ? <Link to={it.to}>{it.label}</Link> : <span aria-current="page">{it.label}</span>}
          {i < items.length - 1 && <Icon name="chevronRight" size={13} />}
        </span>
      ))}
    </nav>
  )
}

export function SectionTitle({ eyebrow, title, action }) {
  return (
    <div className="section-title">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
      </div>
      {action}
    </div>
  )
}

export function ProductSkeleton({ count = 8 }) {
  return Array.from({ length: count }).map((_, i) => (
    <div className="pcard skeleton" key={i}>
      <div className="pcard-media" />
      <div className="sk-line w60" /><div className="sk-line w40" />
    </div>
  ))
}
