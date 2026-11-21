import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage, imageSrc } from '../../lib/api'
import { slugify } from '../../lib/format'
import Icon from '../../components/Icon'
import { Spinner } from '../../components/ui'
import { useToast } from '../../context/ToastContext'

const EMPTY = { id: null, name: '', slug: '', description: '', imageUrl: '', displayOrder: 0 }

export default function AdminCategories() {
  const toast = useToast()
  const [cats, setCats] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)

  const load = () => api.get('/categories').then((r) => setCats(r.data)).catch((e) => toast.error(errorMessage(e)))
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value, ...(k === 'name' && !f.id ? { slug: slugify(e.target.value) } : {}) }))

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const body = { ...form, displayOrder: Number(form.displayOrder) || 0 }
      if (form.id) await api.put(`/categories/${form.id}`, body)
      else await api.post('/categories', body)
      toast.success(form.id ? 'Category updated' : 'Category created')
      setForm(EMPTY)
      load()
    } catch (err) { toast.error(errorMessage(err)) } finally { setSaving(false) }
  }

  const remove = async (c) => {
    if (!window.confirm(`Delete category “${c.name}”? Its ${c.productCount || 0} product(s) will stay in the store as uncategorised.`)) return
    try { await api.delete(`/categories/${c.id}`); toast.success('Category deleted'); if (form.id === c.id) setForm(EMPTY); load() } catch (err) { toast.error(errorMessage(err)) }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-head"><div><h2>Categories</h2><p className="muted">Organise how products are grouped in the shop menu.</p></div></div>
      <div className="cat-admin">
        <div className="card admin-card">
          {!cats ? <Spinner /> : (
            <div className="table-wrap">
              <table className="admin-table">
                <thead><tr><th>#</th><th>Category</th><th>Products</th><th aria-label="Actions" /></tr></thead>
                <tbody>
                  {cats.map((c) => (
                    <tr key={c.id} className={form.id === c.id ? 'is-selected' : ''}>
                      <td className="muted">{c.displayOrder}</td>
                      <td><div className="prod-cell"><img src={imageSrc(c.imageUrl)} alt="" /><div><strong>{c.name}</strong><small>/{c.slug}</small></div></div></td>
                      <td><Link to={`/admin/products?categoryId=${c.id}`} className="link-strong">{c.productCount || 0}</Link></td>
                      <td><div className="row-actions">
                        <button className="icon-btn sm" title="Edit" onClick={() => setForm({ ...EMPTY, ...c, description: c.description || '', imageUrl: c.imageUrl || '' })}><Icon name="edit" size={17} /></button>
                        <button className="icon-btn sm danger" title="Delete" onClick={() => remove(c)}><Icon name="trash" size={17} /></button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <form className="card admin-card cat-form" onSubmit={save}>
          <h3>{form.id ? 'Edit category' : 'New category'}</h3>
          <label className="field"><span>Name *</span><input required value={form.name} onChange={set('name')} placeholder="e.g. Kids wear" /></label>
          <label className="field"><span>Slug</span><input value={form.slug} onChange={set('slug')} placeholder="auto" /></label>
          <label className="field"><span>Description</span><textarea rows={3} value={form.description} onChange={set('description')} /></label>
          <label className="field"><span>Cover image URL</span><input value={form.imageUrl} onChange={set('imageUrl')} placeholder="/catalog/… or https://…" /></label>
          {form.imageUrl && <img className="cat-preview" src={imageSrc(form.imageUrl)} alt="" />}
          <label className="field"><span>Menu order</span><input type="number" value={form.displayOrder} onChange={set('displayOrder')} /></label>
          <div className="row-gap">
            <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : form.id ? 'Save changes' : 'Create category'}</button>
            {form.id && <button type="button" className="btn btn-ghost" onClick={() => setForm(EMPTY)}>Cancel</button>}
          </div>
        </form>
      </div>
    </div>
  )
}
