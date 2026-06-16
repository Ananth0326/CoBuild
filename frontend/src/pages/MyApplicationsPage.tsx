import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchUserApplications, withdrawApplication } from '../api/api'
import Sidebar from '../components/Sidebar'

interface Application {
  id: number
  project_id: number
  project_title: string
  project_type: string
  lead_name: string
  lead_avatar: string
  tech_stack: string
  team_size: number
  current_size: number
  role_requested: string
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn'
  feedback?: string
  created_at: string
}

export default function MyApplicationsPage() {
  const navigate = useNavigate()
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'accepted' | 'rejected' | 'withdrawn'>('all')
  const [sortBy, setSortBy] = useState<'recent' | 'oldest'>('recent')
  const [showFeedbackModal, setShowFeedbackModal] = useState<Application | null>(null)
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null)

  const loadApplications = () => {
    fetchUserApplications()
      .then((resp) => {
        setApplications(resp.data)
        setLoading(false)
      })
      .catch((err) => {
        console.error('Failed to load applications:', err)
        setLoading(false)
      })
  }

  useEffect(() => {
    loadApplications()

    // Establish Global Real-time WebSocket connection
    const token = localStorage.getItem('cobuild_token')
    if (!token) return

    const ws = new WebSocket(`ws://localhost:8000/api/v1/chat/ws/global?token=${token}`)
    
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === 'application_status' || data.type === 'application_withdrawn') {
          // Re-fetch applications instantly when status updates in backend
          loadApplications()
        }
      } catch (err) {
        console.error('WebSocket parsing error:', err)
      }
    }

    return () => {
      ws.close()
    }
  }, [])

  // Withdraw action
  const handleWithdraw = async (appId: number) => {
    try {
      await withdrawApplication(appId)
      loadApplications()
      setOpenDropdownId(null)
    } catch (err) {
      console.error('Failed to withdraw application:', err)
    }
  }

  // Count metrics
  const totalCount = applications.length
  const pendingCount = applications.filter((a) => a.status === 'pending').length
  const acceptedCount = applications.filter((a) => a.status === 'accepted').length
  const rejectedCount = applications.filter((a) => a.status === 'rejected').length
  const withdrawnCount = applications.filter((a) => a.status === 'withdrawn').length

  // Filter & Sort
  const filteredApps = applications.filter((a) => {
    if (activeTab === 'all') return true
    return a.status === activeTab
  })

  const sortedApps = filteredApps.slice().sort((a, b) => {
    const timeA = new Date(a.created_at).getTime()
    const timeB = new Date(b.created_at).getTime()
    return sortBy === 'recent' ? timeB - timeA : timeA - timeB
  })

  // Format relative applied dates
  const formatAppliedDate = (dateStr: string) => {
    const date = new Date(dateStr)
    const diffTime = Math.abs(new Date().getTime() - date.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffDays <= 1) return 'Applied today'
    if (diffDays === 2) return 'Applied yesterday'
    if (diffDays < 7) return `Applied ${diffDays - 1} days ago`
    if (diffDays < 14) return 'Applied 1 week ago'
    return `Applied ${Math.floor(diffDays / 7)} weeks ago`
  }

  // Color theme generator for card row icons
  const getAppRowTheme = (title: string) => {
    const t = title.toLowerCase()
    if (t.includes('code') || t.includes('review') || t.includes('ai')) {
      return {
        bg: 'bg-indigo-50 text-indigo-600',
        icon: (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
          </svg>
        )
      }
    }
    if (t.includes('eco') || t.includes('track') || t.includes('green')) {
      return {
        bg: 'bg-emerald-50 text-emerald-600',
        icon: (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l-.707.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
          </svg>
        )
      }
    }
    if (t.includes('study') || t.includes('buddy') || t.includes('education')) {
      return {
        bg: 'bg-amber-50 text-amber-600',
        icon: (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.168.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        )
      }
    }
    if (t.includes('connect') || t.includes('api') || t.includes('data')) {
      return {
        bg: 'bg-blue-50 text-blue-600',
        icon: (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
          </svg>
        )
      }
    }
    return {
      bg: 'bg-purple-50 text-purple-600',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      )
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Sidebar navigation */}
      <Sidebar />

      {/* Main applications dashboard */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0 sticky top-0 z-10">
          <div className="relative w-96">
            <svg className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search projects by name, tech stack, or keywords..."
              className="w-full bg-slate-50 border border-slate-100 rounded-2xl pl-12 pr-16 py-2.5 text-sm font-medium placeholder-slate-400 focus:outline-none focus:border-blue-300 focus:bg-white transition-all"
            />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-0.5 bg-slate-200/60 border border-slate-200/20 px-2 py-0.5 rounded-lg text-[10px] font-bold text-slate-500">
              <span>⌘</span>
              <span>K</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative p-2 text-slate-400 hover:text-slate-600 cursor-pointer transition-colors">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <div className="absolute top-2 right-2.5 h-2 w-2 bg-blue-600 rounded-full border border-white"></div>
            </div>
            <img
              src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80"
              alt="User"
              className="h-10 w-10 rounded-full object-cover ring-2 ring-slate-100"
            />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-8 bg-slate-50/50 space-y-8">
          {/* Header Title */}
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">My Applications</h1>
            <p className="mt-2 text-slate-400 text-sm font-medium">Track all projects you've applied to.</p>
          </div>

          {/* Filtering Tabs & Sort bar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-3 gap-4">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setActiveTab('all')}
                className={`px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-colors ${
                  activeTab === 'all'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                All ({totalCount})
              </button>
              <button
                onClick={() => setActiveTab('pending')}
                className={`px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-colors ${
                  activeTab === 'pending'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                Pending ({pendingCount})
              </button>
              <button
                onClick={() => setActiveTab('accepted')}
                className={`px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-colors ${
                  activeTab === 'accepted'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                Accepted ({acceptedCount})
              </button>
              <button
                onClick={() => setActiveTab('rejected')}
                className={`px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-colors ${
                  activeTab === 'rejected'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                Rejected ({rejectedCount})
              </button>
              <button
                onClick={() => setActiveTab('withdrawn')}
                className={`px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-colors ${
                  activeTab === 'withdrawn'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                Withdrawn ({withdrawnCount})
              </button>
            </div>

            {/* Sorting controls */}
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <span className="text-xs font-semibold text-slate-400">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'recent' | 'oldest')}
                className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500 transition-colors"
              >
                <option value="recent">Most Recent</option>
                <option value="oldest">Oldest</option>
              </select>
            </div>
          </div>

          {/* Metrics summary cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {/* Total */}
            <div className="bg-white rounded-3xl border border-slate-100 p-5 flex items-center gap-4 relative overflow-hidden group hover:shadow-md transition-shadow">
              <div className="h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <span className="text-2xl font-extrabold text-slate-900">{totalCount}</span>
                <p className="text-xs text-slate-400 font-semibold mt-1">Total Applications</p>
                <span className="text-[10px] text-blue-600 font-bold hover:underline cursor-pointer block mt-1" onClick={() => setActiveTab('all')}>View all</span>
              </div>
            </div>

            {/* Pending */}
            <div className="bg-white rounded-3xl border border-slate-100 p-5 flex items-center gap-4 relative overflow-hidden group hover:shadow-md transition-shadow">
              <div className="h-12 w-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <span className="text-2xl font-extrabold text-slate-900">{pendingCount}</span>
                <p className="text-xs text-slate-400 font-semibold mt-1">Pending</p>
                <span className="text-[10px] text-slate-400 font-bold block mt-1">Awaiting response</span>
              </div>
            </div>

            {/* Accepted */}
            <div className="bg-white rounded-3xl border border-slate-100 p-5 flex items-center gap-4 relative overflow-hidden group hover:shadow-md transition-shadow">
              <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <span className="text-2xl font-extrabold text-slate-900">{acceptedCount}</span>
                <p className="text-xs text-slate-400 font-semibold mt-1">Accepted</p>
                <span className="text-[10px] text-green-600 font-bold block mt-1">Great going!</span>
              </div>
            </div>

            {/* Rejected */}
            <div className="bg-white rounded-3xl border border-slate-100 p-5 flex items-center gap-4 relative overflow-hidden group hover:shadow-md transition-shadow">
              <div className="h-12 w-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <span className="text-2xl font-extrabold text-slate-900">{rejectedCount}</span>
                <p className="text-xs text-slate-400 font-semibold mt-1">Rejected</p>
                <span className="text-[10px] text-slate-400 font-bold block mt-1">Keep improving</span>
              </div>
            </div>

            {/* Withdrawn */}
            <div className="bg-white rounded-3xl border border-slate-100 p-5 flex items-center gap-4 relative overflow-hidden group hover:shadow-md transition-shadow">
              <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                </svg>
              </div>
              <div>
                <span className="text-2xl font-extrabold text-slate-900">{withdrawnCount}</span>
                <p className="text-xs text-slate-400 font-semibold mt-1">Withdrawn</p>
                <span className="text-[10px] text-slate-400 font-bold block mt-1">You withdrew</span>
              </div>
            </div>
          </div>

          {/* Applications list */}
          <div className="space-y-4">
            {loading ? (
              <div className="flex justify-center items-center py-20">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
              </div>
            ) : sortedApps.length > 0 ? (
              sortedApps.map((app) => {
                const theme = getAppRowTheme(app.project_title)
                return (
                  <div key={app.id} className="bg-white border border-slate-100 rounded-3xl p-6 flex flex-col md:flex-row md:items-center md:justify-between hover:shadow-md transition-all gap-4">
                    {/* Project and role details */}
                    <div className="flex items-center gap-4">
                      <div className={`h-12 w-12 rounded-2xl flex items-center justify-center text-lg shadow-sm font-bold ${theme.bg}`}>
                        {theme.icon}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-950 text-base">{app.project_title}</h3>
                        <p className="text-xs text-slate-500 font-medium mt-1 leading-normal">
                          {app.role_requested}
                        </p>
                        <p className="text-[11px] text-slate-400 font-medium mt-1 leading-normal">
                          {app.tech_stack.split(',').join(' • ')}
                        </p>
                      </div>
                    </div>

                    {/* Status details */}
                    <div className="flex items-center gap-6 justify-between md:justify-end">
                      <div className="text-left md:text-right">
                        <span
                          className={`inline-flex rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                            app.status === 'pending'
                              ? 'bg-amber-50 text-amber-600 border border-amber-100'
                              : app.status === 'accepted'
                              ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                              : app.status === 'rejected'
                              ? 'bg-rose-50 text-rose-600 border border-rose-100'
                              : 'bg-slate-50 text-slate-500 border border-slate-200'
                          }`}
                        >
                          {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                        </span>
                        <p className="text-[11px] font-medium text-slate-400 mt-2">
                          {formatAppliedDate(app.created_at)}
                        </p>
                      </div>

                      {/* Team Size */}
                      <div className="text-right shrink-0 hidden md:block">
                        <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Team Size</p>
                        <p className="text-sm font-extrabold text-slate-800 mt-1">{app.current_size} / {app.team_size}</p>
                      </div>

                      {/* Actions */}
                      <div className="relative">
                        {app.status === 'accepted' ? (
                          <Link
                            to={`/workspace/${app.project_id}`}
                            className="rounded-2xl border border-slate-200 bg-white px-5 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50/50 transition-colors"
                          >
                            Open Workspace
                          </Link>
                        ) : (
                          <button
                            onClick={() => {
                              if (app.status === 'rejected') {
                                setShowFeedbackModal(app)
                              } else {
                                navigate(`/projects`) // defaults
                              }
                            }}
                            className="rounded-2xl border border-slate-200 bg-white px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                          >
                            {app.status === 'rejected' ? 'View Feedback' : 'View Project'}
                          </button>
                        )}

                        {/* Dropdown triggers for extra context */}
                        <button
                          onClick={() => setOpenDropdownId(openDropdownId === app.id ? null : app.id)}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 ml-2 shrink-0 transition-colors text-slate-400 inline-flex items-center"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 5v.01M12 12v.01M12 19v.01" />
                          </svg>
                        </button>

                        {/* Actions Ellipsis Dropdown */}
                        {openDropdownId === app.id && (
                          <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-white border border-slate-100 shadow-lg p-2 z-10 space-y-1">
                            {app.status === 'pending' && (
                              <button
                                onClick={() => handleWithdraw(app.id)}
                                className="w-full text-left rounded-xl px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors flex items-center gap-2"
                              >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                Withdraw Application
                              </button>
                            )}
                            {app.status === 'accepted' && (
                              <Link
                                to={`/workspace/${app.project_id}`}
                                className="w-full text-left rounded-xl px-4 py-2 text-xs font-bold text-blue-600 hover:bg-blue-50 transition-colors flex items-center gap-2"
                              >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                                </svg>
                                Open Workspace
                              </Link>
                            )}
                            {app.status === 'rejected' && (
                              <button
                                onClick={() => {
                                  setShowFeedbackModal(app)
                                  setOpenDropdownId(null)
                                }}
                                className="w-full text-left rounded-xl px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
                              >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                </svg>
                                View Feedback
                              </button>
                            )}
                            <button
                              onClick={() => {
                                navigate(`/projects`)
                                setOpenDropdownId(null)
                              }}
                              className="w-full text-left rounded-xl px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50 transition-colors flex items-center gap-2"
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                              View Project Info
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="bg-white border border-slate-100 rounded-3xl p-16 text-center text-slate-400">
                <svg className="w-12 h-12 text-slate-300 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="mt-4 text-slate-500 font-semibold">No applications found in this tab.</p>
                <Link to="/projects" className="mt-3 text-xs font-bold text-blue-600 hover:underline inline-block">Explore and apply to projects</Link>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* View Feedback Modal */}
      {showFeedbackModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-100 rounded-3xl shadow-xl w-full max-w-md p-6 space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Application Feedback</h3>
              <button
                onClick={() => setShowFeedbackModal(null)}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="rounded-2xl bg-rose-50/50 border border-rose-100 p-4">
              <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wide">Feedback for {showFeedbackModal.project_title}</span>
              <p className="text-xs text-slate-700 font-medium mt-2 leading-relaxed whitespace-pre-wrap">
                {showFeedbackModal.feedback || "The project owner did not leave any feedback comments."}
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowFeedbackModal(null)}
                className="rounded-2xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
