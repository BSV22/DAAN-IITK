import { useState } from 'react'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase'

const initial = { name: '', email: '', reason: '' }

export default function CoAdminRequest() {
  const [form, setForm] = useState(initial)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    const email = form.email.trim().toLowerCase()
    if (!form.name.trim() || !email || !form.reason.trim()) {
      setError('Name, Gmail, and reason are required.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid Gmail address.')
      return
    }
    if (!db) {
      setError('Firebase is not configured.')
      return
    }

    try {
      await addDoc(collection(db, 'coAdminRequests'), {
        name: form.name.trim(),
        email,
        reason: form.reason.trim(),
        status: 'pending',
        createdAt: serverTimestamp(),
      })
      setSubmitted(true)
      setForm(initial)
    } catch (submissionError) {
      setError(submissionError.message)
    }
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-xl py-10 text-center">
        <h1 className="text-2xl font-bold">Request submitted</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">The primary admin will review your co-admin request.</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-bold">Request co-admin access</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Co-admins can approve placement submissions and export records.</p>
      <form onSubmit={submit} className="mt-6 space-y-4 border border-zinc-200 p-5 dark:border-zinc-800">
        <Field label="Full name" required><input className="input" name="name" value={form.name} onChange={update} required /></Field>
        <Field label="Gmail" required><input className="input" type="email" name="email" value={form.email} onChange={update} required /></Field>
        <Field label="Why should you be a co-admin?" required><textarea className="input" name="reason" rows={5} value={form.reason} onChange={update} required /></Field>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button className="btn-primary" type="submit">Submit request</button>
      </form>
    </div>
  )
}

function Field({ label, required = false, children }) {
  return <label className="block text-sm"><span className="mb-1 block font-medium">{label}{required && <span className="ml-1 text-red-600">*</span>}</span>{children}</label>
}
