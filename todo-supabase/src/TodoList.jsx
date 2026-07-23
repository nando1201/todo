// src/TodoList.jsx
import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'

export default function TodoList({ session }) {
  const [todos, setTodos] = useState([])
  const [newTitle, setNewTitle] = useState('')
  const [loading, setLoading] = useState(true)

  // 1. Ambil Data Todo saat komponen dimuat
  useEffect(() => {
    fetchTodos()
  }, [])

  const fetchTodos = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('todos')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) console.error('Error fetching:', error.message)
    else setTodos(data)
    
    setLoading(false)
  }

  // 2. Tambah Todo Baru
  const addTodo = async (e) => {
    e.preventDefault()
    if (!newTitle.trim()) return

    const { data, error } = await supabase
      .from('todos')
      .insert([{ title: newTitle }])
      .select()

    if (error) {
      alert(error.message)
    } else {
      setTodos([data[0], ...todos])
      setNewTitle('')
    }
  }

  // 3. Ubah Status Complete
  const toggleComplete = async (id, isCompleted) => {
    const { error } = await supabase
      .from('todos')
      .update({ is_completed: !isCompleted })
      .eq('id', id)

    if (error) {
      alert(error.message)
    } else {
      setTodos(todos.map(t => t.id === id ? { ...t, is_completed: !isCompleted } : t))
    }
  }

  // 4. Hapus Todo
  const deleteTodo = async (id) => {
    const { error } = await supabase
      .from('todos')
      .delete()
      .eq('id', id)

    if (error) {
      alert(error.message)
    } else {
      setTodos(todos.filter(t => t.id !== id))
    }
  }

  return (
    <div style={{ maxWidth: '500px', margin: '40px auto', padding: '0 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3>Halo, {session.user.email}</h3>
        <button onClick={() => supabase.auth.signOut()}>Logout</button>
      </div>

      <h2>Todo List</h2>

      {/* Form Tambah Todo */}
      <form onSubmit={addTodo} style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <input
          type="text"
          placeholder="Tambah tugas baru..."
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          style={{ flex: 1, padding: '8px' }}
        />
        <button type="submit">Tambah</button>
      </form>

      {/* List Todo */}
      {loading ? (
        <p>Memuat data...</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {todos.map((todo) => (
            <li
              key={todo.id}
              style={{
                display: 'flex',
                justify: 'space-between',
                alignItems: 'center',
                padding: '10px',
                borderBottom: '1px solid #ccc'
              }}
            >
              <span
                onClick={() => toggleComplete(todo.id, todo.is_completed)}
                style={{
                  cursor: 'pointer',
                  textDecoration: todo.is_completed ? 'line-through' : 'none',
                  color: todo.is_completed ? '#888' : '#000'
                }}
              >
                {todo.title}
              </span>
              <button onClick={() => deleteTodo(todo.id)} style={{ color: 'red' }}>
                Hapus
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}