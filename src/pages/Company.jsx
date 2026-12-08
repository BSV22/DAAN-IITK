import { useEffect, useState } from 'react'
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { Link, useParams } from 'react-router-dom'
import { db } from '../firebase'
import { formatDate } from '../utils'

export default function Company() {
  const { slug } = useParams()
  const [experiences, setExperiences] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!db) return
    return onSnapshot(
    query(collection(db, 'experiences'), where('status', '==', 'approved'), orderBy('createdAt', 'desc')),
    (snapshot) => {
      const deduplicated = snapshot.docs.map((item) => ({ ...item.data(), id: item.id })).filter((item) => {
        const placement = item.placement || {}
        return placement.companySlug === slug || encodeURIComponent(placement.company) === slug
      })
      setExperiences(deduplicated)
    },
    (e) => setError(e.message)
  )
  }, [slug])

  const companyName = experiences[0]?.placement?.company || decodeURIComponent(slug)

  return (
    <div>
      <Link to="/" className="text-sm text-zinc-500 hover:underline">← All companies</Link>
      <h1 className="mt-3 text-2xl font-bold">{companyName}</h1>
      {error && <p className="mt-5 text-sm text-red-600">Could not load experiences: {error}</p>}
      <div className="mt-6 space-y-3">
        {experiences.map((experience, index) => (
          <Link key={experience.id || `local-${index}`} to={`/experience/${experience.id || 'undefined'}`} className="block border border-zinc-200 p-4 hover:border-brand dark:border-zinc-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{experience.role || 'Placement experience'}</h2>
              <span className="text-xs text-zinc-500">{formatDate(experience.createdAt)}</span>
            </div>
            <p className="mt-2 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">{experience.summary || experience.interview?.rounds?.join(' · ') || 'Open to read the experience.'}</p>
          </Link>
        ))}
        {!error && !experiences.length && <p className="py-10 text-center text-sm text-zinc-500">No approved experiences for this company yet.</p>}
      </div>
    </div>
  )
}
