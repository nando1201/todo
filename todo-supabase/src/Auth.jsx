// src/Auth.jsx
import { useState } from 'react'
import { supabase } from './supabaseClient'

export default function Auth() {
  const [loading, setLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)

  // 1. Handler Auth Email & Password
  const handleAuth = async (e) => {
    e.preventDefault()
    setLoading(true)

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({ email, password })
      if (error) alert(error.message)
      else alert('Registrasi berhasil! Silakan cek email kamu jika verifikasi aktif.')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) alert(error.message)
    }

    setLoading(false)
  }

  // 2. Handler Login via Google
  const handleGoogleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin, // Otomatis balik ke URL aplikasi setelah login
      },
    })
    if (error) alert(error.message)
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl min-h-[550px] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row">
        
        {/* PANEL KIRI: Form Login / Register (Biru) */}
        <div className="w-full md:w-1/2 bg-sky-500 p-8 md:p-10 flex flex-col justify-center items-center text-white relative">
          
          <h2 className="text-3xl font-extrabold tracking-widest mb-6 uppercase">
            {isSignUp ? 'REGISTER' : 'WELCOME'}
          </h2>

          <form onSubmit={handleAuth} className="w-full max-w-sm space-y-3">
            <div>
              <input
                type="email"
                placeholder="Username / Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-5 py-3 rounded-full text-slate-800 placeholder-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400 transition text-sm"
              />
            </div>

            {/* Input Password + Toggle Show Password */}
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-5 py-3 pr-12 rounded-full text-slate-800 placeholder-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400 transition text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-semibold focus:outline-none"
              >
                {showPassword ? 'HIDE' : 'SHOW'}
              </button>
            </div>

            {/* Remember & Forgot Password */}
            {!isSignUp && (
              <div className="flex items-center justify-between text-xs px-2 text-sky-100 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" className="rounded text-emerald-500 focus:ring-0" />
                  Remember
                </label>
                <a href="#" className="hover:underline">Forgot Password?</a>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-emerald-400 hover:bg-emerald-500 active:scale-95 text-white font-bold tracking-wider rounded-full uppercase transition duration-200 shadow-md mt-2 text-sm"
            >
              {loading ? 'PROCESSING...' : 'SUBMIT'}
            </button>
          </form>

          {/* Pembatas OR */}
          <div className="w-full max-w-sm flex items-center my-4">
            <div className="flex-1 border-t border-sky-300"></div>
            <span className="px-3 text-xs text-sky-100 font-semibold uppercase">OR</span>
            <div className="flex-1 border-t border-sky-300"></div>
          </div>

          {/* Tombol Login via Google */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full max-w-sm py-2.5 bg-white hover:bg-slate-50 active:scale-95 text-slate-700 font-semibold rounded-full transition duration-200 shadow-md flex items-center justify-center gap-3 text-sm"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            Sign in with Google
          </button>

          {/* Toggle Login / Register */}
          <p className="mt-6 text-sm text-sky-100">
            {isSignUp ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
            <button
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              className="font-bold text-white underline hover:text-emerald-200 ml-1"
            >
              {isSignUp ? 'Login di sini' : 'Daftar di sini'}
            </button>
          </p>
        </div>

        {/* PANEL KANAN: Ilustrasi (Putih) */}
        <div className="hidden md:flex w-1/2 bg-white p-12 flex-col items-center justify-center relative">
          <div className="relative flex items-center justify-center">
            <div className="absolute -top-8 -left-12 w-12 h-12 bg-sky-100 rounded-full flex items-center justify-center animate-bounce">
              <span className="text-sky-500 text-xl font-bold">⚙️</span>
            </div>
            <div className="absolute -bottom-4 -right-10 w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
              <span className="text-emerald-500 text-2xl font-bold">💬</span>
            </div>

            <div className="w-48 h-72 bg-sky-400 rounded-3xl p-3 shadow-lg border-4 border-slate-800 flex flex-col items-center justify-center space-y-3">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow">
                <svg className="w-10 h-10 text-sky-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                </svg>
              </div>
              <div className="w-full h-3 bg-white/80 rounded-full"></div>
              <div className="w-full h-3 bg-white/80 rounded-full"></div>
              <div className="w-3/4 h-3 bg-emerald-300 rounded-full"></div>
            </div>
          </div>

          <h3 className="mt-8 text-slate-700 font-bold text-lg">
            Manage Your Daily Tasks
          </h3>
          <p className="text-slate-400 text-xs text-center mt-1 max-w-xs">
            Organize your work and life with our simple & secure Todo App.
          </p>
        </div>

      </div>
    </div>
  )
}