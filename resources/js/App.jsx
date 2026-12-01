import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import DashboardLayout from './layouts/DashboardLayout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Customers from './pages/Customers'
import Playstations from './pages/Playstations'
import Rentals from './pages/Rentals'
import Payments from './pages/Payments'
import Maintenance from './pages/Maintenance'
import Reports from './pages/Reports'
import Users from './pages/Users'

function Protected({ children, adminOnly }) {
  const { user, isAdmin } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />
  return children
}

export default function App() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route element={<Protected><DashboardLayout /></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="rentals" element={<Rentals />} />
        <Route path="playstations" element={<Playstations />} />
        <Route path="customers" element={<Customers />} />
        <Route path="payments" element={<Payments />} />
        <Route path="maintenance" element={<Protected adminOnly><Maintenance /></Protected>} />
        <Route path="reports" element={<Protected adminOnly><Reports /></Protected>} />
        <Route path="users" element={<Protected adminOnly><Users /></Protected>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
