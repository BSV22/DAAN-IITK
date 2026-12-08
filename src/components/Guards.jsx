import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../AuthContext'

export function Spinner() {
  return <div className="grid min-h-screen place-items-center text-sm text-zinc-500">Loading…</div>
}

export function RequireAdmin({ children }) {
  const { status, isAdmin } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <Spinner />
  if (status !== 'ok') return <Navigate to="/login" state={{ from: location }} replace />
  return isAdmin ? children : <Navigate to="/" replace />
}

export function RequireOwner({ children }) {
  const { status, isOwner } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <Spinner />
  if (status !== 'ok') return <Navigate to="/login" state={{ from: location }} replace />
  return isOwner ? children : <Navigate to="/admin" replace />
}
