import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000/api/v1'
const api = axios.create({ baseURL: API_BASE })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cobuild_token')
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export const auth = {
  setToken(token: string) {
    localStorage.setItem('cobuild_token', token)
  },
  logout() {
    localStorage.removeItem('cobuild_token')
  },
  getToken() {
    return localStorage.getItem('cobuild_token')
  },
}

export const fetchProjects = (filters = {}) => api.get('/projects', { params: filters })
export const fetchMyWorkspaces = () => api.get('/projects/my-workspaces')
export const fetchProject = (projectId: string) => api.get(`/projects/${projectId}`)
export const createProject = (data: any) => api.post('/projects', data)
export const deleteProject = (projectId: number) => api.delete(`/projects/${projectId}`)
export const updateProject = (projectId: number, data: any) => api.put(`/projects/${projectId}`, data)
export const fetchCandidates = (filters = {}) => api.get('/candidates', { params: filters })
export const fetchProfile = () => api.get('/profiles/me')
export const fetchUserProfile = (userId: number | string) => api.get(`/profiles/user/${userId}`)
export const fetchDashboardData = () => api.get('/users/dashboard')
export const updateProfile = (data: any) => api.put('/profiles/me', data)
export const fetchNotifications = () => api.get('/notifications')
export const markNotificationRead = (id: number) => api.put(`/notifications/${id}/read`)
export const getProjectMessages = (projectId: string) => api.get(`/chat/${projectId}/messages`)
export const fetchProjectMembers = (projectId: string | number) => api.get(`/teams/${projectId}/members`)
export const fetchJoinRequests = () => api.get('/teams/requests')
export const fetchUserApplications = () => api.get('/teams/applications')
export const withdrawApplication = (requestId: number) => api.post(`/teams/requests/${requestId}/withdraw`)
export const acceptCandidate = (requestId: number) => api.post(`/teams/requests/${requestId}/accept`)
export const rejectCandidate = (requestId: number, feedback: string) => api.post(`/teams/requests/${requestId}/reject?feedback=${encodeURIComponent(feedback)}`)
export const removeMember = (projectId: number, userId: number) => api.post(`/teams/${projectId}/remove/${userId}`)
export const releaseMember = (projectId: number, userId: number) => api.post(`/teams/${projectId}/release-confirm/${userId}`)
export const markGhosted = (projectId: number, userId: number) => api.post(`/teams/${projectId}/ghost/${userId}`)
export const leaveProject = (projectId: number) => api.post(`/teams/${projectId}/leave`)
export const requestRelease = (projectId: number) => api.post(`/teams/${projectId}/release`)
export const withdrawReleaseRequest = (projectId: number) => api.post(`/teams/${projectId}/release/withdraw`)
export const uploadChatFile = (projectId: string, file: File) => {
  const fd = new FormData()
  fd.append('file', file)
  return api.post(`/chat/${projectId}/upload`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}
export default api
