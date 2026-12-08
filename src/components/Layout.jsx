import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../AuthContext'

export default function Layout() {
  const { isAdmin, status, logOut } = useAuth()
  const link = ({ isActive }) =>
    `px-2 py-1 text-sm ${isActive ? 'font-semibold' : 'text-zinc-600 dark:text-zinc-400'}`
  return (
    <div className="min-h-screen">
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-3">
          <Link to="/" className="mr-3 text-lg font-bold">DAAN IITK</Link>
          <nav className="flex flex-1 flex-wrap items-center gap-1">
            <NavLink to="/guidanceform" className={link}>Guidance form</NavLink>
            <NavLink to="/" end className={link}>Experiences</NavLink>
            <NavLink to="/prep" className={link}>Prep</NavLink>
            <NavLink to="/coadmin-request" className={link}>Co-admin request</NavLink>
            {isAdmin && <NavLink to="/admin" className={link}>Admin</NavLink>}
          </nav>
          {isAdmin
            ? <button type="button" className="btn-ghost" onClick={logOut}>Sign out</button>
            : status !== 'loading' && <Link to="/login" className="btn-ghost">Admin sign in</Link>}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6"><Outlet /></main>
    </div>
  )
}
