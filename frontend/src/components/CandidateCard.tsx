import type { Candidate } from '../types'

export default function CandidateCard({ candidate }: { candidate: Candidate }) {
  return (
    <div className='rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-lg shadow-slate-950/30'>
      <div className='flex items-center gap-4'>
        <div className='h-14 w-14 rounded-2xl bg-slate-800 flex items-center justify-center text-xl text-slate-300'>
          {candidate.full_name?.charAt(0) ?? 'U'}
        </div>
        <div>
          <p className='text-lg font-semibold text-white'>{candidate.full_name || candidate.email}</p>
          <p className='text-slate-400 text-sm'>GitHub: {candidate.github_username || 'N/A'}</p>
        </div>
      </div>
      <p className='mt-4 text-slate-300'>{candidate.github_languages || 'Development-focused candidate with strong collaboration skills.'}</p>
      <div className='mt-4 space-y-2 text-slate-400 text-sm'>
        <div>Repositories: {candidate.github_repos}</div>
        <div>Profile: <a className='text-sky-400' href={candidate.github_profile ?? '#'} target='_blank'>View on GitHub</a></div>
      </div>
    </div>
  )
}
