import { useEffect } from 'react'
import { X } from 'lucide-react'

const SIZES = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' }

export default function Modal({ open, title, onClose, children, size = 'md' }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 md:py-10 bg-black/70 backdrop-blur-sm no-print" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal-in panel w-full ${SIZES[size]} p-6 shadow-[0_0_60px_-15px_rgba(139,92,246,.7)]`}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="display text-lg font-bold tracking-wide">{title}</h2>
          <button onClick={onClose} className="text-mute hover:text-ink" aria-label="Tutup"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}
