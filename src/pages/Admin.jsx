import { useEffect, useMemo, useState } from 'react'
import { collection, deleteDoc, doc, getDoc, getDocFromServer, getDocs, getDocsFromServer, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore'
import { db, IITK_RE } from '../firebase'
import { useAuth } from '../AuthContext'
import { formatDate } from '../utils'

export default function Admin() {
  const [tab, setTab] = useState('subs')
  const { isOwner } = useAuth()
  const tabCls = (t) =>
    `border-b-2 px-3 py-2 text-sm ${tab === t ? 'border-brand font-semibold dark:border-brand-dark' : 'border-transparent text-zinc-500'}`
  return (
    <div>
      <h1 className="text-xl font-bold">Admin</h1>
      <div className="mt-3 flex border-b border-zinc-200 dark:border-zinc-800">
        <button className={tabCls('subs')} onClick={() => setTab('subs')}>Submissions</button>
        {isOwner && <button className={tabCls('coadmins')} onClick={() => setTab('coadmins')}>Co-admins</button>}
      </div>
      <div className="mt-5">
        {tab === 'subs' ? <Submissions /> : isOwner ? <CoAdmins /> : null}
      </div>
    </div>
  )
}

function Users() {
  const { user } = useAuth()
  const [rows, setRows] = useState([])
  const [q, setQ] = useState('')
  const [paste, setPaste] = useState('')
  const [note, setNote] = useState('')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!db) {
      setMsg({ bad: true, text: 'Firebase is not configured.' })
      return
    }
    return onSnapshot(
        collection(db, 'allowedUsers'),
        (s) => setRows(s.docs.map((d) => ({ email: d.id, ...d.data() })).sort((a, b) => a.email.localeCompare(b.email))),
        (e) => setMsg({ bad: true, text: `Could not load users: ${e.message}` })
      )
  }, [])

  const shown = useMemo(() => rows.filter((r) => r.email.includes(q.trim().toLowerCase())), [rows, q])

  async function add() {
    // Split on whitespace, commas, semicolons; lowercase; de-duplicate.
    const all = [...new Set(paste.split(/[\s,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean))]
    const good = all.filter((e) => IITK_RE.test(e))
    const bad = all.filter((e) => !IITK_RE.test(e))
    if (!good.length) return setMsg({ bad: true, text: 'No valid @iitk.ac.in emails found.' })
    setBusy(true)
    try {
      for (let i = 0; i < good.length; i += 400) {
        const batch = writeBatch(db)
        good.slice(i, i + 400).forEach((email) =>
          batch.set(doc(db, 'allowedUsers', email), {
            addedBy: user.email.toLowerCase(),
            addedAt: serverTimestamp(),
            note: note.trim(),
          })
        )
        await batch.commit()
      }
      setPaste(''); setNote('')
      setMsg({ text: `Added ${good.length}.${bad.length ? ` Skipped invalid: ${bad.join(', ')}` : ''}` })
    } catch (e) {
      setMsg({ bad: true, text: `Add failed: ${e.message}` })
    } finally { setBusy(false) }
  }

  async function remove(email) {
    if (!window.confirm(`Remove ${email}? They lose access immediately.`)) return
    try { await deleteDoc(doc(db, 'allowedUsers', email)); setMsg({ text: `Removed ${email}.` }) }
    catch (e) { setMsg({ bad: true, text: `Remove failed: ${e.message}` }) }
  }

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <section>
        <h2 className="font-semibold">Add emails</h2>
        <label className="mt-2 block text-sm" htmlFor="paste">Paste one or many @iitk.ac.in emails</label>
        <textarea id="paste" rows={6} className="input mt-1" value={paste} onChange={(e) => setPaste(e.target.value)}
          placeholder={'a@iitk.ac.in\nb@iitk.ac.in'} />
        <label className="mt-3 block text-sm" htmlFor="note">Note (optional)</label>
        <input id="note" className="input mt-1" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Y23 CSE seniors" />
        <button className="btn-primary mt-3" disabled={busy || !paste.trim()} onClick={add}>
          {busy ? 'Adding…' : 'Add to access list'}
        </button>
        {msg && <p role="status" className={`mt-3 text-sm ${msg.bad ? 'text-red-600' : 'text-green-700 dark:text-green-400'}`}>{msg.text}</p>}
      </section>

      <section>
        <h2 className="font-semibold">Allowed now ({rows.length})</h2>
        <input className="input mt-2" aria-label="Search allowed emails" placeholder="Search emails" value={q} onChange={(e) => setQ(e.target.value)} />
        <ul className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
          {shown.map((r) => (
            <li key={r.email} className="flex items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm">{r.email}</p>
                {r.note && <p className="truncate text-xs text-zinc-500">{r.note}</p>}
              </div>
              <button className="text-sm text-red-600 hover:underline" onClick={() => remove(r.email)}>Remove</button>
            </li>
          ))}
          {!shown.length && (
            <li className="py-4 text-sm text-zinc-500">{rows.length ? 'No emails match your search.' : 'No one is on the list yet. Add emails on the left.'}</li>
          )}
        </ul>
      </section>
    </div>
  )
}

function Submissions() {
  const [rows, setRows] = useState([])
  const [selectedIds, setSelectedIds] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const { isAdmin, user } = useAuth()

  function setPendingRows(nextRows) {
    setRows(nextRows)
    const pendingIds = new Set(nextRows.map((row) => row.id))
    setSelectedIds((current) => current.filter((id) => pendingIds.has(id)))
  }

  useEffect(() => {
    if (!db) {
      setError('Firebase is not configured.')
      return
    }
    const pendingQuery = query(collection(db, 'experiences'), where('status', '==', 'pending'), orderBy('createdAt', 'desc'))
    let active = true
    getDocsFromServer(pendingQuery).then((snapshot) => {
      if (active) setPendingRows(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })))
    }).catch((e) => {
      if (active) setError(`Could not load submissions: ${e.message}`)
    })
    const stop = onSnapshot(
      pendingQuery,
      { includeMetadataChanges: true },
      (snapshot) => {
        if (snapshot.metadata.fromCache) return
        setPendingRows(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })))
        setError('')
      },
      (e) => setError(`Could not load submissions: ${e.message}`)
    )
    return () => {
      active = false
      stop()
    }
  }, [])

  async function downloadCsv() {
    try {
      let firestoreRows = []
      if (db) {
        const snapshot = await getDocs(query(collection(db, 'experiences'), orderBy('createdAt', 'desc')))
        firestoreRows = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))
      }

      const uniqueRows = firestoreRows

      if (!uniqueRows.length) {
        setError('There are no submissions to export.')
        return
      }

      const headers = ['Name', 'Gmail', 'Mobile', 'Branch', 'Graduation year', 'Company', 'Role', 'Location', 'CTC', 'Offer type', 'Hiring mode', 'Experience overview', 'Interview rounds', 'Round details', 'Preparation plan', 'Resource links', 'Resource suggestions', 'Advice', 'Status', 'Submitted at']
      const values = uniqueRows.map((row) => [
        row.senior?.anonymous ? 'Anonymous' : row.senior?.name,
        row.senior?.gmail,
        row.senior?.mobile,
        row.senior?.branch,
        row.senior?.graduationYear,
        row.placement?.company,
        row.role || row.placement?.role,
        row.placement?.location,
        row.placement?.ctc,
        row.placement?.offerType,
        row.placement?.hiringMode,
        row.summary,
        row.interview?.rounds?.join(' | '),
        row.interview?.details,
        row.preparation?.plan,
        Array.isArray(row.preparation?.resources) ? row.preparation.resources.join(' | ') : '',
        row.preparation?.resourceSuggestions || (typeof row.preparation?.resources === 'string' ? row.preparation.resources : ''),
        row.advice,
        row.status,
        row.createdAt?.toDate?.() || row.createdAt,
      ])

      const escapeCsv = (value) => {
        const text = value == null ? '' : String(value)
        const safeText = /^[=+@\-]/.test(text) ? `'${text}` : text
        return `"${safeText.replaceAll('"', '""')}"`
      }
      const csv = '\ufeff' + [headers, ...values].map((line) => line.map(escapeCsv).join(',')).join('\r\n')
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url
      link.download = `daan-placement-submissions-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setError('')
    } catch (e) {
      setError(`Could not export submissions: ${e.message}`)
    }
  }

  async function review(row, status) {
    setBusy(row.id)
    try {
      const reference = doc(db, 'experiences', row.id)
      const snapshot = await getDocFromServer(reference)
      if (!snapshot.exists()) {
        setRows((currentRows) => currentRows.filter((item) => item.id !== row.id))
        setError('This submission no longer exists in Firestore. Remove the stale entry and ask the senior to resubmit.')
        return
      }
      await updateDoc(reference, { status, reviewedAt: serverTimestamp() })
    } catch (e) { setError(e.message) }
    finally { setBusy('') }
  }

  const allSelected = rows.length > 0 && rows.every((row) => selectedIds.includes(row.id))
  const selectedCount = rows.filter((row) => selectedIds.includes(row.id)).length

  function toggleSelected(id) {
    setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }

  function toggleAllSelected() {
    setSelectedIds(allSelected ? [] : rows.map((row) => row.id))
  }

  async function approveSelected() {
    const selectedRows = rows.filter((row) => selectedIds.includes(row.id))
    if (!selectedRows.length) return
    setBusy('bulk')
    try {
      for (let index = 0; index < selectedRows.length; index += 450) {
        const batch = writeBatch(db)
        selectedRows.slice(index, index + 450).forEach((row) => {
          batch.update(doc(db, 'experiences', row.id), { status: 'approved', reviewedAt: serverTimestamp() })
        })
        await batch.commit()
      }
      setSelectedIds([])
      setError('')
    } catch (e) {
      setError(`Could not approve selected submissions: ${e.message}`)
    } finally {
      setBusy('')
    }
  }

  async function remove(row) {
    if (!window.confirm(`Permanently delete ${row.placement?.company || 'this submission'}? This cannot be undone.`)) return
    setBusy(row.id)
    try {
      const reference = doc(db, 'experiences', row.id)
      const batch = writeBatch(db)
      batch.set(doc(db, 'deletedExperiences', row.id), {
        deletedAt: serverTimestamp(),
        deletedBy: user.email,
      })
      batch.delete(reference)
      await batch.commit()
      const deleted = await getDocFromServer(reference)
      if (deleted.exists()) {
        throw new Error('Firestore still returns this document after deletion.')
      }
      setRows((currentRows) => currentRows.filter((item) => item.id !== row.id))
      setError('Deleted permanently from Firebase.')
    } catch (e) {
      setError(`Could not confirm deletion in Firebase: ${e.code ? `${e.code}: ` : ''}${e.message}`)
    } finally {
      setBusy('')
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Pending review ({rows.length})</h2>
        <button className="btn-primary" onClick={downloadCsv}>Download Excel CSV</button>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-y border-zinc-200 py-3 dark:border-zinc-800">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={allSelected} onChange={toggleAllSelected} disabled={!rows.length || Boolean(busy)} />
          Select all pending
        </label>
        <button className="btn-primary" onClick={approveSelected} disabled={!selectedCount || Boolean(busy)}>
          {busy === 'bulk' ? 'Approving…' : `Approve selected (${selectedCount})`}
        </button>
      </div>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <div className="mt-3 space-y-3">
        {rows.map((row) => (
          <article key={row.id} className="border border-zinc-200 p-4 dark:border-zinc-800">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={selectedIds.includes(row.id)} onChange={() => toggleSelected(row.id)} disabled={Boolean(busy)} aria-label={`Select ${row.placement?.company || 'submission'}`} />
                  Select submission
                </label>
                <h3 className="font-semibold">{row.placement?.company} · {row.role}</h3>
                <p className="mt-1 text-sm text-zinc-500">
                  by {row.senior?.anonymous ? 'Anonymous' : row.senior?.name || row.authorEmail || 'Unknown senior'}
                  {!row.senior?.anonymous && row.senior?.name && row.senior?.gmail ? ` · ${row.senior.gmail}` : ''}
                  {' · '}{formatDate(row.createdAt)}
                </p>
              </div>
              <div className="flex gap-2">
                <a className="btn-ghost" href={`/experience/${row.id}`}>Open</a>
                <button className="btn-primary" disabled={Boolean(busy)} onClick={() => review(row, 'approved')}>Approve</button>
                <button className="text-sm text-red-600 hover:underline" disabled={Boolean(busy)} onClick={() => review(row, 'rejected')}>Reject</button>
                {isAdmin && <button className="text-sm text-red-700 hover:underline" disabled={Boolean(busy)} onClick={() => remove(row)}>Delete permanently</button>}
              </div>
            </div>
            {row.summary && <p className="mt-3 line-clamp-3 text-sm text-zinc-600 dark:text-zinc-400">{row.summary}</p>}
          </article>
        ))}
        {!error && !rows.length && <p className="py-10 text-center text-sm text-zinc-500">No submissions are waiting for review.</p>}
      </div>
    </div>
  )
}

function CoAdmins() {
  const [coAdmins, setCoAdmins] = useState([])
  const [requests, setRequests] = useState([])
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState('')

  useEffect(() => {
    if (!db) return
    const stopCoAdmins = onSnapshot(collection(db, 'coAdmins'), (snapshot) => {
      setCoAdmins(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).sort((a, b) => a.id.localeCompare(b.id)))
    })
    const stopRequests = onSnapshot(query(collection(db, 'coAdminRequests'), orderBy('createdAt', 'desc')), (snapshot) => {
      setRequests(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).filter((item) => item.status === 'pending'))
    })
    return () => { stopCoAdmins(); stopRequests() }
  }, [])

  async function addCoAdmin(request = null) {
    const adminEmail = (request?.email || email).trim().toLowerCase()
    const adminName = (request?.name || name).trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
      setMessage('Enter a valid Gmail address.')
      return
    }
    if (adminEmail === (import.meta.env.VITE_OWNER_EMAIL || 'bsvkrn.test@gmail.com').toLowerCase()) {
      setMessage('The primary owner cannot also be a co-admin.')
      return
    }

    setBusy(request?.id || adminEmail)
    try {
      await setDoc(doc(db, 'coAdmins', adminEmail), {
        name: adminName,
        email: adminEmail,
        status: 'active',
        permissions: ['review_submissions', 'export_submissions'],
        addedAt: serverTimestamp(),
      })
      if (request) await updateDoc(doc(db, 'coAdminRequests', request.id), { status: 'approved', reviewedAt: serverTimestamp() })
      setEmail('')
      setName('')
      setMessage(request ? 'Co-admin approved.' : 'Co-admin added.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy('')
    }
  }

  async function setStatus(row, status) {
    setBusy(row.id)
    try {
      await updateDoc(doc(db, 'coAdmins', row.id), { status, suspendedAt: status === 'suspended' ? serverTimestamp() : null })
      setMessage(status === 'suspended' ? 'Co-admin suspended.' : 'Co-admin restored.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy('')
    }
  }

  async function remove(row) {
    if (!window.confirm(`Remove ${row.id}?`)) return
    setBusy(row.id)
    try {
      await deleteDoc(doc(db, 'coAdmins', row.id))
      setMessage('Co-admin removed.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy('')
    }
  }

  async function rejectRequest(request) {
    setBusy(request.id)
    try {
      await updateDoc(doc(db, 'coAdminRequests', request.id), { status: 'rejected', reviewedAt: serverTimestamp() })
      setMessage('Request rejected.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <section>
        <h2 className="font-semibold">Add co-admin</h2>
        <div className="mt-3 space-y-3">
          <Field label="Name"><input className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Co-admin name" /></Field>
          <Field label="Gmail"><input className="input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="coadmin@gmail.com" /></Field>
          <button className="btn-primary" disabled={busy === email} onClick={() => addCoAdmin()}>Add active co-admin</button>
        </div>

        <h2 className="mt-8 font-semibold">Pending requests ({requests.length})</h2>
        <div className="mt-3 space-y-3">
          {requests.map((request) => (
            <article key={request.id} className="border border-zinc-200 p-3 dark:border-zinc-800">
              <p className="font-medium">{request.name}</p>
              <p className="text-sm text-zinc-500">{request.email}</p>
              <p className="mt-2 text-sm">{request.reason}</p>
              <div className="mt-3 flex gap-3">
                <button className="text-sm font-medium text-green-700" disabled={busy === request.id} onClick={() => addCoAdmin(request)}>Approve</button>
                <button className="text-sm text-red-600" disabled={busy === request.id} onClick={() => rejectRequest(request)}>Reject</button>
              </div>
            </article>
          ))}
          {!requests.length && <p className="text-sm text-zinc-500">No pending co-admin requests.</p>}
        </div>
      </section>

      <section>
        <h2 className="font-semibold">Co-admins ({coAdmins.length})</h2>
        <div className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
          {coAdmins.map((row) => (
            <article key={row.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{row.name || row.email}</p>
                <p className="truncate text-sm text-zinc-500">{row.id}</p>
              </div>
              <div className="flex gap-3 text-sm">
                {row.status === 'active'
                  ? <button className="text-amber-700" disabled={busy === row.id} onClick={() => setStatus(row, 'suspended')}>Suspend</button>
                  : <button className="text-green-700" disabled={busy === row.id} onClick={() => setStatus(row, 'active')}>Restore</button>}
                <button className="text-red-600" disabled={busy === row.id} onClick={() => remove(row)}>Remove</button>
              </div>
            </article>
          ))}
          {!coAdmins.length && <p className="py-4 text-sm text-zinc-500">No co-admins added.</p>}
        </div>
      </section>
      {message && <p role="status" className="text-sm md:col-span-2">{message}</p>}
    </div>
  )
}

function Field({ label, children }) {
  return <label className="block text-sm"><span className="mb-1 block font-medium">{label}</span>{children}</label>
}
