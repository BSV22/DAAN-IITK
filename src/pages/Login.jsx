import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { Spinner } from '../components/Guards'

export default function Login() {
  const { status, signIn } = useAuth()
  const location = useLocation()
  const [err, setErr] = useState('')
  if (status === 'loading') return <Spinner />
  if (status === 'ok') return <Navigate to={location.state?.from?.pathname || '/admin'} replace />
  if (status === 'denied') return <Navigate to="/not-authorized" replace />
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold">DAAN IITK Admin</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Sign in with the owner or an approved co-admin Google account.
        </p>
        <button className="btn-primary mt-6 w-full"
          onClick={() => signIn().catch((e) => setErr(e.message))}>
          Sign in with Google
        </button>
        {err && <p role="alert" className="mt-3 text-sm text-red-600">{err}</p>}
      </div>
    </div>
  )
}
