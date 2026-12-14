import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Package, LayoutDashboard, Boxes, Tags, Plus, Search, X, Pencil, Trash2, Download } from 'lucide-react';
import './styles.css';
import './home.css';

type Item = { _id: string; name: string; quantity: number; category: string };
type Category = { _id: string; name: string };
type Draft = Omit<Item, '_id'>;
type Modal = 'item' | 'category' | 'deleteItem' | 'deleteCategory' | null;
const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) { const data = await res.json().catch(() => ({ message: 'Unable to reach the server.' })); throw new Error(data.message); }
  return res.status === 204 ? undefined as T : res.json();
}
function App() {
  const [items, setItems] = useState<Item[]>([]), [categories, setCategories] = useState<Category[]>([]);
  const [page, setPage] = useState('Overview'), [search, setSearch] = useState(''), [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true), [saving, setSaving] = useState(false);
  const [error, setError] = useState(''), [formError, setFormError] = useState(''), [notice, setNotice] = useState('');
  const [modal, setModal] = useState<Modal>(null), [selected, setSelected] = useState<Item | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null), [categoryName, setCategoryName] = useState('');
  const [draft, setDraft] = useState<Draft>({ name: '', quantity: 1, category: '' });
  async function refresh() {
    setLoading(true);
    try {
      const [i, c] = await Promise.all([api<Item[]>('/items'), api<Category[]>('/categories')]);
      setItems(i); setCategories(c); setFilter(value => c.some(row => row.name === value) ? value : ''); setError('');
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }
  useEffect(() => { void refresh(); }, []);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape' && !saving) setModal(null); };
    window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler);
  }, [saving]);
  function openItem(item: Item | null) {
    setSelected(item); setDraft(item ? { name: item.name, quantity: item.quantity, category: item.category } : { name: '', quantity: 1, category: categories[0]?.name || '' });
    setFormError(''); setModal('item');
  }
  function openCategory() { setCategoryName(''); setFormError(''); setModal('category'); }
  async function save(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setFormError('');
    try {
      if (modal === 'item') await api(selected ? `/items/${selected._id}` : '/items', selected ? 'PUT' : 'POST', draft);
      if (modal === 'category') await api('/categories', 'POST', { name: categoryName });
      if (modal === 'deleteItem') await api(`/items/${selected!._id}`, 'DELETE');
      if (modal === 'deleteCategory') await api(`/categories/${selectedCategory!._id}`, 'DELETE');
      setModal(null); setNotice('Your home inventory has been updated.'); await refresh();
    } catch (e) { setFormError((e as Error).message); } finally { setSaving(false); }
  }
  const filtered = items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()) && (!filter || i.category === filter));
  const visibleCategories = categories.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));
  const isCategories = page === 'Categories', deleting = modal === 'deleteItem' || modal === 'deleteCategory';
  function exportCSV() {
    const rows = [['Item', 'Quantity', 'Category'], ...filtered.map(i => [i.name, i.quantity, i.category])];
    const csv = rows.map(row => row.map(v => '"' + String(v).replace(/^[=+@-]/, "'").replaceAll('"', '""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a'); a.href = url; a.download = 'home-items.csv'; a.click(); URL.revokeObjectURL(url);
  }
  return <div className="app"><aside>
    <a className="brand home-brand" href="/"><span><Package size={23} /></span>home inventory<span className="brand-dot">.</span></a>
    <div className="workspace">MY HOME</div><nav>{[{ name: 'Overview', icon: LayoutDashboard }, { name: 'Items', icon: Boxes }, { name: 'Categories', icon: Tags }].map(({ name, icon: Icon }) => <button key={name} className={page === name ? 'active' : ''} onClick={() => { setPage(name); setSearch(''); }}><Icon size={19} />{name}</button>)}</nav>
    <div className="aside-bottom">A place for everything.<p>Your household, organized.</p></div>
  </aside><main><header><span>My home <b>/</b> <strong>{page}</strong></span><span className="header-label">Home inventory</span></header>
    <div className="content"><div className="heading"><div><div className="eyebrow">A LITTLE MORE ORGANIZED</div><h1>{page === 'Overview' ? 'Your home at a glance' : page}</h1><p>{isCategories ? 'Organize your items in categories that suit your home.' : 'Keep track of what you have at home.'}</p></div><button className="primary" disabled={loading} onClick={() => isCategories ? openCategory() : openItem(null)}><Plus size={18} />{isCategories ? 'Add category' : 'Add item'}</button></div>
    {error && <div className="alert" role="alert">{error}<button onClick={() => void refresh()}>Retry</button></div>}
    {notice && <div className="notice" role="status">{notice}<button aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={16} /></button></div>}
    {page === 'Overview' && <div className="stats home-stats">{[{ label: 'Different items', value: items.length, detail: 'Things you keep at home', icon: Package, color: 'blue' }, { label: 'Total quantity', value: items.reduce((sum, i) => sum + i.quantity, 0), detail: 'All your items added together', icon: Boxes, color: 'teal' }, { label: 'Categories', value: categories.length, detail: 'Organize items your way', icon: Tags, color: 'purple' }].map(s => <div className="stat" key={s.label}><div className="stat-top">{s.label}<span className={`stat-icon ${s.color}`}><s.icon size={19} /></span></div><strong>{s.value.toLocaleString()}</strong><p>{s.detail}</p></div>)}</div>}
    <section className="panel"><div className="panel-title"><div><h2>{isCategories ? 'Your categories' : 'Your items'} <span>{isCategories ? categories.length : items.length}</span></h2><p>{isCategories ? 'Move or remove items before deleting their category.' : 'Just the item, quantity, and category.'}</p></div>{!isCategories && <button className="secondary" onClick={exportCSV}><Download size={16} />Export CSV</button>}</div>
      <div className="filters"><label className="search"><Search size={18} /><input aria-label="Search" placeholder={isCategories ? 'Search categories...' : 'Search items...'} value={search} onChange={e => setSearch(e.target.value)} /></label>{!isCategories && <select aria-label="Filter by category" value={filter} onChange={e => setFilter(e.target.value)}><option value="">All categories</option>{categories.map(c => <option key={c._id}>{c.name}</option>)}</select>}</div>
      {loading ? <div className="empty">Loading your home inventory...</div> : isCategories ? <>
        <div className="table-wrap"><table><thead><tr><th>CATEGORY</th><th>ITEMS</th><th>ACTIONS</th></tr></thead><tbody>{visibleCategories.map(c => {
          const count = items.filter(i => i.category === c.name).length;
          return <tr key={c._id}><td><div className="product-cell"><span className="product-icon"><Tags size={21} /></span><strong>{c.name}</strong></div></td><td>{count}</td><td><div className="actions"><button aria-label={`View items in ${c.name}`} onClick={() => { setFilter(c.name); setPage('Items'); setSearch(''); }}><Boxes size={16} /></button><button aria-label={`Delete ${c.name}`} disabled={count > 0} title={count ? 'Move or remove items first' : 'Delete category'} onClick={() => { setSelectedCategory(c); setFormError(''); setModal('deleteCategory'); }}><Trash2 size={16} /></button></div></td></tr>;
        })}</tbody></table></div>
        {!visibleCategories.length && <div className="empty"><Tags size={36} /><h3>{categories.length ? 'No matching categories' : 'Start with a category'}</h3><p>Try Kitchen, Bedroom, Tools, or anything that suits your home.</p>{!categories.length && <button className="primary" onClick={openCategory}><Plus size={17} />Add category</button>}</div>}
      </> : <>
        <div className="table-wrap"><table><thead><tr><th>ITEM</th><th>QUANTITY</th><th>CATEGORY</th><th>ACTIONS</th></tr></thead><tbody>{filtered.map(i => <tr key={i._id}><td><div className="product-cell"><span className="product-icon"><Package size={21} /></span><strong>{i.name}</strong></div></td><td>{i.quantity.toLocaleString()}</td><td><span className="category">{i.category}</span></td><td><div className="actions"><button aria-label={`Edit ${i.name}`} onClick={() => openItem(i)}><Pencil size={16} /></button><button aria-label={`Delete ${i.name}`} onClick={() => { setSelected(i); setFormError(''); setModal('deleteItem'); }}><Trash2 size={16} /></button></div></td></tr>)}</tbody></table></div>
        {!filtered.length && <div className="empty"><Package size={36} /><h3>{items.length ? 'No matching items' : 'What do you have at home?'}</h3><p>{items.length ? 'Try a different search or category.' : 'Add your household items and keep everything in one place.'}</p>{!items.length && <button className="primary" onClick={() => openItem(null)}><Plus size={17} />Add your first item</button>}</div>}
        <div className="table-footer">Showing {filtered.length} of {items.length} items</div>
      </>}
    </section><footer>HOME INVENTORY <span>A place for everything.</span></footer></div>
  </main>
  {modal && <div className="overlay" onClick={e => { if (e.target === e.currentTarget && !saving) setModal(null); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
    <div className="modal-heading"><div><h2 id="dialog-title">{modal === 'item' ? selected ? 'Edit item' : 'Add item' : modal === 'category' ? 'Add category' : modal === 'deleteItem' ? 'Delete item?' : 'Delete category?'}</h2><p>{deleting ? 'This action cannot be undone.' : 'Keep your home organized.'}</p></div><button aria-label="Close dialog" disabled={saving} onClick={() => setModal(null)}><X /></button></div>
    <form onSubmit={save}>{formError && <div className="alert" role="alert">{formError}</div>}<fieldset disabled={saving} className="home-fields">
      {modal === 'item' ? <div className="form-grid"><label className="full">Item name<input autoFocus required maxLength={120} value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Dinner plates" /></label><label>Quantity<input required type="number" min="0" max="100000000" step="1" value={draft.quantity} onChange={e => setDraft({ ...draft, quantity: Number(e.target.value) })} /></label><label>Category<select required value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value })}><option value="" disabled>Select category</option>{categories.map(c => <option key={c._id}>{c.name}</option>)}</select></label>{!categories.length && <div className="full category-help">Create a category before adding your first item.<button type="button" className="secondary" onClick={openCategory}><Plus size={15} />Create category</button></div>}</div>
      : modal === 'category' ? <div className="form-grid"><label className="full">Category name<input autoFocus required maxLength={60} value={categoryName} onChange={e => setCategoryName(e.target.value)} placeholder="e.g. Kitchen" /></label></div>
      : <p className="delete-copy">Permanently delete <strong>{modal === 'deleteItem' ? selected?.name : selectedCategory?.name}</strong>?{modal === 'deleteCategory' && ' Categories containing items cannot be deleted.'}</p>}
    </fieldset><div className="modal-footer"><button className="secondary" type="button" disabled={saving} onClick={() => setModal(null)}>Cancel</button><button className={deleting ? 'danger' : 'primary'} disabled={saving || (modal === 'item' && !categories.length)}>{saving ? 'Saving...' : deleting ? 'Delete' : modal === 'category' ? 'Save category' : 'Save item'}</button></div></form>
  </section></div>}
  </div>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
