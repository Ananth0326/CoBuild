import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { fetchDashboardData } from '../api/api'

interface NavItem {
  label: string
  to: string
  icon: any
  badge?: number
}

interface SidebarData {
  user: {
    id: number
    full_name: string
    avatar_url: string | null
    email: string
  }
  reliability_percentage: number
  active_projects?: Array<{ id: number }>
}

export default function Sidebar() {
  const location = useLocation()
  const navigate = useNavigate()
  const [data, setData] = useState<SidebarData | null>(null)

  const refreshSidebarData = () => {
    fetchDashboardData()
      .then((resp) => {
        setData(resp.data)
      })
      .catch((err) => {
        console.error('Failed to load sidebar data:', err)
      })
  }

  useEffect(() => {
    refreshSidebarData()
  }, [location.pathname])

  useEffect(() => {
    const token = localStorage.getItem('cobuild_token')
    if (!token) return

    const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000/api/v1'
    const wsProtocol = API_BASE.startsWith('https') ? 'wss' : 'ws'
    const wsHost = API_BASE.replace(/^https?:\/\//, '')
    const socket = new WebSocket(`${wsProtocol}://${wsHost}/chat/ws/global?token=${token}`)

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === 'sidebar_update' || data.type === 'reliability_update') {
          refreshSidebarData()
        }
      } catch (err) {
        console.error('Failed to parse WebSocket message:', err)
      }
    }

    return () => {
      socket.close()
    }
  }, [])

  const user = data?.user || {
    full_name: 'Anantha K.',
    avatar_url: null,
    email: 'ananthkashyap@example.com'
  }
  const reliabilityScore = data?.reliability_percentage ?? 96

  // Split name for display format in sidebar (e.g. "Anantha K.")
  const formatDisplayName = (name: string) => {
    const parts = name.split(' ')
    if (parts.length > 1) {
      return `${parts[0]} ${parts[1].charAt(0)}.`
    }
    return name
  }

  const firstActiveProjectId = data?.active_projects?.[0]?.id

  const navItems: NavItem[] = [
    {
      label: 'Dashboard',
      to: '/dashboard',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-4zM14 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2v-4z" />
        </svg>
      )
    },
    {
      label: 'Explore Projects',
      to: '/projects',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      )
    },
    {
      label: 'Find Candidates',
      to: '/candidates',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      )
    },
    {
      label: 'My Projects',
      to: '/projects?filter=my',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      )
    },
    {
      label: 'My Applications',
      to: '/applications',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      )
    },

    {
      label: 'Team Workspace',
      to: firstActiveProjectId ? `/workspace/${firstActiveProjectId}` : '/workspace/none',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      )
    },
    {
      label: 'Activity',
      to: '/dashboard',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    },
    {
      label: 'Profile',
      to: '/profile',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      )
    }
  ]

  const isLinkActive = (to: string) => {
    if (to === '#') return false
    if (to === '/projects?filter=my') {
      return location.pathname === '/projects' && location.search.includes('filter=my')
    }
    if (to === '/projects') {
      return location.pathname === '/projects' && !location.search.includes('filter=my')
    }
    return location.pathname === to || location.pathname.startsWith(to + '/')
  }

  return (
    <aside className="w-64 border-r border-slate-100 bg-white flex flex-col justify-between p-6 shrink-0 sticky top-0 h-screen">
      <div className="space-y-8">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-blue-600 via-sky-500 to-indigo-500 flex items-center justify-center text-white font-bold text-sm shadow-md">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900">CoBuild</span>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-1">
          {navItems.map((item, idx) => {
            const active = isLinkActive(item.to)
            return (
              <Link
                key={idx}
                to={item.to}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-blue-50 text-blue-600 font-semibold'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {item.icon}
                <span className="flex-1">{item.label}</span>
                {item.badge && (
                  <span className="bg-blue-600 text-white rounded-full text-[10px] font-bold px-2 py-0.5 shadow-sm shadow-blue-500/10">
                    {item.badge}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="space-y-6">
        {/* Reliability Score Widget */}
        <div className="rounded-3xl border border-slate-100 bg-slate-50/50 p-5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Reliability Score</h4>
          <div className="mt-4 flex items-center justify-center relative">
            <svg className="w-24 h-24 transform -rotate-90">
              <circle cx="48" cy="48" r="38" className="stroke-slate-200 fill-none" strokeWidth="6" />
              <circle
                cx="48"
                cy="48"
                r="38"
                className="stroke-blue-600 fill-none stroke-linecap-round transition-all duration-500"
                strokeWidth="6"
                strokeDasharray={`${2 * Math.PI * 38}`}
                strokeDashoffset={`${2 * Math.PI * 38 * (1 - reliabilityScore / 100)}`}
              />
            </svg>
            <div className="absolute text-center">
              <span className="text-2xl font-bold tracking-tight text-slate-800">{reliabilityScore}%</span>
            </div>
          </div>
          <p className="mt-4 text-xs font-semibold text-green-600 text-center">Excellent</p>
          <p className="mt-1 text-[10px] text-slate-400 text-center leading-normal">
            {location.pathname.startsWith('/workspace')
              ? "You're one of our top builders."
              : 'Keep up the great work! Your reliability builds trust.'}
          </p>
        </div>

        {/* User profile footer */}
        <div
          onClick={() => navigate('/profile')}
          className="flex items-center justify-between p-2 rounded-2xl hover:bg-slate-50 cursor-pointer group transition-colors"
        >
          <div className="flex items-center gap-3">
            <img
              src={
                user.avatar_url ||
                'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80'
              }
              alt={user.full_name}
              className="h-10 w-10 rounded-full object-cover ring-2 ring-slate-100"
            />
            <div>
              <p className="text-sm font-semibold text-slate-900 leading-tight group-hover:text-blue-600 transition-colors">
                {formatDisplayName(user.full_name)}
              </p>
              <p className="text-[11px] text-slate-400 font-medium">View profile</p>
            </div>
          </div>
          <svg
            className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </aside>
  )
}
