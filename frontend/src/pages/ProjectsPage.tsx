import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  fetchProjects,
  createProject,
  fetchDashboardData,
  auth,
  updateProject,
  deleteProject
} from '../api/api'
import Sidebar from '../components/Sidebar'

interface Project {
  id: number
  title: string
  description: string
  problem_statement: string
  tech_stack: string
  required_roles: string
  team_size: number
  project_type: string
  status: string
  lead_id: number | null
  created_at: string
  lead_name: string | null
  lead_avatar: string | null
  lead_reliability: number | null
  current_size: number | null
  applications_open: boolean | null
  progress: number | null
}

const CATEGORIES = [
  'All',
  'Hackathon',
  'Startup',
  'Open Source',
  'Side Project',
  'AI/ML',
  'Web Development',
  'Mobile'
]

const getProjectTheme = (title: string, techStack: string) => {
  const t = title.toLowerCase()
  const s = techStack.toLowerCase()
  if (t.includes('ai') || t.includes('intelligence') || t.includes('ml') || t.includes('learning') || s.includes('ai') || s.includes('ml') || s.includes('openai')) {
    return {
      bg: 'bg-purple-50 text-purple-600',
      iconBg: 'bg-purple-100 text-purple-600',
      iconBorder: 'border-purple-200',
      badgeBg: 'bg-purple-50 text-purple-600',
      progressBarColor: 'bg-blue-600',
      icon: (
        <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
      )
    }
  }
  if (t.includes('cart') || t.includes('shop') || t.includes('market') || t.includes('commerce') || s.includes('stripe') || s.includes('commerce') || s.includes('mongodb')) {
    return {
      bg: 'bg-emerald-50 text-emerald-600',
      iconBg: 'bg-emerald-100 text-emerald-600',
      iconBorder: 'border-emerald-200',
      badgeBg: 'bg-emerald-50 text-emerald-600',
      progressBarColor: 'bg-green-600',
      icon: (
        <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      )
    }
  }
  if (t.includes('health') || t.includes('fit') || t.includes('doc') || t.includes('med') || t.includes('care') || s.includes('health')) {
    return {
      bg: 'bg-pink-50 text-pink-600',
      iconBg: 'bg-pink-100 text-pink-600',
      iconBorder: 'border-pink-200',
      badgeBg: 'bg-pink-50 text-pink-600',
      progressBarColor: 'bg-pink-600',
      icon: (
        <svg className="w-5 h-5 text-pink-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      )
    }
  }
  if (t.includes('code') || t.includes('dev') || t.includes('api') || t.includes('tool') || t.includes('program') || s.includes('git') || s.includes('api') || t.includes('dashboard') || t.includes('data')) {
    return {
      bg: 'bg-amber-50 text-amber-600',
      iconBg: 'bg-amber-100 text-amber-600',
      iconBorder: 'border-amber-200',
      badgeBg: 'bg-amber-50 text-amber-600',
      progressBarColor: 'bg-orange-500',
      icon: (
        <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
        </svg>
      )
    }
  }
  return {
    bg: 'bg-blue-50 text-blue-600',
    iconBg: 'bg-blue-100 text-blue-600',
    iconBorder: 'border-blue-200',
    badgeBg: 'bg-blue-50 text-blue-600',
    progressBarColor: 'bg-blue-600',
    icon: (
      <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    )
  }
}

export default function ProjectsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isMyProjects = searchParams.get('filter') === 'my'

  const [projects, setProjects] = useState<Project[]>([])
  const [currentUser, setCurrentUser] = useState<{ id: number; full_name: string; avatar_url: string | null } | null>(null)
  const [reliabilityScore, setReliabilityScore] = useState<number>(96)
  const [loading, setLoading] = useState(true)

  // Filter and search states (Explore Page)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [sortBy, setSortBy] = useState('newest')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [showFiltersPanel, setShowFiltersPanel] = useState(false)

  // Tab and menu states (My Projects Page)
  const [activeTab, setActiveTab] = useState<'active' | 'completed' | 'archived'>('active')
  const [openMenuProjectId, setOpenMenuProjectId] = useState<number | null>(null)

  // Creation modal states
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newProject, setNewProject] = useState({
    title: '',
    description: '',
    problem_statement: '',
    tech_stack: '',
    required_roles: '',
    team_size: 4,
    project_type: 'Startup'
  })

  // Load baseline profile / dashboard aggregated stats (for left sidebar)
  useEffect(() => {
    fetchDashboardData()
      .then((resp) => {
        if (resp.data.user) {
          setCurrentUser(resp.data.user)
        }
        if (resp.data.reliability_percentage !== undefined) {
          setReliabilityScore(resp.data.reliability_percentage)
        }
      })
      .catch((err) => console.error('Failed to load profile widget:', err))
  }, [])

  // Load projects based on active view and selected filters
  const loadProjects = (cat: string, q: string, sort: string) => {
    const params: any = {}
    if (isMyProjects) {
      params.filter = 'my'
    } else {
      if (cat && cat !== 'All') {
        params.project_type = cat
      }
      if (q) {
        params.search = q
      }
      if (sort) {
        params.sort_by = sort
      }
    }
    
    setLoading(true)
    fetchProjects(params)
      .then((resp) => {
        setProjects(resp.data)
        setLoading(false)
      })
      .catch((err) => {
        console.error('Failed to fetch projects:', err)
        setLoading(false)
      })
  }

  // Trigger load on filter change or view path change
  useEffect(() => {
    loadProjects(selectedCategory, searchQuery, sortBy)
  }, [selectedCategory, sortBy, isMyProjects])

  const handleSearchKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      loadProjects(selectedCategory, searchQuery, sortBy)
    }
  }

  const handleLogout = () => {
    auth.logout()
    navigate('/')
  }

  const handleCreateProject = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    try {
      await createProject(newProject)
      setShowCreateModal(false)
      setNewProject({
        title: '',
        description: '',
        problem_statement: '',
        tech_stack: '',
        required_roles: '',
        team_size: 4,
        project_type: 'Startup'
      })
      loadProjects(selectedCategory, searchQuery, sortBy)
    } catch (err) {
      console.error('Failed to create project:', err)
    }
  }

  // Project Owner Management Actions
  const handleToggleApplications = async (proj: Project) => {
    try {
      const nextOpen = !(proj.applications_open ?? true)
      await updateProject(proj.id, { applications_open: nextOpen })
      setOpenMenuProjectId(null)
      loadProjects(selectedCategory, searchQuery, sortBy)
    } catch (err) {
      console.error('Failed to toggle applications status:', err)
    }
  }

  const handleToggleCompleted = async (proj: Project) => {
    try {
      const isCompleted = proj.status === 'completed'
      await updateProject(proj.id, {
        status: isCompleted ? 'active' : 'completed',
        progress: isCompleted ? 45 : 100
      })
      setOpenMenuProjectId(null)
      loadProjects(selectedCategory, searchQuery, sortBy)
    } catch (err) {
      console.error('Failed to toggle completed status:', err)
    }
  }

  const handleArchiveProject = async (proj: Project) => {
    try {
      await updateProject(proj.id, { status: 'archived' })
      setOpenMenuProjectId(null)
      loadProjects(selectedCategory, searchQuery, sortBy)
    } catch (err) {
      console.error('Failed to archive project:', err)
    }
  }

  const handleDeleteProject = async (proj: Project) => {
    if (!window.confirm(`Are you sure you want to permanently delete the project "${proj.title}"?`)) {
      return
    }
    try {
      await deleteProject(proj.id)
      setOpenMenuProjectId(null)
      loadProjects(selectedCategory, searchQuery, sortBy)
    } catch (err) {
      console.error('Failed to delete project:', err)
    }
  }

  const user = currentUser || {
    id: 1,
    full_name: 'Anantha Kashyap',
    avatar_url: null
  }

  // Filter projects by subtabs for My Projects view
  const myActiveProjects = projects.filter(p => p.status !== 'completed' && p.status !== 'archived')
  const myCompletedProjects = projects.filter(p => p.status === 'completed')
  const myArchivedProjects = projects.filter(p => p.status === 'archived')

  const displayedMyProjects = 
    activeTab === 'active' ? myActiveProjects :
    activeTab === 'completed' ? myCompletedProjects : myArchivedProjects

  // Default avatars matching dashboard lists
  const fallbackAvatars = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&h=100&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&h=100&q=80',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&h=100&q=80'
  ]

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <Sidebar />

      {/* Main Workspace Frame */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* 2. Header */}
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0 sticky top-0 z-10">
          {/* Top Search bar */}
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

          {/* Header Actions */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-500/10 hover:bg-blue-500 hover:shadow-blue-500/25 transition-all"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Create Project
              </button>
              <Link to="/candidates" className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors">
                <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                Find People
              </Link>
            </div>

            {/* Notification & Message bells */}
            <div className="flex items-center gap-4 border-l border-slate-200 pl-6">
              <div className="relative p-2 text-slate-400 hover:text-slate-600 cursor-pointer transition-colors">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <div className="absolute top-2 right-2.5 h-2 w-2 bg-blue-600 rounded-full border border-white"></div>
              </div>
              <img
                src={user.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80'}
                alt={user.full_name}
                className="h-10 w-10 rounded-full object-cover ring-2 ring-slate-100"
              />
            </div>
          </div>
        </header>

        {/* ----------------- MY PROJECTS VIEW ----------------- */}
        {isMyProjects ? (
          <main className="flex-1 overflow-y-auto p-8 space-y-8 bg-slate-50/50 relative">
            {/* Backdrop target to close dropdown menus */}
            {openMenuProjectId !== null && (
              <div className="fixed inset-0 z-20" onClick={() => setOpenMenuProjectId(null)}></div>
            )}

            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">My Projects</h1>
                <p className="mt-2 text-slate-400 text-sm font-medium">Manage and track all your projects in one place.</p>
              </div>
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-500/10 hover:bg-blue-500 hover:shadow-blue-500/25 transition-all"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Create Project
              </button>
            </div>

            {/* My Projects Navigation Tabs */}
            <div className="flex border-b border-slate-200">
              <button
                onClick={() => { setActiveTab('active'); setOpenMenuProjectId(null); }}
                className={`pb-4 px-4 text-sm font-bold border-b-2 transition-all ${
                  activeTab === 'active' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Active ({myActiveProjects.length})
              </button>
              <button
                onClick={() => { setActiveTab('completed'); setOpenMenuProjectId(null); }}
                className={`pb-4 px-4 text-sm font-bold border-b-2 transition-all ${
                  activeTab === 'completed' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Completed ({myCompletedProjects.length})
              </button>
              <button
                onClick={() => { setActiveTab('archived'); setOpenMenuProjectId(null); }}
                className={`pb-4 px-4 text-sm font-bold border-b-2 transition-all ${
                  activeTab === 'archived' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Archived ({myArchivedProjects.length})
              </button>
            </div>

            {/* Projects Rows List */}
            {loading ? (
              <div className="py-20 flex justify-center items-center">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
              </div>
            ) : displayedMyProjects.length > 0 ? (
              <div className="space-y-4">
                {displayedMyProjects.map((proj) => {
                  const theme = getProjectTheme(proj.title, proj.tech_stack)
                  const currentSize = proj.current_size ?? 1
                  const maxTeamSize = proj.team_size
                  const isLead = proj.lead_id === user.id
                  const progressVal = proj.progress ?? 0
                  
                  // Status Badge Logic matching mockup
                  let badgeText = "In Progress"
                  let badgeColor = "bg-amber-50 text-amber-600 border-amber-100"
                  if (proj.status === 'completed') {
                    badgeText = "Completed"
                    badgeColor = "bg-emerald-50 text-emerald-600 border-emerald-100"
                  } else if (proj.status === 'archived') {
                    badgeText = "Archived"
                    badgeColor = "bg-slate-100 text-slate-500 border-slate-200"
                  } else {
                    const isOpen = proj.applications_open ?? true
                    if (isOpen && currentSize < maxTeamSize) {
                      badgeText = "Recruiting"
                      badgeColor = "bg-purple-50 text-purple-600 border-purple-100"
                    } else if (!isOpen && currentSize < maxTeamSize) {
                      badgeText = "Active"
                      badgeColor = "bg-green-50 text-green-600 border-green-100"
                    } else {
                      badgeText = "In Progress"
                      badgeColor = "bg-amber-50 text-amber-600 border-amber-100"
                    }
                  }

                  return (
                    <div
                      key={proj.id}
                      className="bg-white rounded-3xl border border-slate-100 p-6 flex items-center justify-between hover:border-slate-200 hover:shadow-lg hover:shadow-slate-100/40 transition-all duration-300 relative group"
                    >
                      {/* Left: Icon, Title, Description, Tech Stack */}
                      <div className="flex items-start gap-4 flex-1 max-w-[40%]">
                        <div className={`h-11 w-11 rounded-2xl flex items-center justify-center border shrink-0 ${theme.iconBg} ${theme.iconBorder}`}>
                          {theme.icon}
                        </div>
                        <div>
                          <span className="font-extrabold text-slate-900 text-sm tracking-tight leading-tight block">
                            {proj.title}
                          </span>
                          <p className="text-xs text-slate-400 font-medium mt-1 leading-normal line-clamp-2">
                            {proj.description}
                          </p>
                          <div className="flex flex-wrap gap-1 mt-3">
                            {proj.tech_stack.split(',').slice(0, 4).map(tag => (
                              <span key={tag} className="bg-slate-50 border border-slate-100 rounded-lg px-2 py-0.5 text-[9px] font-bold text-slate-400 uppercase tracking-wide">
                                {tag.trim()}
                              </span>
                            ))}
                            {proj.tech_stack.split(',').length > 4 && (
                              <span className="bg-slate-50 border border-slate-100 rounded-lg px-2 py-0.5 text-[9px] font-bold text-slate-400">
                                +{proj.tech_stack.split(',').length - 4}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Middle: Team size ratio & members */}
                      <div className="w-[15%]">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">Team</span>
                        <div className="text-xs font-bold text-slate-800 mb-2">
                          {currentSize} / {maxTeamSize}
                        </div>
                        <div className="flex -space-x-2">
                          {fallbackAvatars.slice(0, Math.min(currentSize, 3)).map((avatar, i) => (
                            <img key={i} src={avatar} className="h-6 w-6 rounded-full object-cover border border-white" alt="avatar" />
                          ))}
                          {currentSize > 3 && (
                            <span className="h-6 w-6 rounded-full bg-slate-100 border border-white text-[9px] font-bold text-slate-500 flex items-center justify-center">
                              +{currentSize - 3}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Middle: Progress Bar */}
                      <div className="w-[20%] pr-6">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Progress</span>
                          <span className="text-xs font-bold text-slate-800">{progressVal}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full ${theme.progressBarColor} rounded-full transition-all duration-500`} style={{ width: `${progressVal}%` }}></div>
                        </div>
                      </div>

                      {/* Right: Updated time, Status, and Options */}
                      <div className="flex items-center gap-6 shrink-0 text-right">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">Updated</span>
                          <div className="text-xs font-bold text-slate-800 mb-2">2h ago</div>
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border tracking-wide uppercase ${badgeColor}`}>
                            {badgeText}
                          </span>
                        </div>

                        {/* Dropdown Options ellipsis button */}
                        {isLead && (
                          <div className="relative">
                            <button
                              onClick={() => setOpenMenuProjectId(openMenuProjectId === proj.id ? null : proj.id)}
                              className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors z-30 relative"
                              title="Project management options"
                            >
                              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                              </svg>
                            </button>

                            {/* Dropdown actions box */}
                            {openMenuProjectId === proj.id && (
                              <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-100 rounded-2xl shadow-xl py-2 text-left z-30 animate-fadeIn">
                                <button
                                  onClick={() => handleToggleApplications(proj)}
                                  className="w-full px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
                                >
                                  <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                                  </svg>
                                  {proj.applications_open ? 'Close applications' : 'Open applications'}
                                </button>
                                <button
                                  onClick={() => handleToggleCompleted(proj)}
                                  className="w-full px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
                                >
                                  <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                  {proj.status === 'completed' ? 'Unmark completed' : 'Mark completed'}
                                </button>
                                <button
                                  onClick={() => handleArchiveProject(proj)}
                                  className="w-full px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
                                >
                                  <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                                  </svg>
                                  Archive project
                                </button>
                                <div className="border-t border-slate-50 my-1"></div>
                                <button
                                  onClick={() => handleDeleteProject(proj)}
                                  className="w-full px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2"
                                >
                                  <svg className="w-4 h-4 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                  Delete project
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              /* Group Subtab Empty State layout */
              <div className="bg-white border border-slate-100 rounded-3xl p-16 text-center space-y-4 shadow-sm max-w-xl mx-auto">
                <div className="h-16 w-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto text-blue-600">
                  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-slate-900">No {activeTab} projects</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  There are no projects currently categorized as {activeTab} in your workspace. Build or update a project workspace to track its status!
                </p>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="rounded-2xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-md hover:bg-blue-500 transition-colors inline-block"
                >
                  Create a new project
                </button>
              </div>
            )}

            {/* Bottom inline create workspace invitation banner */}
            <div className="bg-white border border-slate-100 rounded-3xl p-8 text-center border-dashed flex flex-col items-center justify-center space-y-3 cursor-pointer hover:border-slate-300 hover:bg-slate-50/20 transition-all" onClick={() => setShowCreateModal(true)}>
              <div className="h-10 w-10 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 bg-white">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-slate-800">Create a new project</h4>
              <p className="text-xs text-slate-400 leading-normal">Start a new collaboration and build something amazing.</p>
            </div>
          </main>
        ) : (
          /* ----------------- EXPLORE PROJECTS VIEW (REST OF PAGE) ----------------- */
          <main className="flex-1 overflow-y-auto p-8 space-y-8 bg-slate-50/50">
            {/* Greeting Section */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Explore Projects</h1>
                <p className="mt-2 text-slate-400 text-sm font-medium">Discover exciting projects and build something amazing together.</p>
              </div>
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-500/10 hover:bg-blue-500 hover:shadow-blue-500/25 transition-all"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Create Project
              </button>
            </div>

            {/* Filtering Control Bar */}
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="relative flex-1">
                  <svg className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleSearchKeyPress}
                    placeholder="Search projects by skills, technologies, or keywords..."
                    className="w-full bg-white border border-slate-200 rounded-2xl pl-12 pr-4 py-3 text-sm font-medium placeholder-slate-400 focus:outline-none focus:border-blue-400 transition-all shadow-sm"
                  />
                </div>

                <button
                  onClick={() => setShowFiltersPanel(!showFiltersPanel)}
                  className={`flex items-center gap-2 px-5 py-3 border rounded-2xl text-sm font-bold shadow-sm transition-all ${
                    showFiltersPanel ? 'border-blue-500 bg-blue-50 text-blue-600' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                  </svg>
                  Filters
                </button>
              </div>

              {/* Quick Filters Pill Bar */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 text-xs font-semibold rounded-full border transition-all ${
                      selectedCategory === cat
                        ? 'bg-blue-600 border-blue-600 text-white shadow-sm shadow-blue-500/10'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
                <div className="relative group">
                  <button className="px-4 py-2 text-xs font-semibold rounded-full border bg-white border-slate-200 text-slate-600 hover:border-slate-300 flex items-center gap-1.5">
                    More
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Advanced Filters Panel Details */}
              {showFiltersPanel && (
                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4 animate-fadeIn">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Sorting Order</label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-400"
                    >
                      <option value="newest">Newest First</option>
                      <option value="oldest">Oldest First</option>
                      <option value="most_members">Most Members</option>
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button
                      onClick={() => {
                        setSearchQuery('')
                        setSelectedCategory('All')
                        setSortBy('newest')
                      }}
                      className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
                    >
                      Clear Filters
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* All Projects Section Header */}
            <div className="flex items-center justify-between pt-4">
              <h2 className="text-xl font-bold text-slate-900">All Projects</h2>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-2xl text-xs font-bold text-slate-700 shadow-sm">
                  <span className="text-slate-400 font-semibold">Sort by:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-transparent font-bold focus:outline-none cursor-pointer"
                  >
                    <option value="newest">Newest</option>
                    <option value="oldest">Oldest</option>
                    <option value="most_members">Most Members</option>
                  </select>
                </div>

                <div className="flex items-center bg-white border border-slate-200 rounded-2xl p-1 shadow-sm">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-xl transition-all ${
                      viewMode === 'grid' ? 'bg-blue-50 text-blue-600' : 'text-slate-400 hover:text-slate-600'
                    }`}
                    title="Grid View"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-4zM14 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2v-4z" />
                  </svg>
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 rounded-xl transition-all ${
                      viewMode === 'list' ? 'bg-blue-50 text-blue-600' : 'text-slate-400 hover:text-slate-600'
                    }`}
                    title="List View"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="py-20 flex justify-center items-center">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
              </div>
            ) : projects.length > 0 ? (
              <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6' : 'space-y-4'}>
                {projects.map((proj) => {
                  const theme = getProjectTheme(proj.title, proj.tech_stack)
                  const currentSize = proj.current_size ?? 1
                  const maxTeamSize = proj.team_size
                  const isRecruiting = currentSize < maxTeamSize && (proj.applications_open ?? true)

                  return (
                    <Link
                      to={`/workspace/${proj.id}`}
                      key={proj.id}
                      className={`bg-white rounded-3xl border border-slate-100 p-6 flex flex-col justify-between hover:border-slate-200 hover:shadow-lg hover:shadow-slate-100/40 transition-all duration-300 group cursor-pointer ${
                        viewMode === 'list' ? 'flex-row items-center gap-6' : ''
                      }`}
                    >
                      <div className={`space-y-4 ${viewMode === 'list' ? 'flex-1 space-y-2' : ''}`}>
                        <div className="flex items-start gap-4">
                          <div className={`h-11 w-11 rounded-2xl flex items-center justify-center border shrink-0 ${theme.iconBg} ${theme.iconBorder}`}>
                            {theme.icon}
                          </div>
                          <div>
                            <span className="font-extrabold text-slate-900 text-sm tracking-tight group-hover:text-blue-600 transition-colors block leading-tight">
                              {proj.title}
                            </span>
                            <p className="text-xs text-slate-400 font-medium mt-1.5 leading-relaxed line-clamp-2">
                              {proj.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-2">
                          {proj.tech_stack.split(',').map((tag) => (
                            <span
                              key={tag.trim()}
                              className="bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1 text-[9px] font-bold text-slate-500 uppercase tracking-wide"
                            >
                              {tag.trim()}
                            </span>
                          ))}
                        </div>

                        <div className="flex items-center gap-3 pt-3 border-t border-slate-100 mt-4">
                          <img
                            src={proj.lead_avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&h=100&q=80'}
                            alt={proj.lead_name || 'Lead'}
                            className="h-8 w-8 rounded-full object-cover ring-2 ring-slate-50"
                          />
                          <div>
                            <p className="text-[11px] font-bold text-slate-800 leading-tight">
                              {proj.lead_name || 'Anantha Kashyap'}
                            </p>
                            <p className="text-[9px] text-slate-400 font-semibold mt-0.5">
                              Reliability {proj.lead_reliability || 96}%
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className={`flex items-center justify-between pt-4 border-t border-slate-50 mt-4 ${
                        viewMode === 'list' ? 'shrink-0 pt-0 mt-0 border-t-0 flex-col items-end gap-3 text-right' : ''
                      }`}>
                        <div>
                          <span className="text-xs font-extrabold text-slate-800">
                            {currentSize}/{maxTeamSize} Members
                          </span>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-[10px] font-bold tracking-wide ${
                          isRecruiting ? theme.badgeBg : 'bg-blue-50 text-blue-600'
                        }`}>
                          {isRecruiting ? 'Recruiting' : 'Active'}
                        </span>
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <div className="bg-white border border-slate-100 rounded-3xl p-16 text-center space-y-4 shadow-sm max-w-xl mx-auto">
                <div className="h-16 w-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto text-blue-600">
                  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.5 12h-15m0 0l3-3m-3 3l3 3" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-slate-900">No projects found</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  There are no active projects matching your selected category or search filters. Create a new collaboration project to get started!
                </p>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="rounded-2xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-md hover:bg-blue-500 transition-colors inline-block"
                >
                  Create Project
                </button>
              </div>
            )}
          </main>
        )}
      </div>

      {/* 3. Create Project Modal Overlay */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-100 max-w-lg w-full max-h-[90vh] overflow-y-auto p-8 shadow-2xl relative space-y-6">
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute right-6 top-6 text-slate-400 hover:text-slate-600"
              title="Close modal"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Create a project</h2>
              <p className="text-slate-400 text-xs font-medium mt-1">Start a new collaboration workspace and recruit builders.</p>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Project Title</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. AI Code Reviewer"
                  value={newProject.title}
                  onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm placeholder-slate-400 focus:outline-none focus:border-blue-400 focus:bg-white transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Short Description</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Briefly summarize what you are building..."
                  value={newProject.description}
                  onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm placeholder-slate-400 focus:outline-none focus:border-blue-400 focus:bg-white transition-all resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Problem Statement</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Explain the problem this project resolves..."
                  value={newProject.problem_statement}
                  onChange={(e) => setNewProject({ ...newProject, problem_statement: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm placeholder-slate-400 focus:outline-none focus:border-blue-400 focus:bg-white transition-all resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Tech Stack (comma separated)</label>
                  <input
                    required
                    type="text"
                    placeholder="React, Python, FastAPI"
                    value={newProject.tech_stack}
                    onChange={(e) => setNewProject({ ...newProject, tech_stack: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm placeholder-slate-400 focus:outline-none focus:border-blue-400 focus:bg-white transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Required Roles</label>
                  <input
                    required
                    type="text"
                    placeholder="Backend Dev, UI/UX"
                    value={newProject.required_roles}
                    onChange={(e) => setNewProject({ ...newProject, required_roles: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm placeholder-slate-400 focus:outline-none focus:border-blue-400 focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Max Team Size</label>
                  <input
                    required
                    type="number"
                    min={2}
                    max={20}
                    value={newProject.team_size}
                    onChange={(e) => setNewProject({ ...newProject, team_size: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-400 focus:bg-white transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Project Type</label>
                  <select
                    value={newProject.project_type}
                    onChange={(e) => setNewProject({ ...newProject, project_type: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 focus:outline-none focus:border-blue-400 focus:bg-white transition-all cursor-pointer"
                  >
                    <option>Hackathon</option>
                    <option>Startup</option>
                    <option>Open Source</option>
                    <option>Side Project</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-2xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-2xl transition-colors shadow-md shadow-blue-500/10"
                >
                  Create workspace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
