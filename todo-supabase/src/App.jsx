// src/App.jsx
import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import Auth from './Auth'
import TodoList from './TodoList'

function App() {
  const [session, setSession] = useState(null)

  useEffect(() => {
    // Ambil sesi login aktif saat pertama kali dibuka
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    // Dengarkan perubahan status auth (login/logout/register)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  return (
    <div>
      {!session ? <Auth /> : <TodoList session={session} />}
    </div>
  )
}

export default App