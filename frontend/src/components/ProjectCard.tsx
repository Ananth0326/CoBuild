import type { Project } from '../types'
import { Link } from 'react-router-dom'

export default function ProjectCard({ project }: { project: Project }) {
  return (
    <div className='rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-lg shadow-slate-950/30'>
      <div className='flex items-center justify-between gap-4'>
        <div>
          <h3 className='text-xl font-semibold text-white'>{project.title}</h3>
          <p className='mt-2 text-slate-400 text-sm'>{project.project_type} · Team size {project.team_size}</p>
        </div>
        <div className='text-right'>
          <span className='rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300'>{project.status}</span>
        </div>
      </div>
      <p className='mt-4 text-slate-300'>{project.description}</p>
      <div className='mt-4 text-slate-400 text-sm'>Tech stack: {project.tech_stack}</div>
      <div className='mt-4 flex items-center justify-between gap-3'>
        <span className='text-slate-300 text-sm'>Roles: {project.required_roles}</span>
        <Link
          to={`/workspace/${project.id}`}
          className='rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500'
        >
          View Project
        </Link>
      </div>
    </div>
  )
}
