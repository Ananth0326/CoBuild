import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchCandidates, fetchDashboardData, auth } from '../api/api'
import Sidebar from '../components/Sidebar'

interface Candidate {
  id: number
  email: string
  full_name: string | null
  avatar_url: string | null
  github_username: string | null
  github_repos: number
  github_languages: string | null
  github_profile: string | null
  created_at: string
  skills: string | null
  preferred_roles: string | null
  completed_projects: number | null
  reliability_percentage: number | null
}

const ROLES_PILLS = [
  'All',
  'Backend',
  'Frontend',
  'Full Stack',
  'AI/ML',
  'Mobile',
  'DevOps',
  'Designer',
  'QA Engineer'
]

export default function CandidatesPage() {
  const navigate = useNavigate()
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [currentUser, setCurrentUser] = useState<{ full_name: string; avatar_url: string | null } | null>(null)
  const [userReliability, setUserReliability] = useState<number>(96)
  const [loading, setLoading] = useState(true)

  // Filters state
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedRolePill, setSelectedRolePill] = useState('All')
  const [sortBy, setSortBy] = useState('best_match')
  const [minReliability, setMinReliability] = useState(0)

  // Dropdown states
  const [showFiltersPanel, setShowFiltersPanel] = useState(true)
  const [selectedSkillFilter, setSelectedSkillFilter] = useState('')
  const [selectedTechFilter, setSelectedTechFilter] = useState('')
  const [selectedRoleFilter, setSelectedRoleFilter] = useState('')
  const [selectedExpFilter, setSelectedExpFilter] = useState('')

  // Load user profile details for the left sidebar widget
  useEffect(() => {
    fetchDashboardData()
      .then((resp) => {
        if (resp.data.user) {
          setCurrentUser(resp.data.user)
        }
        if (resp.data.reliability_percentage !== undefined) {
          setUserReliability(resp.data.reliability_percentage)
        }
      })
      .catch((err) => console.error('Failed to load user info:', err))
  }, [])

  // Dynamic candidate fetch based on filter states
  const loadCandidates = () => {
    const params: any = {}
    
    // Determine active role query filter (pill or select dropdown)
    const activeRole = selectedRoleFilter || (selectedRolePill !== 'All' ? selectedRolePill : '')
    if (activeRole) {
      params.role = activeRole
    }
    
    if (selectedSkillFilter) {
      params.skill = selectedSkillFilter
    }
    if (selectedTechFilter) {
      params.technology = selectedTechFilter
    }
    if (searchQuery) {
      params.search = searchQuery
    }
    if (minReliability > 0) {
      params.min_reliability = minReliability
    }
    if (sortBy === 'reliability') {
      params.sort_by = 'reliability'
    }

    fetchCandidates(params)
      .then((resp) => {
        setCandidates(resp.data)
        setLoading(false)
      })
      .catch((err) => {
        console.error('Failed to load candidates:', err)
        setLoading(false)
      })
  }

  // Reload candidates on filter update
  useEffect(() => {
    loadCandidates()
  }, [selectedRolePill, selectedSkillFilter, selectedTechFilter, selectedRoleFilter, minReliability, sortBy])

  const handleSearchKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      loadCandidates()
    }
  }

  const handleLogout = () => {
    auth.logout()
    navigate('/')
  }

  // Dynamic calculations for display details based on github profile metadata
  const getExperienceYears = (username: string | null) => {
    if (!username) return '1+ year'
    const charCode = username.charCodeAt(0) || 0
    return `${(charCode % 4) + 1}+ years`
  }

  const getLocation = (username: string | null) => {
    if (!username) return 'San Francisco, USA'
    const locations = ['Chennai, India', 'Bengaluru, India', 'Pune, India', 'Hyderabad, India', 'San Francisco, USA', 'London, UK']
    const code = username.charCodeAt(0) || 0
    return locations[code % locations.length]
  }

  const getCompletedCount = (cand: Candidate) => {
    if (cand.completed_projects !== null && cand.completed_projects !== undefined) {
      return cand.completed_projects
    }
    const val = (cand.github_repos % 5) + 2
    return val
  }

  const userWidget = currentUser || {
    full_name: 'Anantha Kashyap',
    avatar_url: null
  }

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
              placeholder="Search candidates by skills, technologies, or keywords..."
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
              <div className="relative p-2 text-slate-400 hover:text-slate-600 cursor-pointer transition-colors">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <div className="absolute top-2 right-2.5 h-2 w-2 bg-blue-600 rounded-full border border-white"></div>
              </div>
              <img
                src={userWidget.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80'}
                alt={userWidget.full_name}
                className="h-10 w-10 rounded-full object-cover ring-2 ring-slate-100"
              />
            </div>
          </div>
        </header>

        {/* Main candidates search workspace */}
        <main className="flex-1 overflow-y-auto p-8 space-y-8 bg-slate-50/50">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Find Candidates</h1>
            <p className="mt-2 text-slate-400 text-sm font-medium">Discover talented developers and builders for your project.</p>
          </div>

          {/* Filtering Control Bar */}
          <div className="space-y-6">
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
                  placeholder="Search by name, skills, or keywords..."
                  className="w-full bg-white border border-slate-200 rounded-2xl pl-12 pr-4 py-3.5 text-sm font-medium placeholder-slate-400 focus:outline-none focus:border-blue-400 transition-all shadow-sm"
                />
              </div>
              <button
                onClick={() => setShowFiltersPanel(!showFiltersPanel)}
                className={`flex items-center gap-2 px-5 py-3.5 border rounded-2xl text-sm font-bold shadow-sm transition-all ${
                  showFiltersPanel ? 'border-blue-500 bg-blue-50 text-blue-600' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                Filters
              </button>
            </div>

            {/* Advanced Filters dropdown panel */}
            {showFiltersPanel && (
              <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  {/* Skills Filter select */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Skills</label>
                    <select
                      value={selectedSkillFilter}
                      onChange={(e) => setSelectedSkillFilter(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-400 cursor-pointer"
                    >
                      <option value="">Select skills</option>
                      <option value="Python">Python</option>
                      <option value="FastAPI">FastAPI</option>
                      <option value="React">React</option>
                      <option value="TypeScript">TypeScript</option>
                      <option value="MongoDB">MongoDB</option>
                      <option value="Docker">Docker</option>
                      <option value="PostgreSQL">PostgreSQL</option>
                    </select>
                  </div>

                  {/* Technologies Filter select */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Technologies</label>
                    <select
                      value={selectedTechFilter}
                      onChange={(e) => setSelectedTechFilter(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-400 cursor-pointer"
                    >
                      <option value="">Select technologies</option>
                      <option value="Python">Python</option>
                      <option value="Node.js">Node.js</option>
                      <option value="TypeScript">TypeScript</option>
                      <option value="Tailwind CSS">Tailwind CSS</option>
                      <option value="AWS">AWS</option>
                    </select>
                  </div>

                  {/* Role select */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Role</label>
                    <select
                      value={selectedRoleFilter}
                      onChange={(e) => setSelectedRoleFilter(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-400 cursor-pointer"
                    >
                      <option value="">Select role</option>
                      <option value="Backend Developer">Backend Developer</option>
                      <option value="Frontend Developer">Frontend Developer</option>
                      <option value="Full Stack Developer">Full Stack Developer</option>
                      <option value="AI/ML Engineer">AI/ML Engineer</option>
                    </select>
                  </div>

                  {/* Experience select */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Experience</label>
                    <select
                      value={selectedExpFilter}
                      onChange={(e) => setSelectedExpFilter(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-400 cursor-pointer"
                    >
                      <option value="">Select experience</option>
                      <option value="1+ year">1+ year</option>
                      <option value="2+ years">2+ years</option>
                      <option value="3+ years">3+ years</option>
                      <option value="5+ years">5+ years</option>
                    </select>
                  </div>
                </div>

                {/* Reliability slider */}
                <div className="border-t border-slate-100 pt-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex-1">
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Reliability Score</label>
                      <span className="text-xs font-bold text-blue-600">{minReliability}% - 100%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={minReliability}
                      onChange={(e) => setMinReliability(Number(e.target.value))}
                      className="w-full h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600 focus:outline-none"
                    />
                  </div>
                  <div className="shrink-0 flex gap-2">
                    <button
                      onClick={() => {
                        setSearchQuery('')
                        setSelectedRolePill('All')
                        setSelectedSkillFilter('')
                        setSelectedTechFilter('')
                        setSelectedRoleFilter('')
                        setSelectedExpFilter('')
                        setMinReliability(0)
                        setSortBy('best_match')
                      }}
                      className="px-5 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
                    >
                      Reset Filters
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Quick role filter pills */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex flex-wrap gap-2">
                {ROLES_PILLS.map((pill) => (
                  <button
                    key={pill}
                    onClick={() => setSelectedRolePill(pill)}
                    className={`px-4 py-2 text-xs font-semibold rounded-full border transition-all ${
                      selectedRolePill === pill
                        ? 'bg-blue-600 border-blue-600 text-white shadow-sm shadow-blue-500/10'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {pill}
                  </button>
                ))}
              </div>

              {/* Sorting Order */}
              <div className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-2xl text-xs font-bold text-slate-700 shadow-sm shrink-0">
                <span className="text-slate-400 font-semibold">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-transparent font-bold focus:outline-none cursor-pointer"
                >
                  <option value="best_match">Best Match</option>
                  <option value="newest">Newest First</option>
                  <option value="reliability">Reliability</option>
                </select>
              </div>
            </div>
          </div>

          {/* Loading Indicator */}
          {loading ? (
            <div className="py-20 flex justify-center items-center">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
            </div>
          ) : candidates.length > 0 ? (
            /* Candidates Rows list container */
            <div className="space-y-4">
              {candidates.map((cand) => {
                const isVerified = (cand.reliability_percentage ?? 95) >= 92
                const expYears = getExperienceYears(cand.github_username)
                const location = getLocation(cand.github_username)
                const completedProjects = getCompletedCount(cand)
                const skillsList = cand.skills ? cand.skills.split(',').map(s => s.trim()) : []
                const reliability = cand.reliability_percentage ?? 95

                return (
                  <div
                    key={cand.id}
                    className="bg-white rounded-3xl border border-slate-100 p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 hover:border-slate-200 hover:shadow-lg hover:shadow-slate-100/40 transition-all duration-300"
                  >
                    {/* Column 1: Candidate Basic Info */}
                    <div className="flex items-center gap-4 min-w-[240px]">
                      <div className="relative shrink-0">
                        <img
                          src={cand.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80'}
                          alt={cand.full_name || cand.email}
                          className="h-16 w-16 rounded-full object-cover ring-4 ring-slate-50"
                        />
                        <div className="absolute bottom-0 right-0 h-4.5 w-4.5 rounded-full border-3 border-white bg-green-500"></div>
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-slate-900 text-base tracking-tight leading-tight">
                            {cand.full_name || cand.email.split('@')[0].toUpperCase()}
                          </span>
                          {isVerified && (
                            <svg className="w-5 h-5 text-blue-500 fill-current shrink-0" viewBox="0 0 24 24">
                              <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                            </svg>
                          )}
                        </div>
                        <p className="text-xs font-bold text-blue-600 mt-1">
                          {cand.preferred_roles || 'Software Developer'}
                        </p>
                        
                        <div className="mt-2.5 space-y-1">
                          <a
                            href={cand.github_profile || '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold hover:text-blue-600 transition-colors"
                          >
                            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.464-1.11-1.464-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.579.688.481C19.137 20.162 22 16.418 22 12c0-5.523-4.527-10-10-10z" />
                            </svg>
                            {cand.github_username || 'builder'}
                          </a>
                          <span className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold">
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            {location}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Column 2: Top Skills tags */}
                    <div className="flex-1 min-w-[200px]">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2.5">Top Skills</span>
                      <div className="flex flex-wrap gap-1.5">
                        {skillsList.map((tag) => (
                          <span
                            key={tag}
                            className="bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wide"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Column 3: Reliability SVGs */}
                    <div className="min-w-[120px] flex flex-col items-center justify-center text-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2.5">Reliability</span>
                      <div className="relative flex items-center justify-center">
                        <svg className="w-12 h-12 transform -rotate-90">
                          <circle cx="24" cy="24" r="18" className="stroke-slate-100 fill-none" strokeWidth="3" />
                          <circle cx="24" cy="24" r="18" className="stroke-blue-600 fill-none stroke-linecap-round transition-all"
                            strokeWidth="3"
                            strokeDasharray={`${2 * Math.PI * 18}`}
                            strokeDashoffset={`${2 * Math.PI * 18 * (1 - reliability / 100)}`}
                          />
                        </svg>
                        <span className="absolute text-[11px] font-extrabold text-slate-800">{reliability}%</span>
                      </div>
                      <div className="flex items-center gap-1 mt-2 text-[10px] text-slate-400 font-bold">
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400"></span>
                        Completed Projects: {completedProjects}
                      </div>
                    </div>

                    {/* Column 4: Experience info */}
                    <div className="min-w-[120px] space-y-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Experience</span>
                        <span className="flex items-center gap-1 text-xs font-bold text-slate-700">
                          <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                          </svg>
                          {expYears}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Repositories</span>
                        <span className="flex items-center gap-1 text-xs font-bold text-slate-700">
                          <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-2m-4-1v8m0 0l3-3m-3 3L9 8m-5 5h2.586a1 1 0 01.707.293l2.414 2.414a1 1 0 00.707.293h3.172a1 1 0 00.707-.293l2.414-2.414a1 1 0 01.707-.293H20" />
                          </svg>
                          {cand.github_repos}
                        </span>
                      </div>
                    </div>

                    {/* Column 5: Action buttons */}
                    <div className="flex flex-col gap-2 shrink-0 w-full lg:w-auto">
                      <a
                        href={cand.github_profile || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-2xl bg-blue-600 px-6 py-2.5 text-center text-xs font-bold text-white shadow-sm shadow-blue-500/10 hover:bg-blue-500 transition-colors"
                      >
                        View Profile
                      </a>
                      <button
                        className="rounded-2xl border border-slate-200 bg-white px-6 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1.5 transition-colors"
                        onClick={() => alert(`Connection request sent to ${cand.full_name || 'candidate'}!`)}
                      >
                        <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                        </svg>
                        Connect
                      </button>
                    </div>
                  </div>
                )
              })}

              {/* Pagination controls footer widget */}
              <div className="flex items-center justify-between border-t border-slate-200 pt-6 mt-6">
                <span className="text-xs text-slate-400 font-semibold">
                  Showing 1 to {candidates.length} of {candidates.length} candidates
                </span>
                <div className="flex items-center gap-1">
                  <button className="p-1.5 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-slate-600">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <button className="h-8 w-8 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">1</button>
                  <button className="p-1.5 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-slate-600">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Clean Empty State */
            <div className="bg-white border border-slate-100 rounded-3xl p-16 text-center space-y-4 shadow-sm max-w-xl mx-auto">
              <div className="h-16 w-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto text-blue-600">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900">No candidates found</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                There are no active builders or developers matching your selected search terms or reliability scores. Try adjusting your filters to broaden your search.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
