import { useEffect, useState } from 'react'
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { Link } from 'react-router-dom'
import { db } from '../firebase'
import { useAuth } from '../AuthContext'
import { formatDate } from '../utils'

export default function MySubmissions() {
  const { user } = useAuth()
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!db) return
    return onSnapshot(
    query(collection(db, 'experiences'), where('authorUid', '==', user.uid), orderBy('createdAt', 'desc')),
    (snapshot) => setRows(snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }))),
    (e) => setError(e.message)
  )
  }, [user.uid])

  return (
    <div>
      <div className="flex items-end justify-between gap-3"><h1 className="text-2xl font-bold">My submissions</h1><Link to="/submit" className="btn-primary">New submission</Link></div>
      {error && <p className="mt-5 text-sm text-red-600">Could not load submissions: {error}</p>}
      <div className="mt-6 space-y-3">
        {rows.map((row) => (
          <Link key={row.id} to={`/experience/${row.id}`} className="block border border-zinc-200 p-4 hover:border-brand dark:border-zinc-800">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{row.placement?.company} · {row.role}</h2><Status status={row.status} /></div>
            <p className="mt-2 text-sm text-zinc-500">Submitted {formatDate(row.createdAt)}</p>
          </Link>
        ))}
        {!error && !rows.length && <p className="py-10 text-center text-sm text-zinc-500">You have not shared an experience yet.</p>}
      </div>
    </div>
  )
}

function Status({ status }) {
  const styles = status === 'approved' ? 'bg-green-100 text-green-700' : status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
  return <span className={`rounded-full px-2 py-1 text-xs font-medium ${styles}`}>{status}</span>
}
