import { useEffect, useRef, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  fetchProject,
  getProjectMessages,
  uploadChatFile,
  removeMember,
  releaseMember,
  markGhosted,
  leaveProject,
  requestRelease,
  withdrawReleaseRequest,
  fetchDashboardData,
  acceptCandidate,
  rejectCandidate,
  fetchProjectMembers,
  fetchJoinRequests,
  fetchMyWorkspaces
} from '../api/api'
import type { Project, ChatMessage } from '../types'
import Sidebar from '../components/Sidebar'

interface TeamMember {
  id: number
  name: string
  avatar: string
  role: string
  status: 'working' | 'released' | 'ghosted' | 'release_requested'
  onlineStatus: 'online' | 'away' | 'offline'
  onlineText?: string
  last_interaction_at?: string
  last_active_at?: string
}

interface ApplicationRequest {
  id: number
  user_id: number
  role_requested: string
  status: string
  applicant_name: string
  applicant_avatar: string
  applicant_reliability: number
}

const getActivityStatus = (member: TeamMember) => {
  if (member.role === 'Project Lead') return null;
  if (member.status === 'released') return { text: 'Released', color: 'text-slate-400', icon: '✅' };
  if (member.status === 'ghosted') return { text: 'Ghosted', color: 'text-rose-500 font-bold', icon: '👻' };
  if (member.status === 'release_requested') return { text: 'Release Pending', color: 'text-amber-500 font-medium', icon: '⏳' };

  const activeTimeStr = member.last_active_at || member.last_interaction_at;
  if (!activeTimeStr) return { text: 'No activity tracked', color: 'text-slate-400', icon: '❓' };
  
  const lastInt = new Date(activeTimeStr);
  const now = new Date();
  const diffTime = now.getTime() - lastInt.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
  
  if (diffDays >= 7) {
    return { text: `Inactive ${diffDays}d (Ghostable)`, color: 'text-rose-500 font-semibold', icon: '⚠️' };
  } else if (diffDays > 0) {
    return { text: `Active ${diffDays}d ago`, color: 'text-emerald-600', icon: '🛡️' };
  } else if (diffHours > 0) {
    return { text: `Active ${diffHours}h ago`, color: 'text-emerald-600', icon: '🛡️' };
  } else {
    return { text: 'Active just now', color: 'text-emerald-600', icon: '🛡️' };
  }
};

export default function ProjectWorkspacePage() {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const [project, setProject] = useState<Project | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState('')
  const [activeTab, setActiveTab] = useState<'chat' | 'tasks' | 'files' | 'members' | 'settings'>('chat')
  const [currentUser, setCurrentUser] = useState<any>(null)
  
  // Workspace data states
  const [members, setMembers] = useState<TeamMember[]>([])
  const [requests, setRequests] = useState<ApplicationRequest[]>([])
  const [typingUsers, setTypingUsers] = useState<string[]>([])
  const [readMembers, setReadMembers] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [showRejectModal, setShowRejectModal] = useState<ApplicationRequest | null>(null)
  const [rejectFeedback, setRejectFeedback] = useState('')
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null)
  
  // Switcher and security states
  const [myWorkspaces, setMyWorkspaces] = useState<Project[]>([])
  const [showWorkspaceDropdown, setShowWorkspaceDropdown] = useState(false)
  const [accessDenied, setAccessDenied] = useState(false)
  
  const wsRef = useRef<WebSocket | null>(null)
  const chatEndRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const typingTimeoutRef = useRef<any>(null)

  // Load project details and members
  const loadWorkspace = async () => {
    if (!projectId) return
    try {
      setAccessDenied(false)
      const projResp = await fetchProject(projectId)
      setProject(projResp.data)
      
      const dashResp = await fetchDashboardData()
      setCurrentUser(dashResp.data.user)

      // Fetch Chat messages
      const msgResp = await getProjectMessages(projectId)
      setMessages(msgResp.data)

      const membersResp = await fetchProjectMembers(projectId)
      setMembers(membersResp.data)
      setLoading(false)
    } catch (err: any) {
      console.error('Failed to load project workspace:', err)
      if (err.response?.status === 403) {
        setAccessDenied(true)
      }
      setLoading(false)
    }
  }

  // Load applicant requests if Lead
  const loadRequests = async () => {
    // In a fully populated candidate dashboard, candidate endpoints list applicants
    // We can fetch join requests from team api
    try {
      const resp = await fetchJoinRequests()
      setRequests(resp.data.filter((r: any) => r.project_id === Number(projectId) && r.status === 'pending'))
    } catch (err) {
      console.error('Failed to fetch requests:', err)
    }
  }

  const loadWorkspacesList = async () => {
    try {
      const resp = await fetchMyWorkspaces()
      setMyWorkspaces(resp.data)
    } catch (err) {
      console.error('Failed to load workspaces list:', err)
    }
  }

  const handleSwitchWorkspace = (targetProjectId: number) => {
    setShowWorkspaceDropdown(false)
    setLoading(true)
    navigate(`/workspace/${targetProjectId}`)
  }

  useEffect(() => {
    loadWorkspace()
    loadRequests()
    loadWorkspacesList()
  }, [projectId])

  // WebSocket Chat integration
  useEffect(() => {
    if (!projectId) return
    const token = localStorage.getItem('cobuild_token')
    if (!token) return

    const socket = new WebSocket(`ws://localhost:8000/api/v1/chat/ws/${projectId}?token=${token}`)
    wsRef.current = socket

    socket.onopen = () => {
      // Send read receipt on connect
      socket.send(JSON.stringify({ type: 'read' }))
    }

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === 'message') {
          setMessages((current) => [...current, data])
          // Scroll to bottom
          setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
          
          // Clear typing states
          setTypingUsers((curr) => curr.filter((u) => u !== data.author_name))
        } else if (data.type === 'typing') {
          const name = data.username
          if (data.is_typing) {
            setTypingUsers((curr) => curr.includes(name) ? curr : [...curr, name])
          } else {
            setTypingUsers((curr) => curr.filter((u) => u !== name))
          }
        } else if (data.type === 'read') {
          const name = data.username
          setReadMembers((curr) => curr.includes(name) ? curr : [...curr, name])
        } else if (data.type === 'team_update' || data.type === 'membership_update') {
          // Re-fetch workspace details
          loadWorkspace()
          loadRequests()
        }
      } catch (err) {
        console.error('Error parsing WS message:', err)
      }
    }

    return () => {
      socket.close()
    }
  }, [projectId])

  // Typing state sender
  const handleTyping = () => {
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
    
    // Broadcast typing = true
    wsRef.current?.send(JSON.stringify({ type: 'typing', is_typing: true }))

    typingTimeoutRef.current = setTimeout(() => {
      // Broadcast typing = false
      wsRef.current?.send(JSON.stringify({ type: 'typing', is_typing: false }))
    }, 2000)
  }

  // Send message
  const handleSend = () => {
    if (!text.trim()) return
    wsRef.current?.send(JSON.stringify({ type: 'message', content: text }))
    setText('')
    wsRef.current?.send(JSON.stringify({ type: 'read' }))
  }

  // Handle attachments upload
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !projectId) return
    try {
      await uploadChatFile(projectId, file)
      // File API handler broadcasts chat message details dynamically
    } catch (err) {
      console.error('File upload failed:', err)
    }
  }

  // Actions handlers
  const handleAcceptCandidate = async (requestId: number) => {
    await acceptCandidate(requestId)
    loadWorkspace()
    loadRequests()
    // Trigger global WS refresh
    wsRef.current?.send(JSON.stringify({ type: 'team_update' }))
  }

  const handleRejectCandidate = async () => {
    if (!showRejectModal) return
    await rejectCandidate(showRejectModal.id, rejectFeedback)
    setShowRejectModal(null)
    setRejectFeedback('')
    loadWorkspace()
    loadRequests()
  }

  const handleRemoveMember = async (userId: number) => {
    if (!project) return
    await removeMember(project.id, userId)
    loadWorkspace()
    wsRef.current?.send(JSON.stringify({ type: 'team_update' }))
  }

  const handleReleaseMember = async (userId: number) => {
    if (!project) return
    try {
      await releaseMember(project.id, userId)
      loadWorkspace()
      wsRef.current?.send(JSON.stringify({ type: 'team_update' }))
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to release member.')
    }
  }

  const handleGhostMember = async (userId: number) => {
    if (!project) return
    try {
      await markGhosted(project.id, userId)
      loadWorkspace()
      wsRef.current?.send(JSON.stringify({ type: 'team_update' }))
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to ghost member.')
    }
  }

  const handleLeave = async () => {
    if (!project) return
    try {
      await leaveProject(project.id)
      navigate('/dashboard')
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to leave project.')
    }
  }

  const handleRequestRelease = async () => {
    if (!project) return
    try {
      await requestRelease(project.id)
      alert('Release request submitted to Lead.')
      loadWorkspace()
      wsRef.current?.send(JSON.stringify({ type: 'team_update' }))
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to request release.')
    }
  }

  const handleWithdrawRelease = async () => {
    if (!project) return
    try {
      await withdrawReleaseRequest(project.id)
      alert('Release request withdrawn successfully.')
      loadWorkspace()
      wsRef.current?.send(JSON.stringify({ type: 'team_update' }))
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to withdraw release request.')
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-500 border-t-transparent mx-auto"></div>
          <p className="mt-4 text-slate-400 font-medium tracking-wide">Loading team workspace...</p>
        </div>
      </div>
    )
  }

  if (accessDenied) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white p-4">
        <div className="max-w-md w-full border border-slate-800 bg-slate-900/50 backdrop-blur-xl rounded-2xl p-8 text-center shadow-2xl">
          <div className="h-12 w-12 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mx-auto mb-4">
            <svg className="h-6 w-6 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m0-8v6m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white mb-2">Access Denied</h2>
          <p className="text-slate-400 text-sm mb-6 leading-relaxed">
            You do not have active membership access to this workspace. You may have been released or ghosted.
          </p>
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow transition-all duration-200"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white p-4">
        <div className="max-w-md w-full border border-slate-800 bg-slate-900/50 backdrop-blur-xl rounded-2xl p-8 text-center shadow-2xl">
          <div className="h-12 w-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-4">
            <svg className="h-6 w-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white mb-2">Workspace Not Found</h2>
          <p className="text-slate-400 text-sm mb-6 leading-relaxed">
            This project workspace does not exist, has been deleted, or you do not have permission to view it.
          </p>
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow transition-all duration-200"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    )
  }

  const isLead = project.lead_id === currentUser?.id
  const totalCompletedTasks = 24
  const totalTasks = 35

  // Separate uploaded files from messages list
  const workspaceFiles = messages.filter((m) => m.file_url)

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Sidebar navigation */}
      <Sidebar />

      {/* Workspace Panel */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Header containing project title and top bar */}
        <header className="bg-white border-b border-slate-200 px-8 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between shrink-0 gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-lg font-bold">
              🤖
            </div>
            <div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <button
                    onClick={() => setShowWorkspaceDropdown(!showWorkspaceDropdown)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 text-slate-950 transition-colors group font-bold text-lg leading-tight"
                  >
                    <span>{project.title}</span>
                    <span className="text-slate-400 group-hover:text-slate-600 text-xs transition-transform duration-200">▼</span>
                  </button>
                  
                  {showWorkspaceDropdown && (
                    <>
                      <div 
                        className="fixed inset-0 z-30" 
                        onClick={() => setShowWorkspaceDropdown(false)}
                      />
                      <div className="absolute left-0 mt-1.5 w-64 rounded-2xl bg-white border border-slate-200 shadow-lg p-2.5 z-40 space-y-1">
                        <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Switch Workspace
                        </div>
                        <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                          {myWorkspaces.map((w) => (
                            <button
                              key={w.id}
                              onClick={() => handleSwitchWorkspace(w.id)}
                              className={`w-full text-left rounded-xl px-3 py-2 text-xs font-semibold flex items-center justify-between transition-colors ${
                                w.id === project.id
                                  ? 'bg-blue-50 text-blue-600 font-bold'
                                  : 'text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <span className="truncate pr-2">{w.title}</span>
                              {w.id === project.id && <span className="text-blue-600">✓</span>}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
                <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-purple-50 text-purple-600 border border-purple-100">
                  {project.status === 'active' ? 'Recruiting' : 'In Progress'}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium mt-1 leading-normal">
                {project.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 border-t sm:border-t-0 pt-4 sm:pt-0 border-slate-100">
            {isLead ? (
              <button className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors">
                <span>➕</span> Invite Member
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleLeave}
                  className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-100 transition-colors"
                >
                  Leave Project
                </button>
                {(() => {
                  const myMembership = members.find((m) => m.id === currentUser?.id);
                  if (myMembership?.status === 'release_requested') {
                    return (
                      <button
                        onClick={handleWithdrawRelease}
                        className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-600 hover:bg-blue-100 transition-colors animate-pulse"
                      >
                        Withdraw Release Request
                      </button>
                    );
                  }
                  return (
                    <button
                      onClick={handleRequestRelease}
                      className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      Request Release
                    </button>
                  );
                })()}
              </div>
            )}
            <div className="flex items-center gap-4 border-l border-slate-100 pl-4">
              <div className="relative p-2 text-slate-400 hover:text-slate-600 cursor-pointer transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
              </div>
              <img
                src={currentUser?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80'}
                alt="Me"
                className="h-10 w-10 rounded-full object-cover ring-2 ring-slate-100"
              />
            </div>
          </div>
        </header>

        {/* Tab Selection */}
        <div className="bg-white border-b border-slate-100 px-8 flex gap-6 text-sm shrink-0">
          {['chat', 'tasks', 'files', 'members', 'settings'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`py-3.5 font-bold border-b-2 transition-all ${
                activeTab === tab
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Tab Contents */}
        <div className="flex-1 min-h-0 bg-slate-50/50 flex">
          {activeTab === 'chat' && (
            <div className="flex-1 flex flex-col lg:flex-row min-h-0">
              
              {/* LEFT SUB-PANEL: Members list */}
              <div className="w-full lg:w-72 bg-white border-r border-slate-100 p-6 flex flex-col justify-between shrink-0 overflow-y-auto space-y-6">
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-800 tracking-wide">Team Members ({members.length}/{project.team_size})</h3>
                    {isLead && (
                      <button className="text-blue-600 hover:text-blue-500 text-sm font-bold">
                        ➕
                      </button>
                    )}
                  </div>

                  <div className="space-y-4">
                    {members.map((member) => (
                      <div key={member.id} className="flex items-center justify-between group">
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <img
                              src={member.avatar}
                              alt={member.name}
                              className="h-9 w-9 rounded-full object-cover border border-slate-100"
                            />
                            {/* Online dot indicator */}
                            <span
                              className={`absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full border-2 border-white ${
                                member.onlineStatus === 'online'
                                  ? 'bg-green-500'
                                  : member.onlineStatus === 'away'
                                  ? 'bg-amber-500'
                                  : 'bg-slate-300'
                              }`}
                            ></span>
                          </div>
                          <div>
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-bold text-slate-900 leading-none">{member.name}</span>
                              {member.id === currentUser?.id && (
                                <span className="px-1 py-0.5 rounded text-[8px] font-bold bg-blue-50 text-blue-600 uppercase">You</span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">{member.role}</span>
                            {(() => {
                              const act = getActivityStatus(member);
                              if (!act) return null;
                              return (
                                <span className={`text-[9px] font-bold mt-0.5 block ${act.color}`}>
                                  {act.icon} {act.text}
                                </span>
                              );
                            })()}
                            {member.onlineText && (
                              <span className={`text-[9px] font-bold mt-0.5 block ${
                                member.onlineStatus === 'away' ? 'text-amber-500' : 'text-slate-400'
                              }`}>{member.onlineText}</span>
                            )}
                          </div>
                        </div>

                        {/* Candidate Actions (Ellipsis menu) for Lead */}
                        {isLead && member.id !== currentUser?.id && (
                          <div className="relative">
                            <button
                              onClick={() => setOpenDropdownId(openDropdownId === member.id ? null : member.id)}
                              className="p-1 rounded text-slate-400 hover:bg-slate-50 hover:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              ⚙️
                            </button>
                            {openDropdownId === member.id && (
                              <div className="absolute right-0 mt-1 w-36 rounded-xl bg-white border border-slate-100 shadow-md p-1.5 z-20 space-y-0.5">
                                <button
                                  onClick={() => handleRemoveMember(member.id)}
                                  className="w-full text-left rounded-lg px-3 py-1.5 text-[10px] font-bold text-rose-600 hover:bg-rose-50 transition-colors"
                                >
                                  Remove Candidate
                                </button>
                                <button
                                  onClick={() => handleReleaseMember(member.id)}
                                  className="w-full text-left rounded-lg px-3 py-1.5 text-[10px] font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                                >
                                  Release Candidate
                                </button>
                                {(() => {
                                  const isGhostDisabled = (() => {
                                    if (member.status === 'release_requested' || member.status === 'ghosted' || member.status === 'released') return true;
                                    const activeTimeStr = member.last_active_at || member.last_interaction_at;
                                    if (!activeTimeStr) return true;
                                    const lastInt = new Date(activeTimeStr);
                                    const now = new Date();
                                    const diffTime = now.getTime() - lastInt.getTime();
                                    const diffDays = diffTime / (1000 * 60 * 60 * 24);
                                    return diffDays < 7;
                                  })();
                                  return (
                                    <button
                                      disabled={isGhostDisabled}
                                      onClick={() => handleGhostMember(member.id)}
                                      className={`w-full text-left rounded-lg px-3 py-1.5 text-[10px] font-bold transition-colors ${
                                        isGhostDisabled
                                          ? 'text-slate-300 cursor-not-allowed bg-slate-50'
                                          : 'text-amber-600 hover:bg-amber-50'
                                      }`}
                                      title={
                                        member.status === 'release_requested'
                                          ? 'Cannot ghost: pending release request'
                                          : isGhostDisabled
                                          ? 'Cannot ghost: active in the last 7 days'
                                          : 'Mark as ghost'
                                      }
                                    >
                                      Mark Ghosted {isGhostDisabled && '🔒'}
                                    </button>
                                  );
                                })()}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Team Stats */}
                <div className="border-t border-slate-100 pt-6 space-y-4">
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Team Stats</h4>
                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                        <span>Progress</span>
                        <span>{project.progress ?? 68}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
                        <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${project.progress ?? 68}%` }}></div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                      <span>Tasks Completed</span>
                      <span className="font-bold text-slate-900">{totalCompletedTasks} / {totalTasks}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                      <span>Open Tasks</span>
                      <span className="font-bold text-slate-900">{totalTasks - totalCompletedTasks}</span>
                    </div>
                    <div className="border-t border-slate-50 pt-3 text-left">
                      <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block">Next Milestone</span>
                      <span className="text-xs font-bold text-slate-800 block mt-0.5">Code Review v1.0</span>
                      <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">Due in 5 days</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* CENTER SUB-PANEL: Realtime WebSocket Chat */}
              <div className="flex-1 flex flex-col bg-white min-w-0 min-h-0 border-r border-slate-100">
                {/* Chat Channel Header */}
                <div className="h-14 border-b border-slate-100 px-6 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400 font-bold">#</span>
                    <span className="text-sm font-bold text-slate-800">general</span>
                    <span className="text-[10px] text-slate-400 font-medium ml-2">Project updates and general discussion</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-400">
                    <button className="hover:text-slate-600">🔍</button>
                    <button className="hover:text-slate-600">📌</button>
                    <button className="hover:text-slate-600">⋮</button>
                  </div>
                </div>

                {/* Chat Messages Log */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 min-h-0">
                  {messages.map((message) => {
                    const self = message.user_id === currentUser?.id
                    return (
                      <div key={message.id} className={`flex gap-3 max-w-xl ${self ? 'ml-auto flex-row-reverse' : ''}`}>
                        <img
                          src={
                            self
                              ? currentUser?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80'
                              : members.find((m) => m.id === message.user_id)?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80'
                          }
                          alt="Avatar"
                          className="h-8 w-8 rounded-full object-cover shrink-0 border border-slate-50"
                        />
                        <div className="space-y-1">
                          <div className={`flex items-baseline gap-2 ${self ? 'flex-row-reverse' : ''}`}>
                            <span className="text-xs font-bold text-slate-900">{message.author_name}</span>
                            <span className="text-[9px] text-slate-400 font-medium">
                              {new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          
                          {/* Chat bubble */}
                          <div className={`rounded-3xl p-4 text-xs font-semibold leading-relaxed shadow-sm ${
                            self
                              ? 'bg-blue-600 text-white rounded-tr-none'
                              : 'bg-slate-100 text-slate-800 rounded-tl-none'
                          }`}>
                            <p>{message.content}</p>

                            {/* Render File attachment if present */}
                            {message.file_url && (
                              <div className={`mt-3 rounded-2xl border p-3 flex items-center justify-between gap-3 ${
                                self ? 'bg-blue-700/50 border-blue-500 text-white' : 'bg-white border-slate-100 text-slate-800'
                              }`}>
                                <div className="flex items-center gap-2">
                                  <span className="text-xl">📄</span>
                                  <div>
                                    <span className="font-bold text-[11px] block truncate max-w-[120px]">{message.file_name}</span>
                                    <span className="text-[9px] text-slate-400 font-bold block mt-0.5">{message.file_size}</span>
                                  </div>
                                </div>
                                <a
                                  href={`http://localhost:8000${message.file_url}`}
                                  download={message.file_name}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`p-1.5 rounded-lg border transition-colors ${
                                    self ? 'border-blue-500 hover:bg-blue-500 text-white' : 'border-slate-200 hover:bg-slate-50 text-slate-500'
                                  }`}
                                >
                                  📥
                                </a>
                              </div>
                            )}

                            {/* Render Image attachment if present */}
                            {message.file_url && message.is_image && (
                              <div className="mt-3 rounded-2xl overflow-hidden border border-slate-100 bg-black/5">
                                <img
                                  src={`http://localhost:8000${message.file_url}`}
                                  alt="Attached Image"
                                  className="max-h-48 object-contain w-full"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                  <div ref={chatEndRef} />
                </div>

                {/* Typing status and read list */}
                <div className="px-6 py-2 shrink-0 space-y-1">
                  {typingUsers.length > 0 && (
                    <p className="text-[10px] text-slate-400 font-bold animate-pulse">
                      {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
                    </p>
                  )}
                  {readMembers.length > 0 && (
                    <p className="text-[9px] text-slate-400 font-bold text-right">
                      Read by {readMembers.filter((m) => m !== (currentUser?.full_name || currentUser?.email)).join(', ') || 'Lead'}
                    </p>
                  )}
                </div>

                {/* Input messaging console */}
                <div className="p-4 border-t border-slate-100 shrink-0 bg-slate-50/20">
                  <div className="bg-white border border-slate-200 rounded-2xl p-2 flex items-center gap-3">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-colors shrink-0"
                    >
                      📎
                    </button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      className="hidden"
                      accept="*/*"
                    />

                    <input
                      type="text"
                      value={text}
                      onChange={(e) => {
                        setText(e.target.value)
                        handleTyping()
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSend()
                      }}
                      placeholder="Message #general"
                      className="flex-1 text-xs font-semibold text-slate-700 placeholder-slate-400 outline-none bg-transparent"
                    />
                    
                    <button
                      onClick={handleSend}
                      className="h-8 w-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm shadow-blue-500/25 hover:bg-blue-500 shrink-0 transition-colors"
                    >
                      ✈️
                    </button>
                  </div>
                </div>
              </div>

              {/* RIGHT SUB-PANEL: Project Progress Dashboard */}
              <div className="w-full lg:w-72 bg-white border-l border-slate-100 p-6 shrink-0 overflow-y-auto space-y-6">
                {/* Circular Milestone Completion */}
                <div className="rounded-3xl border border-slate-100 bg-slate-50/50 p-5 text-center space-y-4">
                  <h4 className="text-xs font-bold text-slate-800 tracking-wide text-left">Project Progress</h4>
                  <div className="relative flex items-center justify-center mx-auto">
                    <svg className="w-24 h-24 transform -rotate-90">
                      <circle cx="48" cy="48" r="38" className="stroke-slate-200 fill-none" strokeWidth="6" />
                      <circle
                        cx="48"
                        cy="48"
                        r="38"
                        className="stroke-blue-600 fill-none stroke-linecap-round"
                        strokeWidth="6"
                        strokeDasharray={`${2 * Math.PI * 38}`}
                        strokeDashoffset={`${2 * Math.PI * 38 * (1 - (project.progress ?? 68) / 100)}`}
                      />
                    </svg>
                    <div className="absolute text-center">
                      <span className="text-xl font-extrabold text-slate-800">{project.progress ?? 68}%</span>
                    </div>
                  </div>
                  <div className="text-left">
                    <span className="text-xs font-bold text-green-600">On Track</span>
                    <p className="text-[10px] text-slate-400 font-semibold mt-1">2 milestones completed</p>
                  </div>
                  <button className="w-full rounded-2xl bg-white border border-slate-200 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors">
                    View Roadmap
                  </button>
                </div>

                {/* Sprint progress */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 tracking-wide">Current Sprint</h4>
                  <span className="text-[10px] text-slate-400 font-bold block">Sprint 2 (May 10 - May 24)</span>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div className="bg-blue-600 h-full rounded-full" style={{ width: '60%' }}></div>
                  </div>
                  <span className="text-[10px] text-slate-500 font-semibold block">6 / 10 tasks completed</span>
                </div>

                {/* Recent shared files */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-800 tracking-wide">Recent Files</h4>
                    <span className="text-[10px] text-blue-600 font-bold hover:underline cursor-pointer">View all</span>
                  </div>
                  <div className="space-y-3">
                    {workspaceFiles.length > 0 ? (
                      workspaceFiles.slice(0, 3).map((f) => (
                        <div key={f.id} className="flex items-center justify-between group">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">📄</span>
                            <div>
                              <span className="text-xs font-bold text-slate-800 block truncate max-w-[120px]">{f.file_name}</span>
                              <span className="text-[9px] text-slate-400 font-semibold block mt-0.5">Updated by Rohit • {f.file_size}</span>
                            </div>
                          </div>
                          <a
                            href={`http://localhost:8000${f.file_url}`}
                            download={f.file_name}
                            className="text-xs text-slate-400 hover:text-slate-600"
                          >
                            📥
                          </a>
                        </div>
                      ))
                    ) : (
                      <span className="text-[11px] text-slate-400 font-medium block">No shared files yet.</span>
                    )}
                  </div>
                </div>

                {/* Outbound repositories and designs links */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 tracking-wide">Project Links</h4>
                  <div className="space-y-2 text-xs font-semibold">
                    <a
                      href={project.lead_id === 1 ? 'https://github.com/ananthkashyap/CoBuild-Backend' : 'https://github.com'}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between p-3 rounded-2xl border border-slate-100 hover:bg-slate-50 transition-colors"
                    >
                      <span className="flex items-center gap-2">🐙 GitHub Repository</span>
                      <span className="text-slate-400">↗️</span>
                    </a>
                    <a
                      href="https://figma.com"
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between p-3 rounded-2xl border border-slate-100 hover:bg-slate-50 transition-colors"
                    >
                      <span className="flex items-center gap-2">🎨 Figma Design</span>
                      <span className="text-slate-400">↗️</span>
                    </a>
                  </div>
                </div>

                {/* Candidate list pending accept/rejections if lead */}
                {isLead && requests.length > 0 && (
                  <div className="border-t border-slate-100 pt-6 space-y-4">
                    <h4 className="text-xs font-bold text-slate-800 tracking-wide">Candidate Applications ({requests.length})</h4>
                    <div className="space-y-4">
                      {requests.map((req) => (
                        <div key={req.id} className="rounded-2xl border border-slate-100 p-4 space-y-3 bg-slate-50/50">
                          <div className="flex items-center gap-2">
                            <img
                              src={req.applicant_avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80'}
                              className="h-8 w-8 rounded-full object-cover"
                              alt="Applicant"
                            />
                            <div>
                              <span className="text-xs font-bold text-slate-900 block">{req.applicant_name}</span>
                              <span className="text-[10px] text-slate-400 font-semibold block">{req.role_requested}</span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-slate-500 font-semibold">
                            <span>Reliability Score</span>
                            <span className="font-bold text-slate-800">{req.applicant_reliability}%</span>
                          </div>
                          <div className="flex gap-2 pt-1">
                            <button
                              onClick={() => handleAcceptCandidate(req.id)}
                              className="flex-1 bg-blue-600 rounded-xl py-1.5 text-[10px] font-bold text-white hover:bg-blue-500 transition-colors"
                            >
                              Accept
                            </button>
                            <button
                              onClick={() => setShowRejectModal(req)}
                              className="flex-1 bg-white border border-slate-200 rounded-xl py-1.5 text-[10px] font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>

            </div>
          )}

          {activeTab === 'files' && (
            <div className="flex-1 overflow-y-auto p-8 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Shared Files</h2>
                  <p className="text-xs text-slate-400 font-semibold mt-1">All attachments shared in this workspace</p>
                </div>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-2xl bg-blue-600 hover:bg-blue-500 px-4 py-2 text-xs font-bold text-white transition-colors flex items-center gap-1.5"
                >
                  <span>📎</span> Upload File
                </button>
              </div>

              {workspaceFiles.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {workspaceFiles.map((f) => {
                    const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000/api/v1'
                    const backendHost = API_BASE.replace('/api/v1', '')
                    const fileDownloadUrl = `${backendHost}${f.file_url}`
                    const author = members.find((m) => m.id === f.user_id)
                    
                    return (
                      <div key={f.id} className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between group">
                        <div>
                          {f.is_image ? (
                            <div className="h-32 bg-slate-100 border-b border-slate-100 overflow-hidden relative">
                              <img
                                src={fileDownloadUrl}
                                alt={f.file_name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            </div>
                          ) : (
                            <div className="h-32 bg-slate-50 border-b border-slate-100 flex items-center justify-center text-4xl text-slate-400 select-none">
                              📄
                            </div>
                          )}
                          <div className="p-4 space-y-2">
                            <h4 className="text-xs font-bold text-slate-800 truncate" title={f.file_name}>
                              {f.file_name}
                            </h4>
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold">
                              <span>{f.file_size}</span>
                              <span>{new Date(f.created_at).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>

                        <div className="p-4 border-t border-slate-50 bg-slate-50/50 flex items-center justify-between gap-3 shrink-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={author?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80'}
                              alt="Uploader"
                              className="w-6 h-6 rounded-full object-cover shrink-0"
                            />
                            <span className="text-[10px] font-bold text-slate-700 truncate">
                              {f.author_name}
                            </span>
                          </div>
                          <a
                            href={fileDownloadUrl}
                            download={f.file_name}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs text-slate-500 hover:text-slate-700 transition-colors"
                          >
                            📥
                          </a>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="rounded-3xl border-2 border-dashed border-slate-200 p-12 text-center max-w-lg mx-auto mt-12 space-y-4 bg-white">
                  <div className="h-12 w-12 rounded-full bg-slate-50 flex items-center justify-center text-2xl mx-auto text-slate-400 border border-slate-100">
                    📂
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">No shared files</h3>
                    <p className="text-xs text-slate-400 font-semibold mt-1">Files and attachments uploaded to the chat will automatically show up here.</p>
                  </div>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl border border-slate-200 hover:bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 transition-colors inline-flex items-center gap-1.5"
                  >
                    <span>📎</span> Upload First File
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'members' && (
            <div className="flex-1 overflow-y-auto p-8 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Team Members</h2>
                  <p className="text-xs text-slate-400 font-semibold mt-1">Manage collaborators, roles, and status in this project</p>
                </div>
                {isLead && (
                  <button className="rounded-2xl bg-blue-600 hover:bg-blue-500 px-4 py-2 text-xs font-bold text-white transition-colors flex items-center gap-1.5">
                    <span>➕</span> Invite Member
                  </button>
                )}
              </div>

              {/* Members cards list */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {members.map((member) => {
                  const act = getActivityStatus(member)
                  return (
                    <div key={member.id} className="bg-white border border-slate-200 rounded-3xl p-5 flex flex-col justify-between shadow-sm relative group">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <img
                              src={member.avatar}
                              alt={member.name}
                              className="w-12 h-12 rounded-full object-cover border border-slate-100"
                            />
                            <span
                              className={`absolute bottom-0 right-0 block h-3 w-3 rounded-full border-2 border-white ${
                                member.onlineStatus === 'online'
                                  ? 'bg-green-500'
                                  : member.onlineStatus === 'away'
                                  ? 'bg-amber-500'
                                  : 'bg-slate-300'
                              }`}
                            ></span>
                          </div>
                          <div>
                            <div className="flex items-center gap-1">
                              <h4 className="text-sm font-bold text-slate-800">{member.name}</h4>
                              {member.id === currentUser?.id && (
                                <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-blue-50 text-blue-600 uppercase">You</span>
                              )}
                            </div>
                            <span className="text-xs text-slate-400 font-bold block mt-0.5">{member.role}</span>
                          </div>
                        </div>

                        {/* Status badge */}
                        {act && (
                          <span className={`px-2 py-1 rounded-xl text-[10px] font-bold ${
                            member.status === 'released'
                              ? 'bg-slate-100 text-slate-600'
                              : member.status === 'ghosted'
                              ? 'bg-rose-50 text-rose-600 border border-rose-100'
                              : 'bg-amber-50 text-amber-600 border border-amber-100'
                          }`}>
                            {act.icon} {act.text}
                          </span>
                        )}
                      </div>

                      <div className="mt-6 border-t border-slate-100 pt-4 flex items-center justify-between gap-3">
                        <div className="text-[10px] text-slate-400 font-bold">
                          {member.onlineText || (member.onlineStatus === 'online' ? 'Online' : 'Offline')}
                        </div>

                        {/* Owner actions inside the card */}
                        {isLead && member.id !== currentUser?.id && (
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => handleReleaseMember(member.id)}
                              className="rounded-xl border border-slate-200 hover:bg-slate-50 px-3 py-1.5 text-[10px] font-bold text-slate-700 transition-colors"
                            >
                              Release
                            </button>
                            {(() => {
                              const isGhostDisabled = (() => {
                                if (member.status === 'release_requested' || member.status === 'ghosted' || member.status === 'released') return true;
                                const activeTimeStr = member.last_active_at || member.last_interaction_at;
                                if (!activeTimeStr) return true;
                                const lastInt = new Date(activeTimeStr);
                                const now = new Date();
                                const diffTime = now.getTime() - lastInt.getTime();
                                const diffDays = diffTime / (1000 * 60 * 60 * 24);
                                return diffDays < 7;
                              })();
                              return (
                                <button
                                  disabled={isGhostDisabled}
                                  onClick={() => handleGhostMember(member.id)}
                                  className={`rounded-xl px-3 py-1.5 text-[10px] font-bold transition-colors ${
                                    isGhostDisabled
                                      ? 'text-slate-300 cursor-not-allowed bg-slate-50 border border-slate-100'
                                      : 'bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200'
                                  }`}
                                  title={
                                    member.status === 'release_requested'
                                      ? 'Cannot ghost: pending release request'
                                      : isGhostDisabled
                                      ? 'Cannot ghost: active in the last 7 days'
                                      : 'Mark as ghost'
                                  }
                                >
                                  Ghost
                                </button>
                              );
                            })()}
                            <button
                              onClick={() => handleRemoveMember(member.id)}
                              className="rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 px-3 py-1.5 text-[10px] font-bold transition-colors"
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Pending Join Requests Section inside Members Tab */}
              {isLead && requests.length > 0 && (
                <div className="mt-12 border-t border-slate-200 pt-8 space-y-6">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Pending Join Requests</h3>
                    <p className="text-xs text-slate-400 font-semibold mt-1">Review applicant requests to join this project team</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {requests.map((req) => (
                      <div key={req.id} className="bg-slate-50/50 border border-slate-200 rounded-3xl p-5 space-y-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={req.applicant_avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80'}
                            className="w-10 h-10 rounded-full object-cover border border-slate-100"
                            alt="Applicant"
                          />
                          <div>
                            <span className="text-sm font-bold text-slate-900 block leading-tight">{req.applicant_name}</span>
                            <span className="text-[11px] text-slate-400 font-bold block mt-0.5">Applied for {req.role_requested}</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                          <span>Reliability Score</span>
                          <span className="font-bold text-slate-800">{req.applicant_reliability}%</span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleAcceptCandidate(req.id)}
                            className="flex-1 bg-blue-600 rounded-xl py-2 text-xs font-bold text-white hover:bg-blue-500 transition-colors"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => setShowRejectModal(req)}
                            className="flex-1 bg-white border border-slate-200 rounded-xl py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab !== 'chat' && activeTab !== 'files' && activeTab !== 'members' && (
            <div className="p-8 text-slate-400 text-sm font-semibold">
              This tab is placeholder content. Use the **Chat** tab to collaborate with the team.
            </div>
          )}
        </div>
      </div>

      {/* Reject Candidate Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-100 rounded-3xl shadow-xl w-full max-w-md p-6 space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Reject Application</h3>
              <p className="text-xs text-slate-400 font-semibold mt-1">Provide feedback comments to help the candidate improve.</p>
            </div>
            
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700">Rejection Feedback Comments</label>
              <textarea
                value={rejectFeedback}
                onChange={(e) => setRejectFeedback(e.target.value)}
                placeholder="e.g. We require more Python experience for this backend developer role. Keep improving!"
                className="w-full rounded-2xl border border-slate-200 p-3 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500 min-h-[100px] bg-transparent"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowRejectModal(null)}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectCandidate}
                className="rounded-2xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-rose-500 transition-colors"
              >
                Reject Candidate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
