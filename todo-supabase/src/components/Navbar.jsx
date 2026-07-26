import { useState, useEffect, useRef } from 'react'
import { supabase } from '../supabaseClient'

export default function Navbar({ session, currentTab, setCurrentTab, isDarkMode, setIsDarkMode }) {
  const [profile, setProfile] = useState(null)
  const [isOpen, setIsOpen] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    if (session?.user) {
      supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single()
        .then(({ data }) => setProfile(data))
    }
  }, [session, currentTab])

  // Menutup dropdown profile saat klik di luar
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  const nameInitial = profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : 'A'

  return (
    <nav className="sticky top-0 z-50 bg-white/80 dark:bg-[#1A1917]/95  border-b border-[#E4DFD3] dark:border-[#3A3733] px-4 sm:px-6 py-3 transition-colors duration-300">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Brand Logo & Mobile Toggle */}
        <div className="flex items-center gap-4 sm:gap-8">
          {/* Hamburger Button untuk HP */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
           className="md:hidden p-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Toggle Menu"
          >
            <svg viewBox="0 0 20 20" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              {isMobileMenuOpen ? <path d="M4 4l12 12M16 4L4 16" /> : <path d="M3 5h14M3 10h14M3 15h14" />}
            </svg>
          </button>

          {/* Logo Brand */}
          <div 
            onClick={() => {
              setCurrentTab('dashboard')
              setIsMobileMenuOpen(false)
            }} 
           className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-8 h-8 bg-[#20302A] rounded-md flex items-center justify-center text-[#C99A2E] font-serif text-lg group-hover:scale-105 transition-transform">
              T
            </div>
            <span className="font-serif text-slate-900 dark:text-white text-base sm:text-lg tracking-tight">
              TodoList <span className="font-mono text-[9px] sm:text-[10px] align-top px-1.5 py-0.5 rounded-sm bg-[#3D5F49]/10 text-[#3D5F49] dark:text-[#9CB4A5] font-bold border border-[#3D5F49]/20">PRO</span>
            </span>
          </div>

          {/* Tab Navigation (Desktop Display) */}
          <div className="hidden md:flex items-center gap-1 bg-slate-100/80 dark:bg-slate-900/80 p-1 rounded-md border border-[#E4DFD3] dark:border-[#3A3733]">
            <button
              onClick={() => setCurrentTab('dashboard')}
             className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                currentTab === 'dashboard'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Dashboard
            </button>

            {profile?.role === 'admin' && (
              <button
                onClick={() => setCurrentTab('admin')}
               className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  currentTab === 'admin'
                    ? 'bg-[#2C4536] text-white shadow-sm shadow-[#3D5F49]/30'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Panel Admin
              </button>
            )}
          </div>
        </div>

        {/* Dark Mode & Profile Control */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Dark Mode Switcher (Desktop) */}
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
           className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition border border-[#E4DFD3] dark:border-slate-700/50"
          >
            {isDarkMode ? 'Dark' : 'Light'}
          </button>

          <div className="hidden sm:block h-4 w-[1px] bg-slate-200 dark:bg-slate-800"></div>

          {/* Profile Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsOpen(!isOpen)}
             className="flex items-center gap-2 p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800/60 transition border border-transparent hover:border-[#E4DFD3] dark:hover:border-slate-700"
            >
              <div className="w-7 h-7 bg-[#20302A] text-[#C99A2E] font-serif rounded-md flex items-center justify-center text-sm">
                {nameInitial}
              </div>
              <span className="hidden sm:inline text-xs font-bold text-slate-800 dark:text-slate-200">
                {profile?.full_name || 'Administrator'}
              </span>
              <span className="text-[10px] text-slate-400">▼</span>
            </button>

            {/* Profile Dropdown Menu */}
            {isOpen && (
              <div className="absolute right-0 mt-2 w-56 sm:w-64 bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] rounded-lg shadow-2xl z-50 p-2 space-y-1 ">
                <div className="p-3 border-b border-[#E9E4D8] dark:border-[#3A3733]">
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                    MASUK SEBAGAI
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                    {profile?.full_name || 'Administrator'}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">
                    {session?.user?.email}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setCurrentTab('profile')
                    setIsOpen(false)
                    setIsMobileMenuOpen(false)
                  }}
                 className="w-full flex items-center px-3 py-2 rounded-md text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-left"
                >
                  Profil Saya
                </button>

                <button
                  onClick={handleLogout}
                 className="w-full flex items-center px-3 py-2 rounded-md text-xs font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition text-left"
                >
                  Keluar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MOBILE MENU EXTENSION (Muncul Saat Tombol Hamburger Diklik di HP) */}
      {isMobileMenuOpen && (
        <div className="md:hidden pt-3 pb-2 space-y-2 border-t border-[#E4DFD3]/60 dark:border-[#3A3733] mt-3">
          <div className="flex flex-col gap-1">
            <button
              onClick={() => {
                setCurrentTab('dashboard')
                setIsMobileMenuOpen(false)
              }}
             className={`w-full text-left px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                currentTab === 'dashboard'
                  ? 'bg-[#2C4536] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Dashboard
            </button>

            {profile?.role === 'admin' && (
              <button
                onClick={() => {
                  setCurrentTab('admin')
                  setIsMobileMenuOpen(false)
                }}
               className={`w-full text-left px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  currentTab === 'admin'
                    ? 'bg-[#2C4536] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Panel Admin
              </button>
            )}

            {/* Dark Mode Toggle khusus Mobile */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
             className="w-full flex items-center justify-between px-4 py-2 rounded-md text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <span>Mode Tampilan</span>
              <span>{isDarkMode ? 'Dark' : 'Light'}</span>
            </button>
          </div>
        </div>
      )}
    </nav>
  )
}