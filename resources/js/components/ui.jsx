import { Loader2 } from 'lucide-react'
import Modal from './Modal'

export function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="display text-[.72rem] tracking-wider text-mute font-semibold mb-1.5 block">{label}</span>
      {children}
      {hint && <span className="text-xs text-mute mt-1 block">{hint}</span>}
    </label>
  )
}

export function Badge({ map, value }) {
  const [text, cls] = map[value] || [value, 'badge-mute']
  return <span className={`badge ${cls}`}>{text}</span>
}

export function Spinner({ label = 'Memuat data…' }) {
  return (
    <div className="flex items-center justify-center gap-3 text-mute py-16">
      <Loader2 className="animate-spin text-cyan" size={20} /> {label}
    </div>
  )
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="panel p-6 text-center">
      <p className="text-bad mb-3">{message}</p>
      {onRetry && <button className="btn btn-ghost btn-sm" onClick={onRetry}>Coba lagi</button>}
    </div>
  )
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div>
        <h1 className="display text-2xl md:text-3xl font-bold tracking-wide">{title}</h1>
        {subtitle && <p className="text-mute text-sm mt-1">{subtitle}</p>}
      </div>
      <div className="flex flex-wrap gap-2 no-print">{children}</div>
    </div>
  )
}

export function Empty({ text = 'Belum ada data.' }) {
  return <div className="text-center text-mute py-10 text-sm">{text}</div>
}

export function Confirm({ open, title, message, confirmText = 'Ya, lanjutkan', danger, busy, onConfirm, onClose }) {
  return (
    <Modal open={open} title={title} onClose={onClose} size="sm">
      <p className="text-mute text-sm mb-5">{message}</p>
      <div className="flex justify-end gap-2">
        <button className="btn btn-ghost" onClick={onClose}>Batal</button>
        <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} disabled={busy} onClick={onConfirm}>
          {busy && <Loader2 className="animate-spin" size={14} />} {confirmText}
        </button>
      </div>
    </Modal>
  )
}

export function SubmitButton({ busy, children }) {
  return (
    <button type="submit" className="btn btn-primary" disabled={busy}>
      {busy && <Loader2 className="animate-spin" size={14} />} {children}
    </button>
  )
}
