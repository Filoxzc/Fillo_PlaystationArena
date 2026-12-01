export const rupiah = (n) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(n) || 0)

export const dateTime = (v) =>
  v ? new Date(v).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'

export const dateOnly = (v) =>
  v ? new Date(v).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'

/** Nilai untuk <input type="datetime-local"> dari Date lokal. */
export const toLocalInput = (d = new Date()) => {
  const p = (x) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

export const todayStr = () => toLocalInput().slice(0, 10)

export const STATUS = {
  psStatus: { available: ['AVAILABLE', 'badge-ok'], rented: ['RENTED', 'badge-neon'], maintenance: ['MAINTENANCE', 'badge-warn'] },
  rental: { ongoing: ['BERJALAN', 'badge-cyan'], completed: ['SELESAI', 'badge-ok'], late: ['TERLAMBAT', 'badge-bad'], cancelled: ['BATAL', 'badge-mute'] },
  pay: { unpaid: ['BELUM BAYAR', 'badge-bad'], partial: ['SEBAGIAN', 'badge-warn'], paid: ['LUNAS', 'badge-ok'] },
  maint: { scheduled: ['TERJADWAL', 'badge-mute'], in_progress: ['DIKERJAKAN', 'badge-warn'], completed: ['SELESAI', 'badge-ok'] },
  method: { cash: 'Cash', transfer: 'Transfer', qris: 'QRIS' },
}

export function remainingText(plannedEnd, now = Date.now()) {
  const diff = new Date(plannedEnd).getTime() - now
  const abs = Math.abs(diff)
  const h = Math.floor(abs / 3600000)
  const m = Math.floor((abs % 3600000) / 60000)
  const s = Math.floor((abs % 60000) / 1000)
  const t = `${h}j ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}d`
  return { late: diff < 0, text: diff < 0 ? `Lewat ${t}` : t }
}
