import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabaseClient'

export default function Dashboard({ session }) {
  const [todos, setTodos] = useState([])
  const [loading, setLoading] = useState(true)


  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [priorityFilter, setPriorityFilter] = useState('ALL')

  // Categories List State
  const [categoriesList, setCategoriesList] = useState(['General', 'Kuliah', 'Pekerjaan', 'Pribadi'])
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [newCategoryInput, setNewCategoryInput] = useState('')

  // 📄 PAGINATION STATE
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  // Todo Modal State (Create & Edit)
  const [showModal, setShowModal] = useState(false)
  const [editingTodoId, setEditingTodoId] = useState(null)

  // Form State
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('General')
  const [priority, setPriority] = useState('Medium')
  const [due_date, setdue_date] = useState('')
  
  // File Upload State
  const [file, setFile] = useState(null)
  const [existingFileUrl, setExistingFileUrl] = useState(null)
  const [uploading, setUploading] = useState(false)

  // 1. FETCH TODOS & DINAMIS CATEGORIES DARI DATABASE
  const fetchTodos = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('todos')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })

    if (!error && data) {
      setTodos(data)

      const dbCategories = data
        .map(t => t.category)
        .filter(c => c && c.trim() !== '')
      
      const defaultCats = ['General', 'Kuliah', 'Pekerjaan', 'Pribadi']
      const mergedCats = Array.from(new Set([...defaultCats, ...dbCategories]))
      setCategoriesList(mergedCats)
    }
    setLoading(false)
  }, [session.user.id])

useEffect(() => {
  queueMicrotask(() => {
    fetchTodos()
  })
}, [fetchTodos])

  // Reset Form Tugas
  const resetForm = () => {
    setTitle('')
    setDescription('')
    setCategory('General')
    setPriority('Medium')
    setdue_date('')
    setFile(null)
    setExistingFileUrl(null)
    setEditingTodoId(null)
  }

  const handleOpenCreateModal = () => {
    resetForm()
    setShowModal(true)
  }

  const handleOpenEditModal = (todo) => {
    setEditingTodoId(todo.id)
    setTitle(todo.title || todo.judul || '')
    setDescription(todo.description || todo.deskripsi || '')
    setCategory(todo.category || todo.kategori || 'General')
    setPriority(todo.priority || todo.prioritas || 'Medium')
    setdue_date(todo.due_date || todo.duedate || '')
    setExistingFileUrl(todo.file_url || todo.lampiran || null)
    setFile(null)
    setShowModal(true)  
  }

  // Handle Tambah Kategori Baru
  const handleAddCategory = (e) => {
    e.preventDefault()
    const trimmed = newCategoryInput.trim()
    if (!trimmed) return

    if (!categoriesList.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
      setCategoriesList([...categoriesList, trimmed])
      setCategory(trimmed)
    }
    setNewCategoryInput('')
    setShowCategoryModal(false)
  }

  // Upload File ke Supabase Storage (Menggunakan bucket 'todo-files')
  const uploadAttachment = async () => {
    if (!file) return existingFileUrl

    setUploading(true)
    const fileExt = file.name.split('.').pop()
    const fileName = `${session.user.id}/${Date.now()}.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('todo-files')
      .upload(fileName, file)

    if (uploadError) {
      alert('Gagal mengunggah file: ' + uploadError.message)
      setUploading(false)
      return existingFileUrl
    }

    const { data: publicUrlData } = supabase.storage
      .from('todo-files')
      .getPublicUrl(fileName)

    setUploading(false)
    return publicUrlData.publicUrl
  }

  // 2. SIMPAN / EDIT TUGAS (DIPERBAIKI)
  const handleSaveTodo = async (e) => {
    e.preventDefault()
    if (!title.trim()) return

    const uploadedUrl = await uploadAttachment()

    // eslint-disable-next-line no-useless-assignment
    let error = null

    if (editingTodoId) {
      // 💡 MODE EDIT: Update HANYA field yang diedit tanpa mengubah status / is_completed
      const { error: updateError } = await supabase
        .from('todos')
        .update({
          title,
          description,
          category,
          priority,
          due_date: due_date || null,
          file_url: uploadedUrl,
        })
        .eq('id', editingTodoId)
      error = updateError
    } else {
      // 💡 MODE BUAT BARU: Set status default 'Aktif'
      const todoData = {
        user_id: session.user.id,
        title,
        description,
        category,
        priority,
        status: 'Aktif',
        is_completed: false,
        due_date: due_date || null,
        file_url: uploadedUrl,
      }
      const { error: insertError } = await supabase
        .from('todos')
        .insert([todoData])
      error = insertError
    }

    if (!error) {
      resetForm()
      setShowModal(false)
      fetchTodos()
    } else {
      alert('Gagal menyimpan tugas: ' + error.message)
    }
  }

  // 3. UPDATE STATUS (Aktif <-> Selesai)
  const updateStatus = async (id, currentStatus) => {
    const newStatus = currentStatus === 'Aktif' ? 'Selesai' : 'Aktif'
    const isCompleted = newStatus === 'Selesai'

    const { error } = await supabase
      .from('todos')
      .update({ status: newStatus, is_completed: isCompleted })
      .eq('id', id)

    if (!error) fetchTodos()
  }

  // 4. DELETE TODO
  const deleteTodo = async (id) => {
    if (!confirm('Hapus tugas ini?')) return
    const { error } = await supabase.from('todos').delete().eq('id', id)
    if (!error) fetchTodos()
  }

  // Hitung Statistik
  const totalTodos = todos.length
  const completedTodos = todos.filter(t => t.status === 'Selesai' || t.is_completed).length
  const activeTodos = totalTodos - completedTodos
  const progressPercent = totalTodos > 0 ? Math.round((completedTodos / totalTodos) * 100) : 0

  // Hitung Kategori secara Akurat
  const categoryCounts = categoriesList.reduce((acc, cat) => {
    acc[cat] = todos.filter(t => (t.category || 'General').trim().toLowerCase() === cat.trim().toLowerCase()).length
    return acc
  }, {})

  // Filter Todos
  const filteredTodos = todos.filter(t => {
    const matchesSearch = (t.title || t.judul || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                          ((t.description || t.deskripsi) && (t.description || t.deskripsi).toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter
    
    const matchesCategory = categoryFilter === 'ALL' || 
                            (t.category || t.kategori || 'General').trim().toLowerCase() === categoryFilter.trim().toLowerCase()
                            
    const matchesPriority = priorityFilter === 'ALL' || (t.priority || t.prioritas) === priorityFilter
    return matchesSearch && matchesStatus && matchesCategory && matchesPriority
  })

  // 📄 LOGIKA PAGINATION 10 ITEMS PER HALAMAN
  const totalPages = Math.ceil(filteredTodos.length / itemsPerPage)
  const indexOfLastItem = currentPage * itemsPerPage
  const indexOfFirstItem = indexOfLastItem - itemsPerPage
  const currentTodos = filteredTodos.slice(indexOfFirstItem, indexOfLastItem)

  // =========================================================
  // 🎯 KODE PERBAIKAN TANGGAL & UNCOMING LIST DILETAKKAN DI SINI
  // =========================================================
  
  // 1. Fungsi helper untuk format tanggal lokal YYYY-MM-DD yang aman dari timezone[cite: 4]
const getLocalDateString = (dateObj) => {
  const year = dateObj.getFullYear()
  const month = String(dateObj.getMonth() + 1).padStart(2, '0')
  const day = String(dateObj.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

  // 2. Ambil tanggal Hari Ini dan Besok[cite: 4]
  const today = new Date()
  const todayStr = getLocalDateString(today)

  const tomorrow = new Date()
  tomorrow.setDate(today.getDate() + 1)
  const tomorrowStr = getLocalDateString(tomorrow)

  // Hitung statistik overdue & today's tasks dengan tanggal lokal yang tepat
  const overdueTodos = todos.filter(t => {
    const d = String(t.due_date || t.duedate || '').split('T')[0]
    return d && d < todayStr && t.status !== 'Selesai' && !t.is_completed
  }).length

  const todayTasksCount = todos.filter(t => {
    const d = String(t.due_date || t.duedate || '').split('T')[0]
    return d === todayStr
  }).length

  // 3. Filter tugas mendekati (Hari Ini, Besok, ATAU Terlambat)[cite: 4]
  const upcomingList = todos.filter(t => {
    // Abaikan jika tugas tidak ada due_date atau sudah Selesai[cite: 4]
    if (!t.due_date && !t.duedate) return false
    if (t.status === 'Selesai' || t.is_completed) return false

    // Ambil tanggal murni YYYY-MM-DD dari database[cite: 4]
    const rawDate = String(t.due_date || t.duedate).split('T')[0]

    // Tampilkan jika: Hari Ini, Besok, atau Terlambat[cite: 4]
    return rawDate === todayStr || rawDate === tomorrowStr || rawDate < todayStr
  })

  // =========================================================

  return (
    <div className="min-h-screen bg-[#F5F3ED] dark:bg-[#1A1917] text-slate-900 dark:text-slate-100 pb-20 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-6 pt-8 space-y-8">
        
        {/* WELCOME HEADER */}
        <div className="rounded-md bg-[#20302A] text-white p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#9CB4A5]">
                {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}
              </span>
              <h1 className="font-serif text-3xl md:text-4xl">
                Selamat pagi, {session.user.user_metadata?.full_name || 'Fernando'}
              </h1>
              <p className="text-[#C9D8CE] text-sm max-w-xl">
                Ada {activeTodos} tugas aktif hari ini. Ayo selesaikan satu per satu.
              </p>
            </div>

            <button
              onClick={handleOpenCreateModal}
             className="px-6 py-3 rounded-md bg-[#C99A2E] text-[#20302A] font-bold text-xs uppercase tracking-wider hover:bg-[#D9AE55] transition duration-200 flex items-center justify-center gap-2 shrink-0"
            >
              + Tambah Tugas Baru
            </button>
          </div>

          {/* Progress Bar */}
          <div className="mt-8 pt-6 border-t border-white/10 space-y-2">
            <div className="flex justify-between text-xs font-semibold text-[#C9D8CE]">
              <span>Progress Penyelesaian Hari Ini</span>
              <span className="font-mono">{progressPercent}% Selesai ({completedTodos}/{totalTodos})</span>
            </div>
            <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
              <div
               className="bg-[#C99A2E] h-full rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* STATISTICS CARDS */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { title: 'Progress %', value: `${progressPercent}%`, accent: '#3D5F49', trend: 'Total Selesai' },
            { title: "Today's Tasks", value: todayTasksCount, accent: '#3D5F49', trend: 'Jatuh tempo hari ini' },
            { title: 'Completed', value: completedTodos, accent: '#3F7350', trend: 'Tugas selesai' },
            { title: 'Pending', value: activeTodos, accent: '#C99A2E', trend: 'Masih berjalan' },
            { title: 'Overdue', value: overdueTodos, accent: '#A83B32', trend: 'Terlambat' },
            { title: 'Categories', value: categoriesList.length, accent: '#3D5F49', trend: 'Kategori aktif' },
          ].map((stat, idx) => (
            <div 
              key={idx} 
             className="bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] border-l-2 p-5 rounded-md shadow-sm hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between"
              style={{ borderLeftColor: stat.accent }}
            >
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">{stat.title}</span>
              <div className="mt-4 space-y-1">
                <p className="text-2xl font-serif text-slate-900 dark:text-white">{stat.value}</p>
                <p className="text-[10px] font-semibold text-slate-400">{stat.trend}</p>
              </div>
            </div>
          ))}
        </div>

        {/* CATEGORIES CHIPS & TAMBAH KATEGORI BUTTON */}
        <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-400 shrink-0">Kategori:</span>
          
          <button
            onClick={() => setCategoryFilter('ALL')}
           className={`px-4 py-2 rounded-md text-xs font-bold transition-all shrink-0 ${
              categoryFilter === 'ALL'
                ? 'bg-[#20302A] text-white'
                : 'bg-white dark:bg-[#2A2823] text-slate-600 dark:text-slate-300 border border-[#E4DFD3] dark:border-[#3A3733] hover:bg-[#F5F3ED]'
            }`}
          >
            Semua Kategori ({totalTodos})
          </button>

          {categoriesList.map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
             className={`px-4 py-2 rounded-md text-xs font-bold transition-all shrink-0 flex items-center gap-2 ${
                categoryFilter.trim().toLowerCase() === cat.trim().toLowerCase()
                  ? 'bg-[#20302A] text-white'
                  : 'bg-white dark:bg-[#2A2823] text-slate-600 dark:text-slate-300 border border-[#E4DFD3] dark:border-[#3A3733] hover:bg-[#F5F3ED]'
              }`}
            >
              {cat} <span className="px-1.5 py-0.5 rounded-sm bg-black/10 dark:bg-white/10 text-[10px] font-mono">{categoryCounts[cat] || 0}</span>
            </button>
          ))}

          <button
            onClick={() => setShowCategoryModal(true)}
           className="px-4 py-2 rounded-md text-xs font-bold bg-[#3D5F49]/10 text-[#3D5F49] dark:text-[#9CB4A5] border border-[#3D5F49]/20 hover:bg-[#3D5F49]/20 transition shrink-0"
          >
            + Kategori Baru
          </button>
        </div>

        {/* MAIN LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* LEFT 2 COLUMNS */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* SEARCH & FILTER PANEL */}
            <div className="bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] p-5 rounded-md shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  Pencarian & Filter
                </h3>
                {(searchTerm || statusFilter !== 'ALL' || categoryFilter !== 'ALL' || priorityFilter !== 'ALL') && (
                  <button
                    onClick={() => { setSearchTerm(''); setStatusFilter('ALL'); setCategoryFilter('ALL'); setPriorityFilter('ALL'); }}
                   className="text-xs font-bold text-[#3D5F49] hover:underline"
                  >
                    Reset Filter
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Cari tugas..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                 className="px-4 py-2.5 rounded-lg text-xs bg-[#F5F3ED] dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D5F49] transition"
                />

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                 className="px-4 py-2.5 rounded-lg text-xs bg-[#F5F3ED] dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D5F49] transition font-medium"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="Aktif">Aktif</option>
                  <option value="Selesai">Selesai</option>
                </select>

                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                 className="px-4 py-2.5 rounded-lg text-xs bg-[#F5F3ED] dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D5F49] transition font-medium"
                >
                  <option value="ALL">Semua Prioritas</option>
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Low Priority</option>
                </select>
              </div>
            </div>

            {/* TASK CARDS LIST */}
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-serif text-slate-900 dark:text-white">Daftar Tugas ({filteredTodos.length})</h3>
                <span className="text-xs font-mono text-slate-400">
                  {filteredTodos.length > 0 ? indexOfFirstItem + 1 : 0}–{Math.min(indexOfLastItem, filteredTodos.length)} dari {filteredTodos.length}
                </span>
              </div>

              {loading ? (
                <div className="bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] p-12 rounded-md text-center text-slate-400 text-xs">
                  Memuat tugas workspace...
                </div>
              ) : currentTodos.length === 0 ? (
                <div className="bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] p-12 rounded-md text-center space-y-2">
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Tidak ada tugas ditemukan</p>
                  <p className="text-xs text-slate-400">Coba ubah filter pencarian atau buat tugas baru.</p>
                </div>
              ) : (
                currentTodos.map((todo) => {
                  const isDone = todo.status === 'Selesai' || todo.is_completed
                  return (
                    <div
                      key={todo.id}
                     className={`group bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] p-5 rounded-md shadow-sm hover:shadow-xl hover:border-[#3D5F49]/50 transition-all duration-300 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                        isDone ? 'opacity-60 bg-[#F5F3ED]/50 dark:bg-[#211F1C]/30' : ''
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <input
                          type="checkbox"
                          checked={isDone}
                          onChange={() => updateStatus(todo.id, todo.status)}
                         className="w-5 h-5 rounded-md text-[#2C4536] focus:ring-[#3D5F49] border-slate-300 mt-1 cursor-pointer"
                        />
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className={`text-sm font-bold text-slate-900 dark:text-white ${isDone ? 'line-through text-slate-400 dark:text-slate-500' : ''}`}>
                              {todo.title || todo.judul}
                            </h4>
                            <span className={`px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase font-mono ${
                              (todo.priority || todo.prioritas) === 'High' ? 'bg-[#A83B32]/10 text-[#A83B32] border border-[#A83B32]/20' :
                              (todo.priority || todo.prioritas) === 'Medium' ? 'bg-[#C99A2E]/10 text-[#A9791F] border border-[#C99A2E]/20' : 'bg-[#3F7350]/10 text-[#3F7350] border border-[#3F7350]/20'
                            }`}>
                              {todo.priority || todo.prioritas || 'Medium'}
                            </span>
                            <span className="px-2 py-0.5 rounded-sm text-[10px] font-bold bg-[#3D5F49]/10 text-[#6B8874] border border-[#3D5F49]/20">
                              {todo.category || todo.kategori || 'General'}
                            </span>
                          </div>

                          {(todo.description || todo.deskripsi) && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 font-medium">{todo.description || todo.deskripsi}</p>
                          )}

                          {/* Lampiran File */}
                          {(todo.file_url || todo.lampiran) && (
                            <div className="pt-1">
                              <a
                                href={todo.file_url || todo.lampiran}
                                target="_blank"
                                rel="noreferrer"
                               className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#F5F3ED] dark:bg-[#2A2823] hover:bg-[#3D5F49]/10 hover:text-[#6B8874] text-[11px] font-bold text-slate-600 dark:text-slate-300 transition"
                              >
                                Lihat Lampiran
                              </a>
                            </div>
                          )}

                          <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-1 font-mono">
                            <span>Tenggat: {todo.due_date || todo.duedate || '—'}</span>
                            <span>Dibuat: {new Date(todo.created_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-[#E9E4D8] dark:border-[#3A3733]">
                        <button
                          onClick={() => updateStatus(todo.id, todo.status)}
                         className={`px-3 py-1 rounded-md text-xs font-bold ${
                            isDone ? 'bg-[#3F7350]/10 text-[#3F7350]' : 'bg-[#C99A2E]/10 text-[#A9791F]'
                          }`}
                        >
                          {todo.status || 'Aktif'}
                        </button>

                        <button
                          onClick={() => handleOpenEditModal(todo)}
                         className="p-2 rounded-md text-slate-400 hover:text-[#3D5F49] hover:bg-[#3D5F49]/10 transition"
                          title="Edit Tugas"
                        >
                          <svg viewBox="0 0 20 20" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M13.5 3.5l3 3L6 17l-4 1 1-4L13.5 3.5z" />
                          </svg>
                        </button>

                        <button
                          onClick={() => deleteTodo(todo.id)}
                         className="p-2 rounded-md text-slate-400 hover:text-[#A83B32] hover:bg-[#A83B32]/10 transition"
                          title="Hapus Tugas"
                        >
                          <svg viewBox="0 0 20 20" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M4 6h12M8 6V4h4v2m-6 0v10a1 1 0 001 1h6a1 1 0 001-1V6" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )
                })
              )}

              {/* PAGINATION ALA GOOGLE */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-6">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                   className="px-4 py-2 rounded-lg text-xs font-bold bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] text-slate-600 dark:text-slate-300 hover:bg-[#F1F5F2] dark:hover:bg-[#101A14]/30 hover:text-[#2C4536] transition disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    ← Previous
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                       className={`w-8 h-8 rounded-md text-xs font-extrabold transition ${
                          currentPage === page
                            ? 'bg-[#2C4536] text-white shadow-md shadow-[#3D5F49]/30'
                            : 'bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] text-slate-600 dark:text-slate-400 hover:bg-slate-100'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                   className="px-4 py-2 rounded-lg text-xs font-bold bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] text-slate-600 dark:text-slate-300 hover:bg-[#F1F5F2] dark:hover:bg-[#101A14]/30 hover:text-[#2C4536] transition disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>

          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-6">
            
            {/* 1. WIDGET PRODUKTIVITAS MINGGUAN */}
            <div className="bg-[#20302A] p-6 rounded-md text-white space-y-4">
              <h3 className="text-sm font-serif">Produktivitas Mingguan</h3>

              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="bg-white/5 border border-white/10 p-3 rounded-md text-center space-y-1">
                  <span className="text-[10px] text-[#C9D8CE] uppercase font-mono">Selesai</span>
                  <p className="text-lg font-serif text-white">{progressPercent}%</p>
                </div>
                <div className="bg-white/5 border border-white/10 p-3 rounded-md text-center space-y-1">
                  <span className="text-[10px] text-[#C9D8CE] uppercase font-mono">Tuntas</span>
                  <p className="text-lg font-serif text-white">{completedTodos}</p>
                </div>
                <div className="bg-white/5 border border-white/10 p-3 rounded-md text-center space-y-1">
                  <span className="text-[10px] text-[#C9D8CE] uppercase font-mono">Runtut</span>
                  <p className="text-lg font-serif text-[#C99A2E]">5 hari</p>
                </div>
              </div>
            </div>

            {/* 2. WIDGET AKTIVITAS TERBARU */}
            <div className="bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] p-6 rounded-md shadow-sm space-y-4">
              <h3 className="text-sm font-serif text-slate-900 dark:text-white">Aktivitas Terbaru</h3>
              
              <div className="space-y-3">
                <div className="p-3.5 rounded-md bg-[#F5F3ED] dark:bg-[#211F1C]/60 border border-[#E9E4D8] dark:border-[#3A3733] flex items-start gap-3 text-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6B8874] mt-1.5 shrink-0"></span>
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-200">Tugas baru berhasil dibuat</p>
                    <p className="text-[10px] text-slate-400 font-mono">Baru saja</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-md bg-[#F5F3ED] dark:bg-[#211F1C]/60 border border-[#E9E4D8] dark:border-[#3A3733] flex items-start gap-3 text-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#3F7350] mt-1.5 shrink-0"></span>
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-200">Status tugas diubah ke Selesai</p>
                    <p className="text-[10px] text-slate-400 font-mono">1 jam lalu</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-md bg-[#F5F3ED] dark:bg-[#211F1C]/60 border border-[#E9E4D8] dark:border-[#3A3733] flex items-start gap-3 text-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C99A2E] mt-1.5 shrink-0"></span>
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-200">Kategori baru ditambahkan</p>
                    <p className="text-[10px] text-slate-400 font-mono">3 jam lalu</p>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. TENGGAT WAKTU MENDEKATI */}
            <div className="bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] p-6 rounded-md shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-serif text-slate-900 dark:text-white">
                  Tenggat Waktu Mendekati
                </h3>
                <span className="text-xs font-bold text-[#6B8874] bg-[#3D5F49]/10 px-2 py-0.5 rounded-md">
                  Segera
                </span>
              </div>

              <div className="space-y-3">
                {upcomingList.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 text-center">
                    Tidak ada deadline dekat.
                  </p>
                ) : (
                  upcomingList.map(t => {
                    const rawDueDate = String(t.due_date || t.duedate || '').split('T')[0]
                    
                    // Label Tanggal
                    let dateBadge = rawDueDate
                    let badgeColor = 'bg-[#3D5F49]/10 text-[#6B8874] border-[#3D5F49]/20'

                    if (rawDueDate === todayStr) {
                      dateBadge = 'Hari Ini'
                      badgeColor = 'bg-[#C99A2E]/10 text-[#A9791F] border-[#C99A2E]/20'
                    } else if (rawDueDate === tomorrowStr) {
                      dateBadge = 'Besok'
                      badgeColor = 'bg-[#3D5F49]/10 text-[#6B8874] border-[#3D5F49]/20'
                    } else if (rawDueDate < todayStr) {
                      dateBadge = 'Terlambat'
                      badgeColor = 'bg-[#A83B32]/10 text-[#A83B32] border-[#A83B32]/20'
                    }

                    return (
                      <div 
                        key={t.id} 
                       className="p-3.5 rounded-md bg-[#F5F3ED] dark:bg-[#211F1C]/60 border border-[#E4DFD3]/60 dark:border-[#3A3733] flex items-center justify-between text-xs"
                      >
                        <div className="space-y-1">
                          <p className="font-bold text-slate-800 dark:text-slate-200">
                            {t.title || t.judul}
                          </p>
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded-sm text-[10px] font-bold font-mono border ${badgeColor}`}>
                              {dateBadge}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {rawDueDate}
                            </span>
                          </div>
                        </div>

                        <span className={`px-2 py-1 rounded-md text-[10px] font-bold ${
                          (t.priority || t.prioritas) === 'High' ? 'text-[#A83B32] bg-[#A83B32]/10' : 'text-slate-400 bg-slate-500/10'
                        }`}>
                          {t.priority || t.prioritas || 'Medium'}
                        </span>
                      </div>
                    )
                  })
                )}
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* MODAL TAMBAH / EDIT TUGAS */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60  z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#211F1C] rounded-md p-6 max-w-md w-full shadow-2xl space-y-4 border border-[#E9E4D8] dark:border-[#3A3733] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-serif text-slate-900 dark:text-white">
                {editingTodoId ? 'Edit Tugas' : 'Buat Tugas Baru'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm font-bold">×</button>
            </div>

            <form onSubmit={handleSaveTodo} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Judul Tugas</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Selesaikan laporan proyek..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                 className="w-full px-4 py-2.5 rounded-lg text-xs bg-[#F5F3ED] dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D5F49]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Deskripsi</label>
                <textarea
                  rows="2"
                  placeholder="Detail tambahan tugas..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                 className="w-full px-4 py-2.5 rounded-lg text-xs bg-[#F5F3ED] dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D5F49]"
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                   className="w-full px-4 py-2.5 rounded-lg text-xs bg-[#F5F3ED] dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D5F49] font-medium"
                  >
                    {categoriesList.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Prioritas</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                   className="w-full px-4 py-2.5 rounded-lg text-xs bg-[#F5F3ED] dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D5F49] font-medium"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Tenggat Waktu (due_date)</label>
                <input
                  type="date"
                  value={due_date}
                  onChange={(e) => setdue_date(e.target.value)}
                 className="w-full px-4 py-2.5 rounded-lg text-xs bg-[#F5F3ED] dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D5F49]"
                />
              </div>

              {/* UPLOAD FILE/IMAGE/PDF */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Lampiran (PDF / Gambar)</label>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => setFile(e.target.files[0])}
                 className="w-full text-xs text-slate-500 dark:text-slate-400 file:mr-3 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#3D5F49]/10 file:text-[#6B8874] hover:file:bg-[#3D5F49]/20"
                />
                {existingFileUrl && !file && (
                  <p className="text-[10px] text-[#3F7350] mt-1 font-mono">Sudah ada lampiran tersimpan</p>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                 className="px-4 py-2.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-[#2A2823] text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                 className="px-5 py-2.5 rounded-lg text-xs font-bold bg-[#20302A] text-white hover:bg-[#16241C] transition disabled:opacity-50"
                >
                  {uploading ? 'Mengunggah...' : editingTodoId ? 'Update Tugas' : 'Simpan Tugas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH KATEGORI BARU */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-slate-900/60  z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#211F1C] rounded-md p-6 max-w-sm w-full shadow-2xl space-y-4 border border-[#E9E4D8] dark:border-[#3A3733]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-serif text-slate-900 dark:text-white">Kategori Baru</h3>
              <button onClick={() => setShowCategoryModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm font-bold">×</button>
            </div>

            <form onSubmit={handleAddCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Nama Kategori</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Belanja, Projek B, dll..."
                  value={newCategoryInput}
                  onChange={(e) => setNewCategoryInput(e.target.value)}
                 className="w-full px-4 py-2.5 rounded-lg text-xs bg-[#F5F3ED] dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D5F49]"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(false)}
                 className="px-4 py-2.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-[#2A2823] text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                 className="px-5 py-2.5 rounded-lg text-xs font-bold bg-[#20302A] text-white hover:bg-[#16241C] transition"
                >
                  Tambah
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}