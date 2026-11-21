import { useEffect, useMemo, useRef, useState } from 'react'
import api, { errorMessage, imageSrc } from '../../lib/api'
import { discountOf, money, slugify } from '../../lib/format'
import Icon from '../../components/Icon'
import { useToast } from '../../context/ToastContext'

const SIZE_PRESETS = {
  Apparel: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  'Free Size': ['Free Size'],
  Footwear: ['36', '37', '38', '39', '40', '41'],
  Jeans: ['26', '28', '30', '32', '34'],
}
const COLOURS = [
  ['Maroon', '#7d1734'], ['Red', '#c0202f'], ['Pink', '#e7a1b0'], ['Mustard', '#d9a326'], ['Gold', '#c9a24a'],
  ['Emerald', '#0f6b4f'], ['Teal', '#2f6f73'], ['Navy', '#1f3a6b'], ['Lavender', '#b4a3d6'], ['Ivory', '#efe7d6'], ['Black', '#1d1b20'],
]
const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
const MAX_MB = 5

const EMPTY = {
  id: null, name: '', slug: '', description: '', categoryId: '', price: '', originalPrice: '', stockQuantity: 10,
  sku: '', imageUrl: '', galleryUrls: [], sizes: [], color: '', fabric: '', tags: [], isActive: true, isFeatured: false,
}

function fromProduct(p) {
  if (!p) return { ...EMPTY }
  return {
    id: p.id, name: p.name || '', slug: p.slug || '', description: p.description || '', categoryId: p.categoryId || '',
    price: p.price ?? '', originalPrice: p.originalPrice ?? '', stockQuantity: p.stockQuantity ?? 0, sku: p.sku || '',
    imageUrl: p.imageUrl || '', galleryUrls: (p.galleryUrls || []).filter((u) => u !== p.imageUrl),
    sizes: p.sizes || [], color: p.color || '', fabric: p.fabric || '', tags: p.tags || [],
    isActive: p.isActive !== false, isFeatured: !!p.isFeatured,
  }
}

export default function ProductFormDrawer({ open, product, categories, onClose, onSaved, onCategoryCreated }) {
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [initial, setInitial] = useState(EMPTY)
  const [slugTouched, setSlugTouched] = useState(false)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(0)
  const [drag, setDrag] = useState(false)
  const [urlInput, setUrlInput] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [sizeInput, setSizeInput] = useState('')
  const [newCat, setNewCat] = useState(null)
  const fileRef = useRef(null)
  const nameRef = useRef(null)
  const isEdit = !!form.id

  useEffect(() => {
    if (!open) return
    const f = fromProduct(product)
    setForm(f); setInitial(f); setErrors({}); setSlugTouched(!!product); setUrlInput(''); setTagInput(''); setSizeInput(''); setNewCat(null)
    setTimeout(() => nameRef.current?.focus(), 250)
  }, [open, product])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') requestClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  })

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(initial), [form, initial])
  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })) }
  const requestClose = () => { if (!dirty || window.confirm('Discard unsaved changes?')) onClose() }

  const onName = (v) => {
    setForm((f) => ({ ...f, name: v, slug: slugTouched ? f.slug : slugify(v) }))
    setErrors((e) => ({ ...e, name: undefined }))
  }

  const category = categories.find((c) => c.id === form.categoryId)
  const discount = discountOf(form.price, form.originalPrice)
  const allImages = [form.imageUrl, ...form.galleryUrls].filter(Boolean)

  // ---------------------------------------------------------------- images
  const upload = async (files) => {
    const list = Array.from(files || [])
    for (const file of list) {
      if (!ALLOWED.includes(file.type)) { toast.error(`${file.name}: only PNG, JPG, WEBP or GIF images`); continue }
      if (file.size > MAX_MB * 1024 * 1024) { toast.error(`${file.name} is larger than ${MAX_MB} MB`); continue }
      setUploading((n) => n + 1)
      try {
        const data = new FormData()
        data.append('file', file)
        const res = await api.post('/products/upload-image', data, { headers: { 'Content-Type': 'multipart/form-data' } })
        addImage(res.data.imageUrl)
      } catch (err) {
        toast.error(errorMessage(err, `Could not upload ${file.name}`))
      } finally {
        setUploading((n) => n - 1)
      }
    }
  }
  const addImage = (url) => {
    setForm((f) => (f.imageUrl ? { ...f, galleryUrls: f.galleryUrls.includes(url) || f.imageUrl === url ? f.galleryUrls : [...f.galleryUrls, url] } : { ...f, imageUrl: url }))
    setErrors((e) => ({ ...e, imageUrl: undefined }))
  }
  const removeImage = (url) => setForm((f) => {
    if (f.imageUrl === url) { const [next, ...rest] = f.galleryUrls; return { ...f, imageUrl: next || '', galleryUrls: rest } }
    return { ...f, galleryUrls: f.galleryUrls.filter((u) => u !== url) }
  })
  const makeCover = (url) => setForm((f) => ({ ...f, imageUrl: url, galleryUrls: [f.imageUrl, ...f.galleryUrls.filter((u) => u !== url)].filter(Boolean) }))
  const addUrl = () => {
    const u = urlInput.trim()
    if (!u) return
    if (!/^(https?:\/\/|\/)/.test(u)) { toast.error('Image URL must start with http(s):// or /'); return }
    addImage(u); setUrlInput('')
  }

  // ---------------------------------------------------------------- chips
  const toggleSize = (s) => set('sizes', form.sizes.includes(s) ? form.sizes.filter((x) => x !== s) : [...form.sizes, s])
  const applyPreset = (name) => set('sizes', SIZE_PRESETS[name])
  const addTag = (raw) => {
    const t = raw.trim().toLowerCase().replace(/^#/, '').replace(/\s+/g, '-')
    if (t && !form.tags.includes(t)) set('tags', [...form.tags, t])
    setTagInput('')
  }
  const genSku = () => {
    const prefix = (category?.name || form.name || 'NAV').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'X')
    set('sku', `NAV-${prefix}-${Math.floor(100 + Math.random() * 900)}`)
  }

  const createCategory = async () => {
    if (!newCat?.trim()) return
    try {
      const { data } = await api.post('/categories', { name: newCat.trim() })
      onCategoryCreated?.(data)
      set('categoryId', data.id)
      setNewCat(null)
      toast.success(`Category “${data.name}” created`)
    } catch (err) { toast.error(errorMessage(err, 'Could not create category')) }
  }

  // ---------------------------------------------------------------- save
  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Product name is required'
    if (form.price === '' || Number(form.price) < 0) e.price = 'Enter a valid selling price'
    if (form.originalPrice !== '' && Number(form.originalPrice) > 0 && Number(form.originalPrice) < Number(form.price)) e.originalPrice = 'MRP should be higher than the selling price'
    if (form.stockQuantity === '' || Number(form.stockQuantity) < 0 || !Number.isInteger(Number(form.stockQuantity))) e.stockQuantity = 'Stock must be 0 or more'
    if (form.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) e.slug = 'Use lowercase letters, numbers and hyphens only'
    setErrors(e)
    if (Object.keys(e).length) {
      document.querySelector(`.drawer [data-field="${Object.keys(e)[0]}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    return Object.keys(e).length === 0
  }

  const save = async (addAnother = false) => {
    if (!validate()) return
    setSaving(true)
    const payload = {
      name: form.name.trim(), slug: form.slug || null, description: form.description,
      categoryId: form.categoryId || null, price: Number(form.price),
      originalPrice: form.originalPrice === '' ? null : Number(form.originalPrice),
      stockQuantity: Number(form.stockQuantity), sku: form.sku || null,
      imageUrl: form.imageUrl || null, galleryUrls: allImages,
      sizes: form.sizes, color: form.color, fabric: form.fabric, tags: form.tags,
      isActive: form.isActive, isFeatured: form.isFeatured,
    }
    try {
      const { data } = isEdit ? await api.put(`/products/${form.id}`, payload) : await api.post('/products', payload)
      toast.success(isEdit ? `“${data.name}” updated` : `“${data.name}” added to the store`)
      onSaved(data, { addAnother })
      if (addAnother) {
        const f = { ...EMPTY, categoryId: form.categoryId, sizes: form.sizes }
        setForm(f); setInitial(f); setSlugTouched(false); setErrors({})
        document.querySelector('.drawer-body')?.scrollTo({ top: 0, behavior: 'smooth' })
        setTimeout(() => nameRef.current?.focus(), 200)
      }
    } catch (err) {
      const msg = errorMessage(err, 'Could not save product')
      if (/sku/i.test(msg)) setErrors((e) => ({ ...e, sku: msg }))
      else if (/slug/i.test(msg)) setErrors((e) => ({ ...e, slug: msg }))
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const checklist = [
    ['Name', !!form.name.trim()],
    ['Category', !!form.categoryId],
    ['Cover image', !!form.imageUrl],
    ['Price', form.price !== ''],
    ['Description', form.description.trim().length >= 20],
    ['Sizes', form.sizes.length > 0],
  ]
  const done = checklist.filter(([, ok]) => ok).length

  if (!open) return null

  return (
    <div className="drawer-wrap" role="dialog" aria-modal="true" aria-label={isEdit ? 'Edit product' : 'Add product'}>
      <div className="drawer-scrim" onClick={requestClose} />
      <div className="drawer">
        <div className="drawer-head">
          <div>
            <span className="eyebrow">{isEdit ? 'Edit product' : 'New product'}</span>
            <h2>{form.name || (isEdit ? 'Untitled product' : 'Add a product to Navia')}</h2>
          </div>
          <button className="icon-btn" onClick={requestClose} aria-label="Close"><Icon name="close" /></button>
        </div>

        <div className="drawer-body">
          <div className="pf-grid">
            <div className="pf-main">
              {/* ---------------- Basic */}
              <section className="pf-section">
                <header><span className="pf-num">1</span><div><h3>Basic information</h3><p>What are you selling?</p></div></header>
                <label className="field" data-field="name"><span>Product name <b>*</b></span>
                  <input ref={nameRef} value={form.name} onChange={(e) => onName(e.target.value)} placeholder="e.g. Kanjivaram Silk Saree - Maroon Gold" maxLength={200} className={errors.name ? 'invalid' : ''} />
                  {errors.name && <em className="field-error">{errors.name}</em>}
                </label>
                <div className="form-grid">
                  <label className="field" data-field="categoryId"><span>Category</span>
                    {newCat === null ? (
                      <div className="input-with-btn">
                        <select value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
                          <option value="">Uncategorised</option>
                          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setNewCat('')}><Icon name="plus" size={15} /> New</button>
                      </div>
                    ) : (
                      <div className="input-with-btn">
                        <input autoFocus value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category name" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); createCategory() } }} />
                        <button type="button" className="btn btn-primary btn-sm" onClick={createCategory}>Add</button>
                        <button type="button" className="icon-btn" onClick={() => setNewCat(null)} aria-label="Cancel"><Icon name="close" size={16} /></button>
                      </div>
                    )}
                  </label>
                  <label className="field" data-field="slug"><span>URL slug</span>
                    <div className="prefix-input"><span>/products/</span>
                      <input value={form.slug} onChange={(e) => { setSlugTouched(true); set('slug', e.target.value.toLowerCase()) }} placeholder="auto-generated" className={errors.slug ? 'invalid' : ''} />
                    </div>
                    {errors.slug && <em className="field-error">{errors.slug}</em>}
                  </label>
                </div>
                <label className="field"><span>Description <small className="muted">{form.description.length}/5000</small></span>
                  <textarea rows={4} maxLength={5000} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Weave, work, occasion, what's included (e.g. unstitched blouse piece)…" />
                </label>
              </section>

              {/* ---------------- Media */}
              <section className="pf-section" data-field="imageUrl">
                <header><span className="pf-num">2</span><div><h3>Photos</h3><p>The first image is the cover shown in the shop. PNG, JPG, WEBP or GIF up to {MAX_MB} MB.</p></div></header>
                <div className={`dropzone ${drag ? 'drag' : ''}`}
                  onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files) }}
                  onClick={() => fileRef.current?.click()} role="button" tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') fileRef.current?.click() }}>
                  <input ref={fileRef} type="file" accept={ALLOWED.join(',')} multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = '' }} />
                  <span className="dz-icon"><Icon name="upload" size={26} /></span>
                  <strong>{uploading ? `Uploading ${uploading} image${uploading > 1 ? 's' : ''}…` : 'Drag & drop photos here'}</strong>
                  <span className="muted">or <u>browse your computer</u></span>
                </div>
                {allImages.length > 0 && (
                  <div className="img-grid">
                    {allImages.map((url, i) => (
                      <div key={url} className={`img-tile ${i === 0 ? 'cover' : ''}`}>
                        <img src={imageSrc(url)} alt="" onError={(e) => { e.currentTarget.src = '/placeholder-product.svg' }} />
                        {i === 0 ? <span className="img-badge">Cover</span> : (
                          <button type="button" className="img-act left" onClick={() => makeCover(url)} title="Make cover"><Icon name="star" size={14} /></button>
                        )}
                        <button type="button" className="img-act" onClick={() => removeImage(url)} title="Remove"><Icon name="close" size={14} /></button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="input-with-btn">
                  <input value={urlInput} onChange={(e) => setUrlInput(e.target.value)} placeholder="…or paste an image URL (https://… or /catalog/…)"
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addUrl() } }} />
                  <button type="button" className="btn btn-outline btn-sm" onClick={addUrl}><Icon name="image" size={15} /> Add</button>
                </div>
              </section>

              {/* ---------------- Pricing */}
              <section className="pf-section">
                <header><span className="pf-num">3</span><div><h3>Pricing &amp; inventory</h3><p>Set an MRP to show a strike-through price and discount badge.</p></div></header>
                <div className="form-grid three">
                  <label className="field" data-field="price"><span>Selling price <b>*</b></span>
                    <div className="prefix-input"><span>₹</span><input type="number" min="0" step="1" value={form.price} onChange={(e) => set('price', e.target.value)} placeholder="0" className={errors.price ? 'invalid' : ''} /></div>
                    {errors.price && <em className="field-error">{errors.price}</em>}
                  </label>
                  <label className="field" data-field="originalPrice"><span>MRP <small className="muted">(optional)</small></span>
                    <div className="prefix-input"><span>₹</span><input type="number" min="0" step="1" value={form.originalPrice} onChange={(e) => set('originalPrice', e.target.value)} placeholder="0" className={errors.originalPrice ? 'invalid' : ''} /></div>
                    {errors.originalPrice ? <em className="field-error">{errors.originalPrice}</em> : discount > 0 && <em className="field-hint good">{discount}% off · saves {money(form.originalPrice - form.price)}</em>}
                  </label>
                  <label className="field" data-field="stockQuantity"><span>Stock <b>*</b></span>
                    <div className="stock-input">
                      <button type="button" onClick={() => set('stockQuantity', Math.max(0, Number(form.stockQuantity || 0) - 1))} aria-label="Decrease"><Icon name="minus" size={15} /></button>
                      <input type="number" min="0" step="1" value={form.stockQuantity} onChange={(e) => set('stockQuantity', e.target.value)} className={errors.stockQuantity ? 'invalid' : ''} />
                      <button type="button" onClick={() => set('stockQuantity', Number(form.stockQuantity || 0) + 1)} aria-label="Increase"><Icon name="plus" size={15} /></button>
                    </div>
                    {errors.stockQuantity ? <em className="field-error">{errors.stockQuantity}</em>
                      : Number(form.stockQuantity) === 0 ? <em className="field-hint warn">Shows as “Sold out”</em>
                      : Number(form.stockQuantity) <= 5 && <em className="field-hint warn">Low stock</em>}
                  </label>
                </div>
                <label className="field" data-field="sku"><span>SKU <small className="muted">(stock-keeping code)</small></span>
                  <div className="input-with-btn">
                    <input value={form.sku} onChange={(e) => set('sku', e.target.value.toUpperCase())} placeholder="e.g. NAV-SAR-001" maxLength={64} className={errors.sku ? 'invalid' : ''} />
                    <button type="button" className="btn btn-outline btn-sm" onClick={genSku}><Icon name="sparkle" size={15} /> Generate</button>
                  </div>
                  {errors.sku && <em className="field-error">{errors.sku}</em>}
                </label>
              </section>

              {/* ---------------- Attributes */}
              <section className="pf-section">
                <header><span className="pf-num">4</span><div><h3>Variants &amp; details</h3><p>Help shoppers find the right fit.</p></div></header>
                <div className="field"><span>Sizes</span>
                  <div className="preset-row">
                    {Object.keys(SIZE_PRESETS).map((p) => <button type="button" key={p} className="preset" onClick={() => applyPreset(p)}>{p}</button>)}
                    {form.sizes.length > 0 && <button type="button" className="preset ghost" onClick={() => set('sizes', [])}>Clear</button>}
                  </div>
                  <div className="chip-input">
                    {form.sizes.map((s) => <span key={s} className="chip on">{s}<button type="button" onClick={() => toggleSize(s)} aria-label={`Remove ${s}`}><Icon name="close" size={12} /></button></span>)}
                    <input value={sizeInput} onChange={(e) => setSizeInput(e.target.value)} placeholder={form.sizes.length ? 'Add size…' : 'Type a size and press Enter'}
                      onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ',') && sizeInput.trim()) { e.preventDefault(); if (!form.sizes.includes(sizeInput.trim())) set('sizes', [...form.sizes, sizeInput.trim()]); setSizeInput('') } }} />
                  </div>
                </div>
                <div className="form-grid">
                  <label className="field"><span>Colour</span>
                    <input value={form.color} onChange={(e) => set('color', e.target.value)} placeholder="e.g. Maroon" />
                    <div className="swatches">
                      {COLOURS.map(([n, hex]) => <button type="button" key={n} title={n} className={`swatch ${form.color === n ? 'on' : ''}`} style={{ background: hex }} onClick={() => set('color', n)} />)}
                    </div>
                  </label>
                  <label className="field"><span>Fabric / material</span>
                    <input value={form.fabric} onChange={(e) => set('fabric', e.target.value)} placeholder="e.g. Pure silk, Cotton, Gold-plated brass" />
                  </label>
                </div>
                <div className="field"><span>Tags <small className="muted">(used in search)</small></span>
                  <div className="chip-input">
                    {form.tags.map((t) => <span key={t} className="chip">#{t}<button type="button" onClick={() => set('tags', form.tags.filter((x) => x !== t))} aria-label={`Remove ${t}`}><Icon name="close" size={12} /></button></span>)}
                    <input value={tagInput} onChange={(e) => setTagInput(e.target.value)} placeholder="festive, silk, wedding…"
                      onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ',') && tagInput.trim()) { e.preventDefault(); addTag(tagInput) } }}
                      onBlur={() => tagInput.trim() && addTag(tagInput)} />
                  </div>
                </div>
              </section>

              {/* ---------------- Visibility */}
              <section className="pf-section">
                <header><span className="pf-num">5</span><div><h3>Visibility</h3><p>Control where this product appears.</p></div></header>
                <label className="toggle-row">
                  <span><strong>Visible in shop</strong><small>Turn off to hide the product (archive) without deleting it.</small></span>
                  <input type="checkbox" className="switch" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
                </label>
                <label className="toggle-row">
                  <span><strong>Bestseller / featured</strong><small>Shows on the home page and in the Bestsellers collection.</small></span>
                  <input type="checkbox" className="switch" checked={form.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} />
                </label>
              </section>
            </div>

            {/* ---------------- Preview */}
            <aside className="pf-side">
              <div className="pf-sticky">
                <span className="eyebrow">Live preview</span>
                <div className="pcard preview">
                  <div className="pcard-media">
                    <img src={imageSrc(form.imageUrl)} alt="" onError={(e) => { e.currentTarget.src = '/placeholder-product.svg' }} />
                    <div className="pcard-badges">
                      {discount > 0 && <span className="badge badge-sale">-{discount}%</span>}
                      {form.isFeatured && <span className="badge badge-gold">Bestseller</span>}
                      {Number(form.stockQuantity) === 0 && <span className="badge badge-dark">Sold out</span>}
                    </div>
                  </div>
                  <div className="pcard-body">
                    <span className="pcard-cat">{category?.name || 'Uncategorised'}</span>
                    <h3 className="pcard-title">{form.name || 'Product name'}</h3>
                    <div className="price-row price-sm">
                      <span className="price">{form.price !== '' ? money(form.price) : '₹ —'}</span>
                      {discount > 0 && <span className="mrp">{money(form.originalPrice)}</span>}
                      {discount > 0 && <span className="off">{discount}% off</span>}
                    </div>
                  </div>
                </div>
                {!form.isActive && <div className="notice notice-warn small"><Icon name="eyeOff" size={16} /> Hidden from the shop</div>}
                <div className="checklist">
                  <div className="checklist-head"><strong>Listing quality</strong><span>{done}/{checklist.length}</span></div>
                  <div className="meter"><i style={{ width: `${(done / checklist.length) * 100}%` }} /></div>
                  {checklist.map(([label, ok]) => (
                    <div key={label} className={`check-item ${ok ? 'ok' : ''}`}><Icon name={ok ? 'check' : 'info'} size={15} /> {label}</div>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>

        <div className="drawer-foot">
          <span className="muted small hide-sm">{dirty ? 'Unsaved changes' : isEdit ? 'No changes yet' : 'Fields marked * are required'}</span>
          <div className="drawer-actions">
            <button type="button" className="btn btn-ghost" onClick={requestClose}>Cancel</button>
            {!isEdit && <button type="button" className="btn btn-outline" disabled={saving || uploading > 0} onClick={() => save(true)}>Save &amp; add another</button>}
            <button type="button" className="btn btn-primary" disabled={saving || uploading > 0} onClick={() => save(false)}>
              <Icon name="check" size={17} /> {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Publish product'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
