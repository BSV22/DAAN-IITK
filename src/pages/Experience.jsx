import { useEffect, useState } from 'react'
import { doc, getDoc, getDocFromServer, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { db } from '../firebase'
import { useAuth } from '../AuthContext'
import { formatDate } from '../utils'

export default function Experience() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, isAdmin } = useAuth()
  const [experience, setExperience] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setError('')
    setExperience(null)

    if (!db) {
      setError('Firebase is not configured.')
      return
    }
    let active = true
    getDoc(doc(db, 'experiences', id)).then((snapshot) => {
      if (!active) return
      if (!snapshot.exists()) {
        setError('Experience not found.')
        return
      }
      const data = { id: snapshot.id, ...snapshot.data() }
      if (data.status !== 'approved' && data.authorUid !== user?.uid && !isAdmin) return setError('This experience is not approved yet.')
      setExperience(data)
    }).catch((e) => {
      if (!active) return
      if (e.code === 'permission-denied') {
        setError('This experience is pending approval or is not available publicly.')
      } else {
        setError(e.message)
      }
    })
    return () => { active = false }
  }, [id, user?.uid, isAdmin])

  async function remove() {
    if (!window.confirm('Delete this experience?')) return
    setBusy(true)
    try {
      const reference = doc(db, 'experiences', id)
      const snapshot = await getDocFromServer(reference)
      if (!snapshot.exists()) {
        setError('This experience no longer exists in Firestore.')
        return
      }
      const batch = writeBatch(db)
      batch.set(doc(db, 'deletedExperiences', id), {
        deletedAt: serverTimestamp(),
        deletedBy: user.email,
      })
      batch.delete(reference)
      await batch.commit()
      const deleted = await getDocFromServer(reference)
      if (deleted.exists()) {
        throw new Error('Firestore still returns this document after deletion.')
      }
      navigate('/')
    }
    catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }

  async function setStatus(status) {
    setBusy(true)
    try {
      const reference = doc(db, 'experiences', id)
      const snapshot = await getDoc(reference)
      if (!snapshot.exists()) {
        setError('This experience no longer exists in Firestore.')
        return
      }
      await updateDoc(reference, { status, reviewedAt: new Date() })
      setExperience((value) => ({ ...value, status }))
    }
    catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }

  if (error) return <div><Link to="/" className="text-sm text-zinc-500">← Back</Link><p className="mt-5 text-sm text-red-600">{error}</p></div>
  if (!experience) return <p className="text-sm text-zinc-500">Loading experience…</p>

  const placement = experience.placement || {}
  const interview = experience.interview || {}
  const preparation = experience.preparation || {}
  const resourceLinks = Array.isArray(preparation.resources) ? preparation.resources.map(toSafeUrl).filter(Boolean) : []
  const resourceSuggestions = preparation.resourceSuggestions || (typeof preparation.resources === 'string' ? preparation.resources : '')
  return (
    <article>
      <Link to={placement.companySlug ? `/company/${placement.companySlug}` : '/'} className="text-sm text-zinc-500 hover:underline">← {placement.company || 'Back'}</Link>
      <header className="mt-4 border-b border-zinc-200 pb-5 dark:border-zinc-800">
        <p className="text-sm font-semibold text-brand dark:text-brand-dark">{placement.company}</p>
        <h1 className="mt-1 text-3xl font-bold">{experience.role}</h1>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-500">
          {placement.location && <span>{placement.location}</span>}
          {placement.ctc && <span>{placement.ctc}</span>}
          <span>{formatDate(experience.createdAt)}</span>
          {experience.status !== 'approved' && <span className="font-medium text-amber-600">{experience.status}</span>}
        </div>
        {isAdmin && <div className="mt-4 flex gap-2">
          {isAdmin && experience.status !== 'approved' && <button className="btn-primary" disabled={busy} onClick={() => setStatus('approved')}>Approve</button>}
          {isAdmin && experience.status === 'approved' && <button className="btn-ghost" disabled={busy} onClick={() => setStatus('pending')}>Move to pending</button>}
          {isAdmin && <button className="text-sm text-red-600 hover:underline" disabled={busy} onClick={remove}>Delete</button>}
        </div>}
      </header>

      <div className="mt-6 grid gap-8 md:grid-cols-[2fr_1fr]">
        <div className="space-y-7">
          <Section title="Overview">{experience.summary}</Section>
          <Section title="Interview process">
            {interview.rounds?.length ? <ol className="list-inside list-decimal space-y-2">{interview.rounds.map((round, index) => <li key={index}>{round}</li>)}</ol> : 'No process details shared.'}
            {interview.details && <p className="mt-3 whitespace-pre-wrap">{interview.details}</p>}
          </Section>
          <Section title="Preparation">
            {preparation.plan && <p>{preparation.plan}</p>}
            {resourceLinks.map((link) => <p key={link}><a className="break-all text-brand underline dark:text-brand-dark" href={link} target="_blank" rel="noreferrer">{link}</a></p>)}
            {resourceSuggestions && <p>{resourceSuggestions}</p>}
            {!preparation.plan && !resourceLinks.length && !resourceSuggestions && 'No preparation advice shared.'}
          </Section>
          <Section title="Advice">{experience.advice || 'No additional advice shared.'}</Section>
        </div>
        <aside className="h-fit border-l border-zinc-200 pl-5 dark:border-zinc-800">
          <h2 className="font-semibold">Application</h2>
          <dl className="mt-3 space-y-3 text-sm">
            <Detail label="Mode" value={placement.mode} />
            <Detail label="Role" value={experience.role} />
            <Detail label="Category" value={placement.category} />
            <Detail label="Branch (open to)" value={experience.senior?.branch} />
            <Detail label="CPI cutoff" value={placement.cpiCutoff} />
          </dl>
        </aside>
      </div>
    </article>
  )
}

function Section({ title, children }) {
  return <section><h2 className="text-lg font-semibold">{title}</h2><div className="mt-2 whitespace-pre-wrap text-sm leading-7 text-zinc-700 dark:text-zinc-300">{children}</div></section>
}

function Detail({ label, value }) {
  return <div><dt className="text-zinc-500">{label}</dt><dd className="mt-0.5 font-medium">{value || 'Not specified'}</dd></div>
}

function toSafeUrl(value) {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}
