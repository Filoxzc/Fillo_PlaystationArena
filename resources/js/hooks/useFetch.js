import { useCallback, useEffect, useRef, useState } from 'react'
import api, { errMsg } from '../services/api'

/** Ambil data dari API. params diubah-ubah => otomatis fetch ulang. */
export default function useFetch(url, params) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const key = JSON.stringify(params || {})
  const seq = useRef(0)

  const load = useCallback(async () => {
    const id = ++seq.current
    setLoading(true)
    try {
      const res = await api.get(url, { params: JSON.parse(key) })
      if (id === seq.current) { setData(res.data); setError('') }
    } catch (e) {
      if (id === seq.current) setError(errMsg(e))
    } finally {
      if (id === seq.current) setLoading(false)
    }
  }, [url, key])

  useEffect(() => { load() }, [load])
  return { data, loading, error, reload: load, setData }
}

export function useNow(interval = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), interval)
    return () => clearInterval(t)
  }, [interval])
  return now
}
