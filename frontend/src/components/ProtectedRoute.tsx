import { Navigate } from 'react-router-dom'
import { auth } from '../api/api'

interface Props {
  children: React.ReactNode
}

export default function ProtectedRoute({ children }: Props) {
  const token = auth.getToken()
  if (!token) {
    return <Navigate to='/' replace />
  }
  return <>{children}</>
}
