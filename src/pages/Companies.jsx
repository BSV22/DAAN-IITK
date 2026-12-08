import { useEffect, useMemo, useState } from 'react'
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { Link } from 'react-router-dom'
import { db } from '../firebase'

export default function Companies() {
  const [experiences, setExperiences] = useState([])
  const [search, setSearch] = useState('')
  const [branchFilter, setBranchFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [viewerCpi, setViewerCpi] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!db) return
    return onSnapshot(
    query(collection(db, 'experiences'), where('status', '==', 'approved'), orderBy('createdAt', 'desc')),
    (snapshot) => setExperiences(snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }))),
    (e) => setError(e.message)
  )
  }, [])

  const companies = useMemo(() => {
    const map = new Map()
    experiences.filter((experience) => {
      const placement = experience.placement || {}
      const senior = experience.senior || {}
      const branch = senior.branchCategory || senior.branch || ''
      const role = placement.category || placement.role || experience.role || ''
      const cutoff = Number(placement.cpiCutoff)
      const matchesBranch = !branchFilter || (branchFilter === 'All' ? branch === 'All' : branch === branchFilter || branch === 'All')
      const matchesRole = !roleFilter || role === roleFilter
      const matchesCpi = viewerCpi === '' || (placement.cpiCutoff != null && cutoff <= Number(viewerCpi))
      return matchesBranch && matchesRole && matchesCpi
    }).forEach((experience) => {
      const placement = experience.placement || {}
      const name = placement.company?.trim()
      if (!name) return
      const role = experience.role || placement.role || placement.category || 'Role not specified'
      const cutoff = placement.cpiCutoff == null ? 'CPI cutoff not specified' : `CPI cutoff: ${placement.cpiCutoff}`
      const detail = `${role} · ${cutoff}`
      const existing = map.get(placement.companySlug || name.toLowerCase())
      if (existing) {
        existing.count += 1
        if (!existing.details.includes(detail)) existing.details.push(detail)
      } else {
        map.set(placement.companySlug || name.toLowerCase(), { name, slug: placement.companySlug, count: 1, details: [detail] })
      }
    })
    return [...map.values()].filter((company) =>
      company.name.toLowerCase().includes(search.trim().toLowerCase())
    ).sort((a, b) => a.name.localeCompare(b.name))
  }, [experiences, search, branchFilter, roleFilter, viewerCpi])

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-brand dark:text-brand-dark">Placement library</p>
          <h1 className="mt-1 text-2xl font-bold">Explore companies</h1>
        </div>
      </div>

      <div className="mt-5 grid gap-3 border-y border-zinc-200 py-4 dark:border-zinc-800 sm:grid-cols-2 lg:grid-cols-4">
        <input className="input" aria-label="Search companies" placeholder="Search company" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input" aria-label="Filter by branch" value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
          <option value="">All branches</option><option>Circuital</option><option>Non-circuital</option><option value="All">Open to all branches</option><option>Other</option>
        </select>
        <select className="input" aria-label="Filter by role" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">All roles</option><option>Data-AI</option><option>SDE</option><option>Quant</option><option>Finance</option><option>Consult</option><option>Other</option>
        </select>
        <input className="cpi-input input" type="number" aria-label="Your CPI" placeholder="CPI up to (e.g. 8.0)" min="0" max="10" step="0.01" value={viewerCpi} onChange={(e) => setViewerCpi(e.target.value)} />
      </div>

      {error && <p className="mt-5 text-sm text-red-600">Could not load experiences: {error}</p>}
      {!error && !companies.length && <div className="mt-8 border-y border-zinc-200 py-10 text-center text-sm text-zinc-500 dark:border-zinc-800">No matching approved experiences found.</div>}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {companies.map((company) => (
          <Link key={company.slug || company.name} to={`/company/${company.slug || encodeURIComponent(company.name)}`} className="group border border-zinc-200 p-4 hover:border-brand dark:border-zinc-800">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-semibold group-hover:text-brand dark:group-hover:text-brand-dark">{company.name}</h2>
              <span className="rounded-full bg-zinc-100 px-2 py-1 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{company.count}</span>
            </div>
            <p className="mt-2 text-sm text-zinc-500">{company.count === 1 ? '1 shared experience' : `${company.count} shared experiences`}</p>
            <div className="mt-3 space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
              {company.details.slice(0, 2).map((detail) => <p key={detail}>{detail}</p>)}
              {company.details.length > 2 && <p>+ {company.details.length - 2} more role and cutoff combinations</p>}
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
