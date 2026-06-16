import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchDashboardData, auth } from '../api/api'
import Sidebar from '../components/Sidebar'

interface DashboardData {
  user: {
    id: number
    full_name: string
    avatar_url: string | null
    email: string
  }
  metrics: {
    active_projects: number
    applications_sent: number
    team_invites: number
    profile_views: number
  }
  active_projects: Array<{
    id: number
    title: string
    description: string
    role: 'Lead' | 'Collaborator' | 'Invited'
    status: string
    team_size: number
    current_size: number
    avatars: string[]
    extra_avatars: number
  }>
  recent_applications: Array<{
    id: number
    project_title: string
    role_requested: string
    status: string
    created_at: string
  }>
  team_activity: Array<{
    id: number
    title: string
    message: string
    category: string
    created_at: string
  }>
  recommendations: Array<{
    id: number
    title: string
    tech_stack: string[]
    looking_for: string
    current_size: number
    team_size: number
  }>
  reliability_percentage: number
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
      .then((resp) => {
        setData(resp.data)
        setLoading(false)
      })
      .catch((err) => {
        console.error('Failed to load dashboard data:', err)
        setLoading(false)
      })
  }, [])

  const handleLogout = () => {
    auth.logout()
    navigate('/')
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-sky-500 border-t-transparent mx-auto"></div>
          <p className="mt-4 text-slate-400">Loading your workspace...</p>
        </div>
      </div>
    )
  }

  const user = data?.user || {
    full_name: 'Anantha Kashyap',
    avatar_url: null,
    email: 'anantha@example.com'
  }
  const metrics = data?.metrics || {
    active_projects: 0,
    applications_sent: 0,
    team_invites: 0,
    profile_views: 0
  }
  const activeProjects = data?.active_projects || []
  const recentApps = data?.recent_applications || []
  const teamActivity = data?.team_activity || []
  const recommendations = data?.recommendations || []
  const reliabilityScore = data?.reliability_percentage ?? 92

  // Default avatars to match the screenshot if backend lists are empty or mock
  const fallbackAvatars = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&h=100&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&h=100&q=80',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&h=100&q=80',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=100&h=100&q=80'
  ]

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <Sidebar />

      {/* Main Workspace Frame */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* 2. Header */}
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0 sticky top-0 z-10">
          {/* Search bar */}
          <div className="relative w-96">
            <svg className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search projects, skills, people..."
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
              <Link to="/projects?create=true" className="flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-500/10 hover:bg-blue-500 hover:shadow-blue-500/25 transition-all">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Create Project
              </Link>
              <Link to="/candidates" className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors">
                <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                Find People
              </Link>
            </div>

            {/* Notification & Avatar */}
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

        {/* Workspace Content Panel */}
        <main className="flex-1 overflow-y-auto p-8 space-y-8 bg-slate-50/50">
          {/* Greeting Section */}
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Good morning, {user.full_name.split(' ')[0]}! 👋</h1>
            <p className="mt-2 text-slate-400 text-sm font-medium">Here's what's happening with your projects today.</p>
          </div>

          {/* Main Grid: Left Side (Wide), Right Side (Narrow) */}
          <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-8">
            {/* Left Column Widgets */}
            <div className="space-y-8">
              {/* Active Projects Widget */}
              <div className="bg-white rounded-3xl border border-slate-100 p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900">Active Projects</h3>
                  <Link to="/projects" className="text-sm font-semibold text-blue-600 hover:text-blue-500">View all</Link>
                </div>

                <div className="divide-y divide-slate-100">
                  {activeProjects.length > 0 ? (
                    activeProjects.map((proj) => (
                      <Link to={`/workspace/${proj.id}`} key={proj.id} className="flex items-center justify-between py-4 group cursor-pointer first:pt-0 last:pb-0">
                        <div className="flex items-center gap-4">
                          <div className={`h-12 w-12 rounded-2xl flex items-center justify-center text-white font-bold text-base shadow-sm ${
                            proj.title.includes('AI') ? 'bg-indigo-600' :
                            proj.title.includes('Startup') ? 'bg-emerald-600' : 'bg-slate-700'
                          }`}>
                            {proj.title.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{proj.title}</span>
                              <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                                proj.role === 'Lead' ? 'bg-blue-50 text-blue-600' :
                                proj.role === 'Collaborator' ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-500'
                              }`}>{proj.role}</span>
                            </div>
                            <p className="text-xs text-slate-400 font-medium mt-1 leading-normal">{proj.description}</p>
                            
                            {/* Avatars */}
                            <div className="flex items-center gap-1.5 mt-3">
                              <div className="flex -space-x-2">
                                {(proj.avatars.length > 0 ? proj.avatars : fallbackAvatars).slice(0, 4).map((avatar, idx) => (
                                  <img key={idx} src={avatar} alt="Member" className="h-6 w-6 rounded-full object-cover border-2 border-white ring-1 ring-slate-100" />
                                ))}
                              </div>
                              {proj.extra_avatars > 0 && (
                                <span className="text-[10px] font-bold text-slate-400 ml-1">+{proj.extra_avatars}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                              proj.status === 'In Progress' ? 'bg-green-50 text-green-600' : 'bg-purple-50 text-purple-600'
                            }`}>{proj.status}</span>
                            <p className="text-[11px] font-medium text-slate-400 mt-1.5">Team size {proj.team_size}</p>
                          </div>
                          <svg className="w-5 h-5 text-slate-400 group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="text-center py-12 text-slate-400 border border-dashed border-slate-200 rounded-3xl">
                      <p className="font-semibold text-sm">No active projects found.</p>
                      <Link to="/projects" className="text-xs text-blue-600 hover:underline mt-2 inline-block font-semibold">Explore Projects</Link>
                    </div>
                  )}
                </div>
              </div>

              {/* Recent Applications Widget */}
              <div className="bg-white rounded-3xl border border-slate-100 p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900">Recent Applications</h3>
                  <div className="text-sm font-semibold text-blue-600 hover:text-blue-500 cursor-pointer">View all</div>
                </div>

                <div className="divide-y divide-slate-100">
                  {recentApps.length > 0 ? (
                    recentApps.map((app) => (
                      <div key={app.id} className="flex items-center justify-between py-4 group cursor-pointer first:pt-0 last:pb-0">
                        <div className="flex items-center gap-4">
                          <div className="h-10 w-10 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-500">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                            </svg>
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors text-sm">{app.role_requested}</span>
                            <p className="text-xs text-slate-400 font-medium mt-1 leading-normal">{app.project_title}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            app.status === 'Pending' ? 'bg-amber-50 text-amber-500' :
                            app.status === 'Accepted' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
                          }`}>{app.status}</span>
                          <span className="text-[11px] text-slate-400 font-medium">Applied 2d ago</span>
                          <svg className="w-5 h-5 text-slate-400 group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-10 text-slate-400 border border-dashed border-slate-200 rounded-3xl">
                      <p className="font-semibold text-xs">No recent applications.</p>
                      <Link to="/projects" className="text-xs text-blue-600 hover:underline mt-1.5 inline-block font-semibold">Explore and Apply</Link>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column Widgets */}
            <div className="space-y-8">
              {/* Team Activity Widget */}
              <div className="bg-white rounded-3xl border border-slate-100 p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900">Team Activity</h3>
                  <div className="text-sm font-semibold text-blue-600 hover:text-blue-500 cursor-pointer">View all</div>
                </div>

                <div className="space-y-5">
                  {teamActivity.length > 0 ? (
                    teamActivity.map((act) => (
                      <div key={act.id} className="flex gap-4">
                        <img
                          src={fallbackAvatars[act.id % 4]}
                          alt="User"
                          className="h-8 w-8 rounded-full object-cover shrink-0 ring-1 ring-slate-100"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-800 leading-normal">
                            <span className="text-slate-900 font-bold">{act.title}</span> {act.message}
                          </p>
                          <span className="text-[10px] text-slate-400 font-medium mt-1 block">1h ago</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-slate-400">
                      <p className="font-semibold text-xs">No recent activity.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Recommended For You Widget */}
              <div className="bg-white rounded-3xl border border-slate-100 p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold text-slate-900">Recommended for you</h3>
                  <div className="text-xs font-bold text-blue-600 hover:text-blue-500 cursor-pointer">View all</div>
                </div>

                <div className="space-y-4">
                  {recommendations.length > 0 ? (
                    recommendations.map((rec) => (
                      <div key={rec.id} className="border border-slate-100 rounded-2xl p-4 flex items-center justify-between group cursor-pointer hover:border-slate-200 transition-colors">
                        <div className="flex items-start gap-4">
                          <div className={`h-10 w-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm ${
                            rec.title.includes('Crypto') ? 'bg-purple-600' : 'bg-amber-500'
                          }`}>
                            {rec.title.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 text-sm group-hover:text-blue-600 transition-colors block">{rec.title}</span>
                            <span className="text-[11px] text-slate-400 font-medium mt-0.5 block">Looking for {rec.looking_for}</span>
                            
                            {/* Skills Tags */}
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {rec.tech_stack.map((tag) => (
                                <span key={tag} className="bg-slate-50 border border-slate-100 rounded-lg px-2 py-0.5 text-[9px] font-bold text-slate-500 uppercase tracking-wide">{tag}</span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <span className="text-xs font-bold text-slate-800">{rec.current_size} / {rec.team_size}</span>
                            <p className="text-[9px] text-slate-400 font-medium mt-0.5">Team size</p>
                          </div>
                          <svg className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-slate-400">
                      <p className="font-semibold text-xs">No project recommendations.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
