import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import Navbar from '../components/Navbar'

export default function DashboardLayout() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <div className="arena-bg" />
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="lg:pl-64 min-h-screen">
        <Navbar onMenu={() => setOpen(true)} />
        <main className="p-4 md:p-8 max-w-[1400px] mx-auto"><Outlet /></main>
      </div>
    </>
  )
}
