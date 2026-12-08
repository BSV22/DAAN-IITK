import { Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'

export default function NotAuthorized() {
  const { deniedReason } = useAuth()
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-xl font-bold">You don’t have access</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          {deniedReason || 'Your account is not on the access list.'} You have been signed out.
        </p>
        <Link to="/login" className="btn-ghost mt-6">Back to sign in</Link>
      </div>
    </div>
  )
}
