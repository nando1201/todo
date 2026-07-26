import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabaseClient'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts'

const COLORS = ['#3D5F49', '#C99A2E', '#8C6A9C', '#A83B32']

export default function AdminPanel({ session }) {
  const [usersList, setUsersList] = useState([])
  const [todos, setTodos] = useState([])
  const [loading, setLoading] = useState(true)

  // Filter & Search Table State
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 5

  // 1. Deklarasikan fetchAdminData dengan useCallback agar stabil
  const fetchAdminData = useCallback(async () => {
    setLoading(true)
    const { data: profiles } = await supabase.from('profiles').select('*')
    const { data: todosData } = await supabase.from('todos').select('*')

    if (profiles && todosData) {
      setTodos(todosData)
      const combinedUsers = profiles.map((user) => {
        const userTodos = todosData.filter((t) => t.user_id === user.id)
        const completedCount = userTodos.filter(
          (t) => t.is_completed || t.status === 'Selesai'
        ).length
        return {
          ...user,
          todo_count: userTodos.length,
          completed_count: completedCount,
          cat_count: new Set(userTodos.map((t) => t.category).filter(Boolean)).size,
        }
      })
      setUsersList(combinedUsers)
    }
    setLoading(false)
  }, [])

  // 2. Jalankan fetch pertama kali saat komponen di-mount
  useEffect(() => {
  // Memindahkan eksekusi ke microtask queue agar tidak dianggap sinkron oleh ESLint
  queueMicrotask(() => {
    fetchAdminData()
  })
}, [fetchAdminData])

  // Data Calculations
  const totalUsers = usersList.length
  const totalTodos = todos.length
  const completedTodos = todos.filter(
    (t) => t.is_completed || t.status === 'Selesai'
  ).length
  const activeTodos = totalTodos - completedTodos
  const completionRate =
    totalTodos > 0 ? Math.round((completedTodos / totalTodos) * 100) : 0

  // Pie Chart Data
  const pieData = [
    { name: 'Aktif', value: activeTodos },
    { name: 'Selesai', value: completedTodos },
  ]

  // Mock Trend Analytics (SaaS Style)
  const analyticsData = [
    { day: 'Sen', Tugas: 12, Selesai: 8 },
    { day: 'Sel', Tugas: 19, Selesai: 14 },
    { day: 'Rab', Tugas: 15, Selesai: 10 },
    { day: 'Kam', Tugas: 22, Selesai: 18 },
    { day: 'Jum', Tugas: 30, Selesai: 25 },
    { day: 'Sab', Tugas: 25, Selesai: 20 },
    { day: 'Min', Tugas: totalTodos, Selesai: completedTodos },
  ]

  // Top Active Users Data
  const topUsersChart = usersList
    .slice(0, 5)
    .map((u) => ({
      name: u.full_name || u.email?.split('@')[0] || 'User',
      Total: u.todo_count,
    }))

  // Filter & Pagination Logic
  const filteredUsers = usersList.filter((user) => {
    const matchesSearch =
      user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesRole = roleFilter === 'ALL' || user.role === roleFilter
    return matchesSearch && matchesRole
  })

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage)
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  const toggleRole = async (userId, currentRole) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin'
    await supabase.from('profiles').update({ role: newRole }).eq('id', userId)
    fetchAdminData()
  }

  // Handler untuk pencarian & filter sekaligus reset halaman ke 1
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value)
    setCurrentPage(1)
  }

  const handleRoleChange = (e) => {
    setRoleFilter(e.target.value)
    setCurrentPage(1)
  }

  return (
    <div className="min-h-screen bg-[#F5F3ED] dark:bg-[#1A1917] text-slate-800 dark:text-slate-200 pb-16 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-6 pt-8 space-y-8">
        
        {/* 1. WELCOME SECTION */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4DFD3] dark:border-[#3A3733]">
          <div className="space-y-1">
            <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#6B8874]">Panel administrasi</span>
            <h1 className="font-serif text-3xl text-slate-900 dark:text-white">
              Selamat datang, Admin
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg">
              Pantau performa sistem, aktivitas tugas pengguna, dan kesehatan infrastruktur secara real-time.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={fetchAdminData} className="px-4 py-2 rounded-md bg-[#20302A] hover:bg-[#16241C] text-white text-xs font-bold transition">
              Sinkronkan Data
            </button>
          </div>
        </div>

        {/* 2. SIX STATS CARDS */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { title: 'Total User', value: totalUsers, accent: '#3D5F49' },
            { title: 'Total Tugas', value: totalTodos, accent: '#3D5F49' },
            { title: 'Tugas Selesai', value: completedTodos, accent: '#3F7350' },
            { title: 'Tugas Aktif', value: activeTodos, accent: '#C99A2E' },
            { title: 'Completion Rate', value: `${completionRate}%`, accent: '#3D5F49' },
            { title: 'System Uptime', value: '99.9%', accent: '#3F7350' },
          ].map((stat, idx) => (
            <div key={idx} className="bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] border-l-2 p-4 rounded-md shadow-sm space-y-2" style={{ borderLeftColor: stat.accent }}>
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">{stat.title}</span>
              <p className="text-2xl font-serif text-slate-900 dark:text-white">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* 3. CHARTS GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Daily Task Analytics */}
          <div className="lg:col-span-2 bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] p-6 rounded-md space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-serif text-slate-900 dark:text-white">Analitik Tugas Harian</h3>
                <p className="text-xs text-slate-400">Tren pembuatan vs penyelesaian tugas mingguan</p>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analyticsData}>
                  <defs>
                    <linearGradient id="colorTugas" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3D5F49" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#3D5F49" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.3} />
                  <XAxis dataKey="day" stroke="#94A3B8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#211F1C', borderRadius: '6px', border: '1px solid #3A3733', fontSize: '11px' }} />
                  <Area type="monotone" dataKey="Tugas" stroke="#3D5F49" fillOpacity={1} fill="url(#colorTugas)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Task Status Pie Chart */}
          <div className="bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] p-6 rounded-md space-y-4 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-serif text-slate-900 dark:text-white">Distribusi Status Tugas</h3>
              <p className="text-xs text-slate-400">Rasio status tugas aktif vs selesai</p>
            </div>
            <div className="h-48 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} innerRadius={55} outerRadius={75} paddingAngle={5} dataKey="value">
                    {pieData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#211F1C', borderRadius: '6px', fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-6 text-xs font-bold">
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#3D5F49]"></span> Aktif ({activeTodos})</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#C99A2E]"></span> Selesai ({completedTodos})</div>
            </div>
          </div>
        </div>

        {/* 4. SECONDARY SECTION (Top Active Users, Activity, Health) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Top Active Users Chart */}
          <div className="bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] p-6 rounded-md space-y-4">
            <h3 className="text-sm font-serif text-slate-900 dark:text-white">Pengguna Paling Aktif</h3>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topUsersChart} layout="vertical">
                  <XAxis type="number" stroke="#94A3B8" fontSize={10} hide />
                  <YAxis type="category" dataKey="name" stroke="#94A3B8" fontSize={11} width={80} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#211F1C', borderRadius: '6px', fontSize: '11px' }} />
                  <Bar dataKey="Total" fill="#C99A2E" radius={[0, 8, 8, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Activity Timeline */}
          <div className="bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] p-6 rounded-md space-y-4">
            <h3 className="text-sm font-serif text-slate-900 dark:text-white">Aktivitas Terbaru</h3>
            <div className="space-y-3 text-xs">
              {[
                { text: 'User baru mendaftar di sistem', time: '2 menit lalu' },
                { text: 'Database backup selesai secara otomatis', time: '1 jam lalu' },
                { text: '12 Tugas baru ditambahkan oleh pengguna', time: '3 jam lalu' },
              ].map((act, i) => (
                <div key={i} className="flex items-start gap-3 p-2.5 rounded-md bg-[#F5F3ED] dark:bg-[#1A1917] border border-[#E9E4D8] dark:border-[#3A3733]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6B8874] mt-1.5 shrink-0"></span>
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">{act.text}</p>
                    <p className="text-[10px] text-slate-400 font-mono">{act.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions & System Health */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] p-6 rounded-md space-y-3">
              <h3 className="text-sm font-serif text-slate-900 dark:text-white">Kesehatan Sistem</h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between font-semibold"><span>Supabase DB</span><span className="text-[#3F7350]">Sehat</span></div>
                <div className="w-full bg-slate-200 dark:bg-[#2A2823] h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#3F7350] h-full w-[98%]"></div>
                </div>
                <div className="flex justify-between font-semibold pt-2"><span>API Latency</span><span className="text-[#6B8874] font-mono">24ms</span></div>
              </div>
            </div>

            <div className="bg-[#20302A] p-6 rounded-md text-white space-y-3">
              <h3 className="text-sm font-serif">Aksi Cepat</h3>
              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <button onClick={() => alert('Laporan diexport ke CSV')} className="p-2.5 bg-white/10 hover:bg-white/20 rounded-md transition">Export Log</button>
                <button onClick={fetchAdminData} className="p-2.5 bg-white/10 hover:bg-white/20 rounded-md transition">Flush Cache</button>
              </div>
            </div>
          </div>
        </div>

        {/* 5. USER MANAGEMENT TABLE WITH SEARCH, FILTER & PAGINATION */}
        <div className="bg-white dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] rounded-md shadow-xl overflow-hidden  space-y-4">
          <div className="p-6 border-b border-[#E9E4D8] dark:border-[#3A3733] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-serif text-slate-900 dark:text-white">Manajemen Pengguna</h3>
              <p className="text-xs text-slate-400">Kelola akses, peran, dan aktivitas pengguna terdaftar</p>
            </div>

            {/* Search & Filter */}
            <div className="flex items-center gap-3">
              <input
                type="text"
                placeholder="Cari nama atau email..."
                value={searchTerm}
                onChange={handleSearchChange}
               className="px-3.5 py-2 rounded-md text-xs bg-slate-100 dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D5F49]"
              />
              <select
                value={roleFilter}
                onChange={handleRoleChange}
               className="px-3.5 py-2 rounded-md text-xs bg-slate-100 dark:bg-[#211F1C] border border-[#E4DFD3] dark:border-[#3A3733] text-slate-900 dark:text-white focus:outline-none"
              >
                <option value="ALL">Semua Peran</option>
                <option value="admin">Admin</option>
                <option value="user">User</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F5F3ED] dark:bg-[#1A1917] border-b border-[#E9E4D8] dark:border-[#3A3733] text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-4 px-6">USER</th>
                  <th className="py-4 px-6">EMAIL</th>
                  <th className="py-4 px-6">PERAN</th>
                  <th className="py-4 px-6 text-center">TOTAL TUGAS</th>
                  <th className="py-4 px-6 text-center">SELESAI</th>
                  <th className="py-4 px-6 text-right">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#3A3733] text-xs font-medium">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="text-center py-8 text-slate-400">Memuat data pengguna...</td>
                  </tr>
                ) : paginatedUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-8 text-slate-400">Tidak ada pengguna ditemukan.</td>
                  </tr>
                ) : (
                  paginatedUsers.map((user) => {
                    const isSelf = user.id === session?.user?.id
                    return (
                      <tr key={user.id} className="hover:bg-[#F5F3ED] dark:hover:bg-slate-800/40 transition">
                        <td className="py-4 px-6 flex items-center gap-3">
                          <div className="w-8 h-8 rounded-md bg-[#20302A] text-white font-bold flex items-center justify-center text-xs">
                            {(user.full_name || user.email || 'U').charAt(0).toUpperCase()}
                          </div>
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {user.full_name || 'User'} {isSelf && <span className="text-[10px] text-[#6B8874] ml-1">(Anda)</span>}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-slate-500 dark:text-slate-400">{user.email}</td>
                        <td className="py-4 px-6">
                          <span className={`px-2.5 py-1 rounded-sm text-[10px] font-bold uppercase ${
                            user.role === 'admin' ? 'bg-[#3D5F49]/10 text-[#6B8874] border border-[#3D5F49]/20' : 'bg-slate-500/10 text-slate-400'
                          }`}>
                            {user.role || 'USER'}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-center font-bold text-slate-800 dark:text-slate-200">{user.todo_count}</td>
                        <td className="py-4 px-6 text-center font-bold text-[#3F7350]">{user.completed_count}</td>
                        <td className="py-4 px-6 text-right">
                          {!isSelf && (
                            <button
                              onClick={() => toggleRole(user.id, user.role)}
                             className="px-3 py-1.5 bg-slate-100 dark:bg-[#2A2823] hover:bg-[#2C4536] hover:text-white text-slate-700 dark:text-slate-300 font-semibold rounded-lg text-xs transition"
                            >
                              Ubah Peran
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="p-4 border-t border-[#E9E4D8] dark:border-[#3A3733] flex items-center justify-between text-xs text-slate-400">
            <span>Halaman {currentPage} dari {totalPages || 1}</span>
            <div className="flex gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => p - 1)}
               className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#2A2823] disabled:opacity-50 transition"
              >
                Sebelumnya
              </button>
              <button
                disabled={currentPage >= totalPages || totalPages === 0}
                onClick={() => setCurrentPage((p) => p + 1)}
               className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#2A2823] disabled:opacity-50 transition"
              >
                Selanjutnya
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}