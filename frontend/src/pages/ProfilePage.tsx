import { useEffect, useState } from 'react'
import { fetchProfile, updateProfile } from '../api/api'
import type { UserProfile } from '../types'
import Sidebar from '../components/Sidebar'

interface ExtendedUserProfile extends UserProfile {
  user_id?: number
  email?: string
  full_name?: string
  avatar_url?: string | null
  github_username?: string
  github_profile?: string | null
  github_repos_count?: number
  created_at?: string
  teams_worked_with?: number
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<ExtendedUserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [showEditModal, setShowEditModal] = useState(false)
  const [form, setForm] = useState({
    bio: '',
    skills: '',
    location: '',
    additional_skills: '',
    preferred_roles: '',
    interests: ''
  })

  const loadProfileData = () => {
    setLoading(true)
    fetchProfile()
      .then((resp) => {
        setProfile(resp.data)
        setForm({
          bio: resp.data.bio || '',
          skills: resp.data.skills || '',
          location: resp.data.location || '',
          additional_skills: Array.isArray(resp.data.additional_skills)
            ? resp.data.additional_skills.join(', ')
            : resp.data.additional_skills || '',
          preferred_roles: resp.data.preferred_roles || '',
          interests: resp.data.interests || ''
        })
        setLoading(false)
      })
      .catch((err) => {
        console.error('Failed to load profile:', err)
        setLoading(false)
      })
  }

  useEffect(() => {
    loadProfileData()
  }, [])

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    try {
      const resp = await updateProfile({
        bio: form.bio,
        skills: form.skills,
        location: form.location,
        additional_skills: form.additional_skills,
        preferred_roles: form.preferred_roles,
        interests: form.interests
      })
      // The API returns the updated rich user profile
      setProfile(resp.data)
      setShowEditModal(false)
    } catch (err) {
      console.error('Failed to update profile:', err)
    }
  }

  // Format joined date
  const formatJoinedDate = (isoStr?: string) => {
    if (!isoStr) return 'Joined recently'
    const date = new Date(isoStr)
    return `Joined ${date.toLocaleDateString(undefined, { year: 'numeric', month: 'long' })}`
  }

  // Group contributions by week (53 weeks x 7 days)
  const contributions = profile?.contributions || []
  const sortedContributions = [...contributions].sort((a, b) => a.date.localeCompare(b.date))
  
  const weeks: Array<Array<{ date: string; level: number }>> = []
  let tempWeek: Array<{ date: string; level: number }> = []
  
  sortedContributions.forEach((day, index) => {
    tempWeek.push(day)
    if (tempWeek.length === 7 || index === sortedContributions.length - 1) {
      weeks.push(tempWeek)
      tempWeek = []
    }
  })

  const getLevelColor = (level: number) => {
    switch (level) {
      case 1:
        return 'bg-purple-100 hover:bg-purple-200 transition-colors'
      case 2:
        return 'bg-purple-300 hover:bg-purple-400 transition-colors'
      case 3:
        return 'bg-purple-500 hover:bg-purple-600 transition-colors'
      case 4:
        return 'bg-purple-700 hover:bg-purple-800 transition-colors'
      default:
        return 'bg-slate-100 hover:bg-slate-200 transition-colors'
    }
  }

  // Reliability progress circle settings
  const reliabilityScore = profile?.reliability_percentage ?? 96
  const strokeDasharray = 2 * Math.PI * 38
  const strokeDashoffset = strokeDasharray * (1 - reliabilityScore / 100)

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Sidebar navigation */}
      <Sidebar />

      {/* Profile Details Panel */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0 sticky top-0 z-10">
          <div className="relative w-96">
            <svg className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search projects, candidates, or repositories..."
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
              src={profile?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80'}
              alt="Me"
              className="h-10 w-10 rounded-full object-cover ring-2 ring-slate-100"
            />
          </div>
        </header>

        {/* Content Body */}
        {loading ? (
          <div className="flex-1 flex justify-center items-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          </div>
        ) : (
          <main className="flex-1 overflow-y-auto p-8 bg-slate-50/50 space-y-8">
            <div className="grid gap-8 lg:grid-cols-[2fr_1.1fr]">
              {/* LEFT COLUMN: Profile info, contributions, project timeline */}
              <div className="space-y-8">
                {/* Profile Header Banner Card */}
                <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm relative">
                  {/* Decorative Banner Background */}
                  <div className="h-32 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 relative overflow-hidden">
                    <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:16px_16px]"></div>
                    <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
                    <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-black/10 rounded-full blur-2xl"></div>
                  </div>

                  <div className="px-8 pb-8 relative flex flex-col sm:flex-row sm:items-end sm:justify-between">
                    {/* Large Overlapping Avatar */}
                    <div className="relative -mt-12 mb-4 sm:mb-0 shrink-0">
                      <img
                        src={profile?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&h=200&q=80'}
                        alt={profile?.full_name}
                        className="h-24 w-24 rounded-2xl object-cover border-4 border-white shadow-md bg-white"
                      />
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 self-start sm:self-auto sm:mb-2 mt-4 sm:mt-0">
                      <button
                        onClick={() => setShowEditModal(true)}
                        className="rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
                      >
                        Edit Profile
                      </button>
                      {profile?.github_profile && (
                        <a
                          href={profile.github_profile}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-2xl border border-slate-200 bg-slate-900 text-white px-5 py-2.5 text-xs font-bold hover:bg-slate-800 transition-colors shadow-sm inline-flex items-center gap-1.5"
                        >
                          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                            <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.464-1.11-1.464-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.579.688.481C19.137 20.162 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
                          </svg>
                          GitHub Profile
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Profile Details Block */}
                  <div className="px-8 pb-8 space-y-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">{profile?.full_name}</h2>
                        {/* Verified badge */}
                        <span className="text-blue-500 bg-blue-50 p-1.5 rounded-full" title="Verified Builder">
                          <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M6.267 3.455a.75.75 0 00-.708-.523 4.25 4.25 0 00-.507 8.358 3.75 3.75 0 106.666-3.238 4.25 4.25 0 00-.507-8.358.75.75 0 00-.708.523L9.293 8H6.267zM10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4.13-5.69z" clipRule="evenodd" />
                          </svg>
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-500 mt-1">{profile?.bio || 'Backend Developer | AI Builder'}</p>
                    </div>

                    {/* Metadata Items */}
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-400 border-t border-slate-100 pt-4">
                      {profile?.location && (
                        <div className="flex items-center gap-1.5">
                          <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                          <span>{profile.location}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5">
                        <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>{formatJoinedDate(profile?.created_at)}</span>
                      </div>
                      {profile?.github_username && (
                        <div className="flex items-center gap-1.5">
                          <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                          </svg>
                          <a
                            href={profile.github_profile || '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-blue-600 hover:underline"
                          >
                            @{profile.github_username}
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* GitHub Contributions Heatmap Activity Grid */}
                <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-slate-950">GitHub Activity Heatmap</h3>
                      <p className="text-xs text-slate-400 font-semibold mt-0.5">Scraped live from public contributions calendar</p>
                    </div>
                    {profile?.github_username && (
                      <span className="text-xs font-bold text-slate-500 bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1">
                        @{profile.github_username}
                      </span>
                    )}
                  </div>

                  {/* Calendar Heatmap Grid container */}
                  <div className="border border-slate-100 rounded-2xl p-5 overflow-x-auto">
                    <div className="flex gap-[3px] min-w-[700px] select-none">
                      {/* Weekday indicators on the left */}
                      <div className="flex flex-col justify-between text-[9px] font-bold text-slate-400 py-1 pr-2 shrink-0 h-24">
                        <span>Mon</span>
                        <span>Wed</span>
                        <span>Fri</span>
                      </div>

                      {/* Weeks */}
                      {weeks.map((week, weekIdx) => (
                        <div key={weekIdx} className="flex flex-col gap-[3px] shrink-0">
                          {week.map((day, dayIdx) => (
                            <div
                              key={dayIdx}
                              className={`h-[10.5px] w-[10.5px] rounded-[2.5px] cursor-pointer ${getLevelColor(day.level)}`}
                              title={`${day.level} contribution${day.level !== 1 ? 's' : ''} on ${new Date(day.date).toDateString()}`}
                            ></div>
                          ))}
                        </div>
                      ))}
                    </div>

                    {/* Heatmap Legend */}
                    <div className="flex items-center justify-end gap-1.5 text-[10px] font-bold text-slate-400 mt-4">
                      <span>Less</span>
                      <div className="h-2.5 w-2.5 rounded-[2px] bg-slate-100"></div>
                      <div className="h-2.5 w-2.5 rounded-[2px] bg-purple-100"></div>
                      <div className="h-2.5 w-2.5 rounded-[2px] bg-purple-300"></div>
                      <div className="h-2.5 w-2.5 rounded-[2px] bg-purple-500"></div>
                      <div className="h-2.5 w-2.5 rounded-[2px] bg-purple-700"></div>
                      <span>More</span>
                    </div>
                  </div>
                </div>

                {/* Timeline History Section */}
                <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm space-y-6">
                  <div>
                    <h3 className="text-base font-bold text-slate-950">CoBuild Project History</h3>
                    <p className="text-xs text-slate-400 font-semibold mt-0.5">Accountability history and project releases</p>
                  </div>

                  <div className="relative border-l-2 border-slate-100 ml-3.5 pl-6 space-y-8 py-2">
                    {profile?.timeline && profile.timeline.length > 0 ? (
                      profile.timeline.map((item, idx) => (
                        <div key={idx} className="relative group">
                          {/* Circle dot on the left line */}
                          <span className="absolute -left-[31px] top-1.5 h-4 w-4 rounded-full border-2 border-white bg-blue-600 ring-4 ring-slate-50/50 shadow-sm shrink-0 flex items-center justify-center">
                            <span className="h-1.5 w-1.5 rounded-full bg-white"></span>
                          </span>

                          <div className="space-y-2.5">
                            {/* Role badge & Date */}
                            <div className="flex items-center justify-between gap-4">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">{item.role}</span>
                                <span className="h-1 w-1 rounded-full bg-slate-300"></span>
                                <span className="text-xs font-bold text-slate-400">{item.date}</span>
                              </div>
                              <span
                                className={`inline-flex rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                                  item.status === 'Completed'
                                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                                    : item.status === 'Released'
                                    ? 'bg-blue-50 text-blue-600 border border-blue-100'
                                    : item.status.toLowerCase().includes('active')
                                    ? 'bg-purple-50 text-purple-600 border border-purple-100'
                                    : 'bg-rose-50 text-rose-600 border border-rose-100'
                                }`}
                              >
                                {item.status}
                              </span>
                            </div>

                            {/* Project description card */}
                            <div className="bg-slate-50/50 hover:bg-slate-50 border border-slate-100/60 rounded-2xl p-5 transition-colors space-y-3">
                              <h4 className="font-bold text-slate-900 text-sm">{item.project_title}</h4>
                              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                                {item.description}
                              </p>
                              
                              {/* Member Avatars Stack */}
                              {item.avatars && item.avatars.length > 0 && (
                                <div className="flex items-center gap-2 border-t border-slate-100 pt-3 mt-1">
                                  <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mr-1">Collaborators:</span>
                                  <div className="flex -space-x-2 overflow-hidden">
                                    {item.avatars.map((avatar, aIdx) => (
                                      <img
                                        key={aIdx}
                                        src={avatar}
                                        alt="Collaborator"
                                        className="inline-block h-6 w-6 rounded-full ring-2 ring-white object-cover"
                                      />
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-6 text-slate-400 text-xs">
                        No accountability timeline history found.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: Reputation widget, skills distribution, repositories */}
              <div className="space-y-8">
                {/* Reputation / Reliability Progress Score Widget */}
                <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm space-y-6">
                  <div>
                    <h3 className="text-base font-bold text-slate-950">Builder Reputation</h3>
                    <p className="text-xs text-slate-400 font-semibold mt-0.5">Calculated reliability & completions ratio</p>
                  </div>

                  <div className="flex flex-col items-center justify-center py-2 relative border-b border-slate-100 pb-6">
                    <div className="relative flex items-center justify-center">
                      <svg className="w-28 h-28 transform -rotate-90">
                        <circle cx="56" cy="56" r="46" className="stroke-slate-100 fill-none" strokeWidth="8" />
                        <circle
                          cx="56"
                          cy="56"
                          r="46"
                          className="stroke-blue-600 fill-none stroke-linecap-round transition-all duration-500"
                          strokeWidth="8"
                          strokeDasharray={`${2 * Math.PI * 46}`}
                          strokeDashoffset={`${2 * Math.PI * 46 * (1 - reliabilityScore / 100)}`}
                        />
                      </svg>
                      <div className="absolute text-center">
                        <span className="text-3xl font-extrabold tracking-tight text-slate-800">{reliabilityScore}%</span>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Score</p>
                      </div>
                    </div>
                    <span className="mt-4 text-xs font-bold text-green-600 bg-green-50 border border-green-100 rounded-full px-3 py-1">Excellent Reliability</span>
                  </div>

                  {/* Reputation Metrics Details */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 text-center">
                      <span className="text-xl font-extrabold text-slate-800">{profile?.completed_projects ?? 0}</span>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1">Completed</p>
                    </div>
                    <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 text-center">
                      <span className="text-xl font-extrabold text-slate-800">{profile?.released_projects ?? 0}</span>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1">Released</p>
                    </div>
                    <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 text-center">
                      <span className="text-xl font-extrabold text-slate-800">{profile?.ghosted_projects ?? 0}</span>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1 text-rose-600">Ghosted</p>
                    </div>
                    <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 text-center">
                      <span className="text-xl font-extrabold text-slate-800">{profile?.teams_worked_with ?? 0}</span>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1">Teams Worked</p>
                    </div>
                  </div>
                </div>

                {/* Skill Distribution: Verified vs Manual tags */}
                <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm space-y-6">
                  <div>
                    <h3 className="text-base font-bold text-slate-950">Skill Distribution</h3>
                    <p className="text-xs text-slate-400 font-semibold mt-0.5">Verified language profiles and manuals</p>
                  </div>

                  {/* Verified Skills Progress Bars */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Verified Skills (Commits)</h4>
                    {profile?.verified_skills && profile.verified_skills.length > 0 ? (
                      <div className="space-y-3">
                        {profile.verified_skills.map((skill, index) => (
                          <div key={index} className="space-y-1">
                            <div className="flex justify-between text-xs font-bold">
                              <span className="text-slate-700">{skill.name}</span>
                              <span className="text-slate-500">{skill.percentage}%</span>
                            </div>
                            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full transition-all duration-500"
                                style={{ width: `${skill.percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">No verified skills from connected GitHub repositories.</p>
                    )}
                  </div>

                  {/* Manual tags skills list */}
                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Manual / Additional Tags</h4>
                    <div className="flex flex-wrap gap-2">
                      {profile?.additional_skills && profile.additional_skills.length > 0 ? (
                        profile.additional_skills.map((skill, index) => (
                          <span
                            key={index}
                            className="bg-slate-50 border border-slate-100 text-slate-600 text-xs font-bold px-3 py-1 rounded-xl shadow-sm"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <p className="text-xs text-slate-400">No manual tags defined yet.</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* GitHub Public Repositories List Grid */}
                <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-slate-950">GitHub Repositories</h3>
                      <p className="text-xs text-slate-400 font-semibold mt-0.5">Recent public repositories</p>
                    </div>
                    {profile?.github_repos_count !== undefined && (
                      <span className="text-xs font-bold text-blue-600 bg-blue-50 border border-blue-100 rounded-full px-2.5 py-1">
                        {profile.github_repos_count} total
                      </span>
                    )}
                  </div>

                  <div className="space-y-4">
                    {profile?.repositories && profile.repositories.length > 0 ? (
                      profile.repositories.map((repo, idx) => (
                        <div
                          key={idx}
                          className="bg-slate-50/50 hover:bg-slate-50 border border-slate-100/60 rounded-2xl p-4 transition-colors space-y-2.5"
                        >
                          <div className="flex justify-between items-start gap-3">
                            <h4 className="font-extrabold text-slate-800 text-xs hover:text-blue-600 cursor-pointer hover:underline truncate" title={repo.name}>
                              {repo.name}
                            </h4>
                            <span className="px-2 py-0.5 rounded-lg text-[9px] font-bold bg-indigo-50 text-indigo-600 border border-indigo-100 shrink-0">
                              {repo.language}
                            </span>
                          </div>
                          
                          {repo.description && (
                            <p className="text-[11px] text-slate-500 font-medium leading-relaxed line-clamp-2">
                              {repo.description}
                            </p>
                          )}

                          <div className="flex items-center gap-4 text-[10px] font-bold text-slate-400 pt-1">
                            <span className="flex items-center gap-1">
                              ⭐️ <span>{repo.stars}</span>
                            </span>
                            <span className="flex items-center gap-1">
                              🔄 <span>{repo.forks}</span>
                            </span>
                            <span className="ml-auto text-[9px]">
                              {new Date(repo.updated_at).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                                year: '2-digit'
                              })}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400">No repositories available.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </main>
        )}
      </div>

      {/* Edit Profile Details Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-100 rounded-3xl shadow-xl w-full max-w-lg p-6 space-y-6 animate-in fade-in zoom-in-95 duration-200 overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Edit Profile Details</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Professional Bio</label>
                <textarea
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="Tell potential collaborators about yourself, your interests and experience..."
                  rows={3}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium placeholder-slate-400 focus:outline-none focus:border-blue-300 focus:bg-white transition-all text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Location</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="City, Country (e.g. Chennai, India)"
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium placeholder-slate-400 focus:outline-none focus:border-blue-300 focus:bg-white transition-all text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Preferred Roles</label>
                  <input
                    type="text"
                    value={form.preferred_roles}
                    onChange={(e) => setForm({ ...form, preferred_roles: e.target.value })}
                    placeholder="Backend Developer, AI Builder"
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium placeholder-slate-400 focus:outline-none focus:border-blue-300 focus:bg-white transition-all text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Verified Skills (Comma Separated)</label>
                <input
                  type="text"
                  value={form.skills}
                  onChange={(e) => setForm({ ...form, skills: e.target.value })}
                  placeholder="Python, FastAPI, SQL, React"
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium placeholder-slate-400 focus:outline-none focus:border-blue-300 focus:bg-white transition-all text-slate-800"
                />
                <span className="text-[10px] text-slate-400 font-semibold block mt-1">Changes are plotted in the Verified Skills distribution chart</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Manual / Additional Tags (Comma Separated)</label>
                <input
                  type="text"
                  value={form.additional_skills}
                  onChange={(e) => setForm({ ...form, additional_skills: e.target.value })}
                  placeholder="AWS, Kubernetes, Linux, Git, Docker"
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium placeholder-slate-400 focus:outline-none focus:border-blue-300 focus:bg-white transition-all text-slate-800"
                />
                <span className="text-[10px] text-slate-400 font-semibold block mt-1">Skills shown in the tags distribution list below</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Interests (Comma Separated)</label>
                <input
                  type="text"
                  value={form.interests}
                  onChange={(e) => setForm({ ...form, interests: e.target.value })}
                  placeholder="open source, machine learning, team work"
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium placeholder-slate-400 focus:outline-none focus:border-blue-300 focus:bg-white transition-all text-slate-800"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-2xl bg-blue-600 text-white px-5 py-2.5 text-xs font-bold hover:bg-blue-500 transition-colors shadow-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
