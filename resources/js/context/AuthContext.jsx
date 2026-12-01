import { createContext, useContext, useState } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('fillo_user')) } catch { return null }
  })

  const login = async (email, password) => {
    const { data } = await api.post('/login', { email, password })
    localStorage.setItem('fillo_token', data.token)
    localStorage.setItem('fillo_user', JSON.stringify(data.user))
    setUser(data.user)
  }

  const logout = async () => {
    try { await api.post('/logout') } catch { /* token mungkin sudah kedaluwarsa */ }
    localStorage.removeItem('fillo_token')
    localStorage.removeItem('fillo_user')
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, isAdmin: user?.role === 'admin', login, logout }}>{children}</AuthContext.Provider>
}
