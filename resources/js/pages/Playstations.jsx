import { useState } from 'react'
import { Gamepad2, ImagePlus, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import api, { errMsg, toFormData } from '../services/api'
import useFetch from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Modal from '../components/Modal'
import { Badge, Confirm, Empty, ErrorBox, Field, PageHeader, Spinner, SubmitButton } from '../components/ui'
import { STATUS, rupiah } from '../utils/format'

const EMPTY = { name: '', type: 'PS5', price_per_hour: '', status: 'available', description: '', image: null }
const GLOW = { available: 'shadow-[0_0_24px_-10px_#34f5a1]', rented: 'shadow-[0_0_24px_-8px_#8b5cf6]', maintenance: 'shadow-[0_0_24px_-10px_#ff8a3d]' }

export default function Playstations() {
  const { isAdmin } = useAuth()
  const toast = useToast()
  const [filters, setFilters] = useState({ search: '', type: '', status: '' })
  const { data, loading, error, reload } = useFetch('/playstations', filters)
  const [form, setForm] = useState(null)
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [del, setDel] = useState(null)

  const openForm = (ps) => {
    setForm(ps ? { ...ps, image: null } : EMPTY)
    setPreview(ps?.image_url || null)
  }

  const save = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      const payload = { name: form.name, type: form.type, price_per_hour: form.price_per_hour, description: form.description || '', image: form.image }
      if (form.status !== 'rented') payload.status = form.status
      if (form.id) await api.post(`/playstations/${form.id}`, toFormData(payload, 'PUT'))
      else await api.post('/playstations', toFormData(payload))
      toast.success(form.id ? 'Unit diperbarui.' : 'Unit ditambahkan.')
      setForm(null); reload()
    } catch (err) { toast.error(errMsg(err)) } finally { setBusy(false) }
  }

  const remove = async () => {
    setBusy(true)
    try { await api.delete(`/playstations/${del.id}`); toast.success('Unit dihapus.'); setDel(null); reload() }
    catch (err) { toast.error(errMsg(err)); setDel(null) } finally { setBusy(false) }
  }

  const setF = (k) => (e) => setFilters({ ...filters, [k]: e.target.value })

  return (
    <>
      <PageHeader title="Unit PlayStation" subtitle={isAdmin ? 'Kelola armada konsol Anda.' : 'Pantau ketersediaan unit.'}>
        {isAdmin && <button className="btn btn-primary" onClick={() => openForm(null)}><Plus size={16} /> Tambah Unit</button>}
      </PageHeader>

      <div className="flex flex-wrap gap-3 mb-5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input className="input !pl-9" placeholder="Cari nama atau kode unit…" value={filters.search} onChange={setF('search')} />
        </div>
        <select className="input !w-auto" value={filters.type} onChange={setF('type')}>
          <option value="">Semua tipe</option><option>PS3</option><option>PS4</option><option>PS5</option>
        </select>
        <select className="input !w-auto" value={filters.status} onChange={setF('status')}>
          <option value="">Semua status</option>
          <option value="available">Available</option><option value="rented">Rented</option><option value="maintenance">Maintenance</option>
        </select>
      </div>

      {loading && !data ? <Spinner /> : error && !data ? <ErrorBox message={error} onRetry={reload} /> : data.length === 0 ? <div className="panel"><Empty text="Tidak ada unit yang cocok." /></div> : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {data.map((ps) => (
            <div key={ps.id} className={`panel panel-hover overflow-hidden ${GLOW[ps.status]}`}>
              <div className="h-40 bg-gradient-to-br from-neon/30 via-bg2 to-cyan/20 flex items-center justify-center relative">
                {ps.image_url ? <img src={ps.image_url} alt={ps.name} className="w-full h-full object-cover" /> : <Gamepad2 size={54} className="text-white/30" />}
                <span className="absolute top-3 right-3 display text-xs font-bold bg-bg/80 px-2 py-0.5 rounded text-cyan">{ps.type}</span>
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="display text-xs text-mute tracking-wider">{ps.ps_code}</div>
                    <div className="display font-bold text-lg leading-tight">{ps.name}</div>
                  </div>
                  <Badge map={STATUS.psStatus} value={ps.status} />
                </div>
                <div className="display text-xl font-bold text-cyan mt-3">{rupiah(ps.price_per_hour)}<span className="text-xs text-mute font-medium"> / jam</span></div>
                {ps.description && <p className="text-xs text-mute mt-2 line-clamp-2">{ps.description}</p>}
                {isAdmin && (
                  <div className="flex gap-2 mt-4">
                    <button className="btn btn-ghost btn-sm flex-1" onClick={() => openForm(ps)}><Pencil size={13} /> Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => setDel(ps)}><Trash2 size={13} /></button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? `Edit ${form.ps_code}` : 'Tambah Unit'}>
        {form && (
          <form onSubmit={save} className="space-y-4">
            <Field label="NAMA UNIT"><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="TIPE">
                <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option>PS3</option><option>PS4</option><option>PS5</option></select>
              </Field>
              <Field label="HARGA PER JAM (Rp)"><input className="input" type="number" min="0" required value={form.price_per_hour} onChange={(e) => setForm({ ...form, price_per_hour: e.target.value })} /></Field>
            </div>
            <Field label="STATUS" hint={form.status === 'rented' ? 'Unit sedang disewa; status berubah otomatis saat pengembalian.' : undefined}>
              {form.status === 'rented' ? <input className="input" disabled value="RENTED" /> : (
                <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="available">Available</option><option value="maintenance">Maintenance</option>
                </select>
              )}
            </Field>
            <Field label="DESKRIPSI"><textarea className="input" rows={2} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <Field label="FOTO UNIT">
              <label className="flex items-center gap-3 cursor-pointer input">
                <ImagePlus size={18} className="text-cyan" />
                <span className="text-mute text-sm">{form.image?.name || 'Pilih gambar (maks 4 MB)'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                  const f = e.target.files[0]; if (!f) return
                  setForm({ ...form, image: f }); setPreview(URL.createObjectURL(f))
                }} />
              </label>
              {preview && <img src={preview} alt="preview" className="mt-3 h-28 rounded object-cover" />}
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>Batal</button>
              <SubmitButton busy={busy}>Simpan</SubmitButton>
            </div>
          </form>
        )}
      </Modal>

      <Confirm open={!!del} danger busy={busy} title="Hapus unit?" confirmText="Hapus"
        message={`Unit "${del?.name}" (${del?.ps_code}) akan dihapus permanen.`} onConfirm={remove} onClose={() => setDel(null)} />
    </>
  )
}
