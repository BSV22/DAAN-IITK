import { useEffect, useState } from 'react'
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { db } from '../firebase'

export default function Prep() {
  const [experiences, setExperiences] = useState([])
  const [resourceError, setResourceError] = useState('')
  const [companySearch, setCompanySearch] = useState('')

  useEffect(() => {
    if (!db) return
    return onSnapshot(
      query(collection(db, 'experiences'), where('status', '==', 'approved'), orderBy('createdAt', 'desc')),
      (snapshot) => setExperiences(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))),
      (error) => setResourceError(error.message)
    )
  }, [])

  const sharedResources = experiences.map((experience) => {
    const preparation = experience.preparation || {}
    const links = Array.isArray(preparation.resources)
      ? preparation.resources.map(toSafeUrl).filter(Boolean)
      : []
    const suggestions = preparation.resourceSuggestions || (typeof preparation.resources === 'string' ? preparation.resources : '')
    return { id: experience.id, company: experience.placement?.company, role: experience.role, links, suggestions }
  }).filter((item) => item.links.length || item.suggestions.trim())
  const filteredResources = sharedResources.filter((item) =>
    (item.company || '').toLowerCase().includes(companySearch.trim().toLowerCase())
  )

  return (
    <div>
      <p className="text-sm font-semibold text-brand dark:text-brand-dark">Prep hub</p>
      <h1 className="mt-1 text-2xl font-bold">Resources shared by seniors</h1>
      <section className="mt-6">
        <input className="input max-w-sm" aria-label="Filter resources by company name" placeholder="Filter by company name" value={companySearch} onChange={(event) => setCompanySearch(event.target.value)} />
        {resourceError && <p role="alert" className="mt-3 text-sm text-red-600">Could not load shared resources: {resourceError}</p>}
        {!resourceError && !sharedResources.length && <p className="mt-3 text-sm text-zinc-500">No approved resources have been shared yet.</p>}
        {!resourceError && sharedResources.length > 0 && !filteredResources.length && <p className="mt-3 text-sm text-zinc-500">No shared resources match that company.</p>}
        <div className="mt-4 space-y-4">
          {filteredResources.map((item) => (
            <article key={item.id} className="border-b border-zinc-200 pb-4 last:border-0 dark:border-zinc-800">
              {(item.company || item.role) && <h3 className="font-medium">{[item.company, item.role].filter(Boolean).join(' · ')}</h3>}
              {item.links.length > 0 && <ul className="mt-2 space-y-1 text-sm">
                {item.links.map((link) => <li key={link}><a className="break-all text-brand underline dark:text-brand-dark" href={link} target="_blank" rel="noreferrer">{isPdfLink(link) ? 'PDF · ' : ''}{link}</a></li>)}
              </ul>}
              {item.suggestions && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-600 dark:text-zinc-400">{item.suggestions}</p>}
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

function toSafeUrl(value) {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

function isPdfLink(value) {
  return new URL(value).pathname.toLowerCase().endsWith('.pdf')
}
