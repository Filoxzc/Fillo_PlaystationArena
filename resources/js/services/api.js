import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { Accept: 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('fillo_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const isLogin = error.config?.url?.includes('/login')
    if (error.response?.status === 401 && !isLogin) {
      localStorage.removeItem('fillo_token')
      localStorage.removeItem('fillo_user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

/** Ambil pesan error paling informatif dari response Laravel. */
export function errMsg(e) {
  const d = e?.response?.data
  if (d?.errors) return Object.values(d.errors).flat()[0]
  if (d?.message) return d.message
  if (e?.code === 'ERR_NETWORK') return 'Tidak dapat terhubung ke server. Pastikan Laravel (php artisan serve) berjalan.'
  return e?.message || 'Terjadi kesalahan.'
}

/** Ubah object menjadi FormData (untuk upload file). Method PUT dikirim lewat _method. */
export function toFormData(obj, method) {
  const fd = new FormData()
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== '') fd.append(k, v)
  })
  if (method) fd.append('_method', method)
  return fd
}

export default api
