import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { auth } from '../api/api'

export default function AuthCallback() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  useEffect(() => {
    const token = searchParams.get('token')
    if (token) {
      auth.setToken(token)
      navigate('/dashboard', { replace: true })
    } else {
      navigate('/', { replace: true })
    }
  }, [navigate, searchParams])

  return (
    <div className='flex min-h-screen items-center justify-center bg-slate-950 text-white'>
      <div className='rounded-3xl border border-slate-800 bg-slate-900 px-10 py-12 text-center'>
        <h1 className='text-2xl font-semibold'>Connecting your account…</h1>
        <p className='mt-4 text-slate-400'>Just a moment, we are taking you to your project hub.</p>
      </div>
    </div>
  )
}
