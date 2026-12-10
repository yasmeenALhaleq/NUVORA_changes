import { useMemo, useState } from 'react'
import { useApp } from '../lib/app-context'
import { useI18n } from '../lib/i18n'
import { money } from '../lib/format'
import { neon } from '../lib/neon'
import type { Product } from '../lib/types'
import { Button, Card, Chip, Empty, Field, IconButton, Input, Modal, PageHead, Select } from '../components/ui'
import { Icon } from '../components/Icon'

const blank = { name: '', sku: '', category: '', price: '', cost: '', stock: '', low_stock_threshold: '5', is_draft: false }

export default function Products() {
  const { data, reload, cur, requireAuth } = useApp()
  const { t } = useI18n()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('all')
  const [edit, setEdit] = useState<Product | 'new' | null>(null)
  const cats = useMemo(() => [...new Set(data.products.map((p) => p.category).filter(Boolean))] as string[], [data.products])
  const rows = data.products.filter((p) => (cat === 'all' || p.category === cat) && (p.name + (p.sku ?? '')).toLowerCase().includes(q.toLowerCase()))
  const status = (p: Product) => p.is_draft ? <Chip>{t('Draft')}</Chip> : p.stock === 0 ? <Chip tone="bad">{t('Out of stock')}</Chip> : p.stock <= p.low_stock_threshold ? <Chip tone="warn">{t('Low stock')}</Chip> : <Chip tone="ok">{t('In stock')}</Chip>
  async function remove(p: Product) {
    if (requireAuth()) return
    if (!confirm(t('Delete "{name}"? This can\'t be undone.', { name: p.name }))) return
    const { error } = await neon.from('products').delete().eq('id', p.id)
    if (error) alert(error.message); else await reload()
  }
  return (
    <>
      <PageHead title={t('Products')} sub={t('{n} products', { n: data.products.length })} right={<Button variant="primary" icon="plus" onClick={() => { if (!requireAuth()) setEdit('new') }}>{t('Add product')}</Button>} />
      <Card className="!p-0 overflow-hidden">
        <div className="flex flex-wrap gap-3 border-b border-line p-4">
          <div className="relative min-w-[180px] flex-1"><Icon name="search" size={16} className="pointer-events-none absolute start-3 top-3 text-mute" /><Input className="!ps-9" placeholder={t('Search by name or SKU')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('Search products')} /></div>
          <Select className="!w-auto" value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t('Filter by category')}><option value="all">{t('All categories')}</option>{cats.map((c) => <option key={c}>{c}</option>)}</Select>
        </div>
        {rows.length === 0 ? <Empty title={data.products.length ? t('No matching products') : t('No products yet')} hint={data.products.length ? t('Try a different search or category.') : t('Add your first product to start tracking stock and margins.')} /> : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead><tr className="border-b border-line text-start text-xs text-mute"><th className="px-4 py-3 text-start font-medium">{t('Product')}</th><th className="px-4 py-3 text-start font-medium">{t('Category')}</th><th className="px-4 py-3 text-end font-medium">{t('Price')}</th><th className="px-4 py-3 text-end font-medium">{t('Margin')}</th><th className="px-4 py-3 text-end font-medium">{t('Stock')}</th><th className="px-4 py-3 text-start font-medium">{t('Status')}</th><th className="w-20 px-4 py-3"><span className="sr-only">{t('Actions')}</span></th></tr></thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} className="border-b border-line last:border-0 hover:bg-elev/50">
                    <td className="px-4 py-3"><div className="font-medium">{p.name}</div><div className="text-xs text-mute">{p.sku}</div></td>
                    <td className="px-4 py-3 text-tx2">{p.category ?? '-'}</td>
                    <td className="tnum px-4 py-3 text-end">{money(p.price, cur)}</td>
                    <td className="tnum px-4 py-3 text-end text-tx2">{p.price ? `${(((p.price - p.cost) / p.price) * 100).toFixed(0)}%` : '-'}</td>
                    <td className="tnum px-4 py-3 text-end">{p.stock}</td>
                    <td className="px-4 py-3">{status(p)}</td>
                    <td className="px-4 py-3"><div className="flex justify-end"><IconButton icon="edit" label={t('Edit {name}', { name: p.name })} onClick={() => { if (!requireAuth()) setEdit(p) }} /><IconButton icon="trash" label={t('Delete {name}', { name: p.name })} onClick={() => remove(p)} /></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {edit && <ProductModal product={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </>
  )
}

function ProductModal({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { data, reload, cur } = useApp()
  const { t, tv } = useI18n()
  const [f, setF] = useState(product ? { name: product.name, sku: product.sku ?? '', category: product.category ?? '', price: String(product.price), cost: String(product.cost), stock: String(product.stock), low_stock_threshold: String(product.low_stock_threshold), is_draft: product.is_draft } : blank)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: string, v: string | boolean) => setF((s) => ({ ...s, [k]: v }))
  async function save() {
    if (!f.name.trim()) return setErr(t('Give the product a name.'))
    setBusy(true)
    const row = { name: f.name.trim(), sku: f.sku.trim() || null, category: f.category.trim() || null, price: Number(f.price) || 0, cost: Number(f.cost) || 0, stock: Math.round(Number(f.stock) || 0), low_stock_threshold: Math.round(Number(f.low_stock_threshold) || 0), is_draft: f.is_draft }
    const { error } = product ? await neon.from('products').update(row).eq('id', product.id) : await neon.from('products').insert({ ...row, store_id: data.store.id })
    setBusy(false)
    if (error) return setErr(error.message)
    await reload(); onClose()
  }
  return (
    <Modal title={product ? t('Edit product') : t('Add product')} onClose={onClose}>
      <div className="space-y-4">
        <Field label={t('Name')}><Input value={f.name} onChange={(e) => set('name', e.target.value)} autoFocus /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('SKU')}><Input value={f.sku} onChange={(e) => set('sku', e.target.value)} /></Field>
          <Field label={t('Category')}><Input value={f.category} onChange={(e) => set('category', e.target.value)} list="cats" /></Field>
          <Field label={t('Price ({cur})', { cur: tv(cur) })}><Input type="number" min="0" step="0.01" value={f.price} onChange={(e) => set('price', e.target.value)} /></Field>
          <Field label={t('Cost ({cur})', { cur: tv(cur) })}><Input type="number" min="0" step="0.01" value={f.cost} onChange={(e) => set('cost', e.target.value)} /></Field>
          <Field label={t('Stock')}><Input type="number" min="0" value={f.stock} onChange={(e) => set('stock', e.target.value)} /></Field>
          <Field label={t('Low stock at')}><Input type="number" min="0" value={f.low_stock_threshold} onChange={(e) => set('low_stock_threshold', e.target.value)} /></Field>
        </div>
        <datalist id="cats">{[...new Set(data.products.map((p) => p.category).filter(Boolean))].map((c) => <option key={c} value={c as string} />)}</datalist>
        <label className="flex items-center gap-2 text-sm text-tx2"><input type="checkbox" checked={f.is_draft} onChange={(e) => set('is_draft', e.target.checked)} className="h-4 w-4 accent-violet" />{t('Keep as draft (not for sale yet)')}</label>
        {err && <p role="alert" className="text-sm text-bad">{err}</p>}
        <Button variant="primary" className="w-full" disabled={busy} onClick={save}>{busy ? t('Saving…') : t('Save product')}</Button>
      </div>
    </Modal>
  )
}
