export interface FeatureCard {
  title: string
  description: string
}

export interface Project {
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
  lead_name: string | null
  lead_avatar: string | null
  progress?: number
}

export interface UserProfile {
  bio: string
  skills: string
  interests: string
  preferred_roles: string
  completed_projects: number
  released_projects: number
  ghosted_projects: number
  reliability_percentage: number
  location?: string
  additional_skills?: string[]
  teams_worked_with?: number
  repositories?: Array<{
    name: string
    description: string
    language: string
    stars: number
    forks: number
    updated_at: string
  }>
  contributions?: Array<{
    date: string
    level: number
  }>
  verified_skills?: Array<{
    name: string
    percentage: number
  }>
  timeline?: Array<{
    project_id: number
    project_title: string
    description: string
    role: string
    status: string
    date: string
    avatars: string[]
  }>
}

export interface Candidate {
  id: number
  email: string
  full_name: string | null
  avatar_url: string | null
  github_username: string | null
  github_repos: number
  github_languages: string | null
  github_profile: string | null
}

export interface ChatMessage {
  id: number
  project_id: number
  user_id: number
  content: string
  created_at: string
  author_name: string
  author_role: string
  file_url?: string
  file_name?: string
  file_size?: string
  is_image?: boolean
}
