import { Link } from 'react-router-dom'

const features = [
  { title: 'GitHub Verified Profiles', description: 'Connect GitHub to showcase contributions, repositories and languages.' },
  { title: 'Project Discovery', description: 'Find high-quality hackathons, startups, open source and side projects.' },
  { title: 'Candidate Discovery', description: 'Search dev talent by skills, roles and reliability.' },
  { title: 'Team Formation', description: 'Build teams, manage invitations and onboard collaborators with accountability.' },
  { title: 'Reputation System', description: 'Track completed, released and ghosted projects to build trust.' },
  { title: 'Real-Time Collaboration', description: 'Communicate in project chat rooms with live updates.' },
]

export default function LandingPage() {
  return (
    <main className='min-h-screen bg-slate-950 text-white'>
      <section className='mx-auto max-w-7xl px-6 py-20'>
        <div className='grid gap-16 lg:grid-cols-[1.2fr_0.8fr] lg:items-center'>
          <div>
            <span className='inline-flex rounded-full bg-sky-600/20 px-4 py-1 text-sm font-semibold text-sky-300'>Build Projects With Builders</span>
            <h1 className='mt-8 text-5xl font-semibold tracking-tight text-white'>Find reliable teammates, showcase your skills, join meaningful projects, and build together.</h1>
            <p className='mt-6 max-w-xl text-lg text-slate-300'>CoBuild connects developers, founders, and students around project collaboration that values accountability, reputation, and real-time progress.</p>
            <div className='mt-10 flex flex-wrap gap-4'>
              <Link to='/dashboard' className='inline-flex items-center justify-center rounded-full bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-500/20 hover:bg-sky-500'>Get Started</Link>
              <Link to='/projects' className='inline-flex items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-6 py-3 text-sm font-semibold text-slate-200 hover:border-slate-500'>Explore Projects</Link>
            </div>
            <div className='mt-6 flex flex-wrap gap-3'>
              <a href='http://localhost:8000/api/v1/auth/google/login' className='inline-flex items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-slate-100'>Sign in with Google</a>
              <a href='http://localhost:8000/api/v1/auth/github/login' className='inline-flex items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-6 py-3 text-sm font-semibold text-slate-200 hover:border-slate-500'>Sign in with GitHub</a>
            </div>
          </div>
          <div className='rounded-[2rem] border border-slate-800 bg-slate-900 p-8 shadow-2xl shadow-slate-950/40'>
            <div className='space-y-6'>
              {features.slice(0, 3).map((feature) => (
                <div key={feature.title} className='rounded-3xl bg-slate-950/60 p-5'>
                  <h3 className='font-semibold text-white'>{feature.title}</h3>
                  <p className='mt-2 text-slate-400'>{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className='border-t border-slate-800 bg-slate-900 py-16'>
        <div className='mx-auto max-w-6xl space-y-14 px-6'>
          <div className='grid gap-6 md:grid-cols-3'>
            {features.map((feature) => (
              <article key={feature.title} className='rounded-3xl border border-slate-800 bg-slate-950 p-8'>
                <h3 className='text-xl font-semibold text-white'>{feature.title}</h3>
                <p className='mt-4 text-slate-400'>{feature.description}</p>
              </article>
            ))}
          </div>
          <div className='rounded-3xl border border-slate-800 bg-slate-950 p-10 text-center'>
            <h2 className='text-3xl font-semibold'>Launch your next team-backed project with confidence.</h2>
            <p className='mt-4 text-slate-400'>Collaborate, track accountability, and grow your reputation across every project.</p>
          </div>
        </div>
      </section>
    </main>
  )
}
