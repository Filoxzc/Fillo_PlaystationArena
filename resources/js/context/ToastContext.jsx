import { createContext, useCallback, useContext, useState } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'

const ToastContext = createContext(null)
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])

  const push = useCallback((message, type = 'ok') => {
    const id = Date.now() + Math.random()
    setItems((x) => [...x, { id, message, type }])
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 4000)
  }, [])

  const toast = { success: (m) => push(m, 'ok'), error: (m) => push(m, 'bad') }

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 no-print">
        {items.map((t) => (
          <div key={t.id} className={`modal-in panel flex items-center gap-3 px-4 py-3 text-sm max-w-sm ${t.type === 'ok' ? 'text-ok' : 'text-bad'}`}>
            {t.type === 'ok' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            <span className="text-ink">{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
