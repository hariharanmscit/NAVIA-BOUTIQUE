const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const inr2 = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 })

export const money = (v) => (v === null || v === undefined || v === '' ? '' : (Number(v) % 1 === 0 ? inr : inr2).format(Number(v)))

export const date = (v) => (v ? new Date(v).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')
export const dateTime = (v) => (v ? new Date(v).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—')

export const shortId = (id) => (id ? `#${String(id).slice(0, 8).toUpperCase()}` : '')

export const slugify = (s) => String(s || '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-+|-+$)/g, '').slice(0, 200)

export const PAYMENT_LABELS = { cod: 'Cash on Delivery', upi: 'UPI', card: 'Card' }

export const ORDER_STATUSES = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled']

export const discountOf = (price, original) => {
  const p = Number(price), o = Number(original)
  return o > p && o > 0 ? Math.round(((o - p) / o) * 100) : 0
}

export const sizeLabel = (s) => (!s ? '' : /free/i.test(s) ? s : `Size ${s}`)
