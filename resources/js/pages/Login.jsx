import { useState } from 'react'
import { Loader2, Gamepad2, Zap } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { errMsg } from '../services/api'

export default function Login() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try { await login(email, password) } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="arena-bg" />
      <section className="hidden lg:flex flex-col justify-between p-14">
        <div className="flex items-center gap-2 text-cyan display text-sm tracking-[.3em]"><Zap size={16} /> GAMING ARENA</div>
        <div>
          <h1 className="display font-bold leading-[.9] text-[7rem] tracking-[.04em] glow-text">FILLO</h1>
          <div className="display text-3xl tracking-[.6em] text-ink -mt-1">PLAYSTATION</div>
          <p className="display text-mute tracking-[.25em] mt-8 text-sm">LEVEL UP YOUR GAMING EXPERIENCE</p>
        </div>
        <div className="flex gap-10 text-mute text-sm">
          <div><div className="display text-2xl text-ink">PS3</div>Classic</div>
          <div><div className="display text-2xl text-ink">PS4</div>Lounge</div>
          <div><div className="display text-2xl text-ink">PS5</div>Arena</div>
        </div>
      </section>

      <section className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="panel w-full max-w-md p-8 space-y-5 shadow-[0_0_80px_-20px_rgba(139,92,246,.8)]">
          <div className="flex items-center gap-3">
            <Gamepad2 className="text-cyan" />
            <div>
              <h2 className="display text-xl font-bold tracking-wide">Masuk ke Control Center</h2>
              <p className="text-mute text-sm">Khusus admin dan petugas.</p>
            </div>
          </div>
          {error && <div className="text-bad text-sm bg-bad/10 border border-bad/30 px-3 py-2 rounded">{error}</div>}
          <label className="block">
            <span className="display text-[.72rem] tracking-wider text-mute font-semibold mb-1.5 block">EMAIL</span>
            <input className="input" type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@fillo.test" />
          </label>
          <label className="block">
            <span className="display text-[.72rem] tracking-wider text-mute font-semibold mb-1.5 block">PASSWORD</span>
            <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </label>
          <button className="btn btn-primary w-full !py-3" disabled={busy}>
            {busy && <Loader2 className="animate-spin" size={16} />} MASUK
          </button>
        </form>
      </section>
    </div>
  )
}
