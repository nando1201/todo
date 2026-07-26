// src/App.jsx
import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import Auth from './components/Auth'
import Dasboard from './components/Dasboard'
import AdminPanel from './components/AdminPanel'
import ProfilePage from './components/ProfilePage'
import Navbar from './components/Navbar'

export default function App() {
  const [session, setSession] = useState(null)
  const [currentTab, setCurrentTab] = useState('dashboard')
  
  // 💡 Ambil status tema dari localStorage agar konsisten setelah di-refresh
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('theme')
    return savedTheme ? savedTheme === 'dark' : true
  })

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  // 💡 Terapkan class .dark ke HTML Root & simpan pilihan user ke localStorage
useEffect(() => {
  if (isDarkMode) {
    document.documentElement.classList.add('dark')
  } else {
    document.documentElement.classList.remove('dark')
  }
}, [isDarkMode])

  if (!session) {
    return <Auth />
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 font-sans transition-colors duration-300">
      <Navbar
        session={session}
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
      />

      <main className="transition-all duration-300">
        {currentTab === 'admin' && <AdminPanel session={session} />}
        {currentTab === 'dashboard' && <Dasboard session={session} />}
        {currentTab === 'profile' && <ProfilePage session={session} />}
      </main>
    </div>
  )
}