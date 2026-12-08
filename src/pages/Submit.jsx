import { useState } from 'react'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase'
import { slugify } from '../utils'

const initial = {
  anonymous: false, name: '', gmail: '', mobile: '', branchCategory: '', branchOther: '', graduationYear: '',
  company: '', roleCategory: '', roleOther: '', location: '', ctc: '', cpiCutoff: '', offerType: 'Placement', hiringMode: 'On-campus',
  summary: '', rounds: '', roundDetails: '', preparation: '', resources: '', resourceSuggestions: '', advice: '', consent: false,
}

export default function Submit() {
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  function update(event) {
    const { name, value, type, checked } = event.target
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const branch = form.branchCategory === 'Other' ? form.branchOther.trim() : form.branchCategory
    const role = form.roleCategory === 'Other' ? form.roleOther.trim() : form.roleCategory
    if ((!form.anonymous && (!form.name.trim() || !form.gmail.trim() || !form.mobile.trim())) || !branch || !form.graduationYear) {
      setError(form.anonymous ? 'Branch and graduation year are required.' : 'Name, Gmail, mobile number, branch, and graduation year are required.')
      return
    }
    if (!role) {
      setError('Please choose a role or enter a custom role.')
      return
    }
    if (!form.anonymous && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.gmail)) {
      setError('Enter a valid Gmail address.')
      return
    }
    if (!form.anonymous && !/^[+()?\d][\d ()-]{7,14}$/.test(form.mobile)) {
      setError('Enter a valid mobile number.')
      return
    }
    if (!form.company.trim() || !form.summary.trim() || !form.roundDetails.trim()) {
      setError('Company, role, interview overview, and round details are required.')
      return
    }
    if (!form.consent) {
      setError('Please confirm permission to share this experience.')
      return
    }

    const resourceLinks = form.resources.split(/\r?\n/).map((item) => item.trim()).filter(Boolean)
    const hasInvalidResourceLink = resourceLinks.some((item) => {
      try {
        return !['http:', 'https:'].includes(new URL(item).protocol)
      } catch {
        return true
      }
    })
    if (hasInvalidResourceLink) {
      setError('Resources must be valid http or https links, one per line.')
      return
    }

    const record = {
      id: crypto.randomUUID ? crypto.randomUUID() : `exp-${Date.now()}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
      senior: {
        anonymous: form.anonymous,
        ...(!form.anonymous ? {
          name: form.name.trim(), gmail: form.gmail.trim().toLowerCase(), mobile: form.mobile.trim(),
        } : {}),
        branch, branchCategory: form.branchCategory, graduationYear: form.graduationYear,
      },
      placement: {
        company: form.company.trim(), companySlug: slugify(form.company), role,
        category: form.roleCategory, cpiCutoff: form.cpiCutoff === '' ? null : Number(form.cpiCutoff),
        location: form.location.trim(), ctc: form.ctc.trim(), offerType: form.offerType,
        hiringMode: form.hiringMode,
      },
      role,
      summary: form.summary.trim(),
      interview: {
        rounds: form.rounds.split('\n').map((item) => item.trim()).filter(Boolean),
        details: form.roundDetails.trim(),
      },
      preparation: {
        plan: form.preparation.trim(),
        resources: resourceLinks,
        resourceSuggestions: form.resourceSuggestions.trim(),
      },
      advice: form.advice.trim(),
    }

    setBusy(true)
    try {
      if (db) {
        const firestoreRecord = { ...record }
        delete firestoreRecord.id
        const reference = await addDoc(collection(db, 'experiences'), {
          ...firestoreRecord,
          authorUid: 'public-form',
          ...(!form.anonymous ? { authorEmail: record.senior.gmail } : {}),
          createdAt: serverTimestamp(),
        })
        record.id = reference.id
      }

      setSubmitted(true)
      setForm(initial)
    } catch (submissionError) {
      setError(submissionError.message)
    } finally {
      setBusy(false)
    }
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-xl py-10 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-green-100 text-xl text-green-700">✓</div>
        <h1 className="mt-5 text-2xl font-bold">Experience submitted</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Thank you for helping the DAAN IITK community prepare.</p>
        <button className="btn-primary mt-6" onClick={() => setSubmitted(false)}>Share another experience</button>
      </div>
    )
  }

  return (
    <div>
      <div className="border-b border-zinc-200 pb-5 dark:border-zinc-800">
        <p className="text-sm font-semibold text-brand dark:text-brand-dark">DAAN IITK · Guidance form</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Placement guidance by seniors</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">Share your process, interview rounds, preparation plan, and honest advice for juniors.</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
        <aside className="h-fit lg:sticky lg:top-6">
          <Section title="1. Senior details">
            <label className="flex items-start gap-3 text-sm leading-5">
              <input className="mt-0.5 h-4 w-4" type="checkbox" name="anonymous" checked={form.anonymous} onChange={update} />
              <span>Submit anonymously (your name, email, and mobile number won’t be collected).</span>
            </label>
            {!form.anonymous && <>
              <Field label="Full name" required><input className="input" name="name" value={form.name} onChange={update} placeholder="Your name" required /></Field>
              <Field label="Gmail" required><input className="input" type="email" name="gmail" value={form.gmail} onChange={update} placeholder="name@gmail.com" required /></Field>
              <Field label="Mobile number" required><input className="input" type="tel" name="mobile" value={form.mobile} onChange={update} placeholder="+91 XXXXX XXXXX" required /></Field>
            </>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Branch (open to)" required>
                <select className="input" name="branchCategory" value={form.branchCategory} onChange={update} required>
                  <option value="">Select branch</option><option>Circuital</option><option>Non-circuital</option><option>All</option><option>Other</option>
                </select>
                {form.branchCategory === 'Other' && <input className="input mt-2" name="branchOther" value={form.branchOther} onChange={update} placeholder="Enter branch" required />}
              </Field>
              <Field label="Graduation year" required><input className="year-input input" type="number" name="graduationYear" value={form.graduationYear} onChange={update} placeholder="2026" min="1950" max="2100" step="1" required /></Field>
            </div>
          </Section>
        </aside>

        <div className="space-y-6">
          <Section title="2. Offer details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Company" required><input className="input" name="company" value={form.company} onChange={update} placeholder="Company name" required /></Field>
              <Field label="Role" required>
                <select className="input" name="roleCategory" value={form.roleCategory} onChange={update} required>
                  <option value="">Select role</option><option>Data-AI</option><option>SDE</option><option>Quant</option><option>Finance</option><option>Consult</option><option>Other</option>
                </select>
                {form.roleCategory === 'Other' && <input className="input mt-2" name="roleOther" value={form.roleOther} onChange={update} placeholder="Enter role" required />}
              </Field>
              <Field label="Location"><input className="input" name="location" value={form.location} onChange={update} placeholder="Bangalore" /></Field>
              <Field label="CTC / stipend"><input className="input" name="ctc" value={form.ctc} onChange={update} placeholder="₹ LPA or monthly stipend" /></Field>
              <Field label="CPI cutoff"><input className="input" type="number" name="cpiCutoff" value={form.cpiCutoff} onChange={update} placeholder="e.g. 7.5" min="0" max="10" step="0.01" /></Field>
              <Field label="Offer type"><select className="input" name="offerType" value={form.offerType} onChange={update}><option>Placement</option><option>Internship</option><option>PPO</option></select></Field>
              <Field label="Hiring mode"><select className="input" name="hiringMode" value={form.hiringMode} onChange={update}><option>On-campus</option><option>Off-campus</option><option>Referral</option></select></Field>
            </div>
          </Section>

          <Section title="3. Interview experience">
            <Field label="Experience overview" required><textarea className="input" name="summary" rows={4} value={form.summary} onChange={update} placeholder="Briefly describe the process and your experience" required /></Field>
            <Field label="Interview rounds (one per line)"><textarea className="input" name="rounds" rows={5} value={form.rounds} onChange={update} placeholder="Online assessment\nTechnical interview 1\nTechnical interview 2\nHR interview" /></Field>
            <Field label="Questions and round details" required><textarea className="input" name="roundDetails" rows={5} value={form.roundDetails} onChange={update} placeholder="Topics asked, sample questions, difficulty, and takeaways" required /></Field>
          </Section>

          <Section title="4. Preparation and advice">
            <Field label="Preparation plan"><textarea className="input" name="preparation" rows={4} value={form.preparation} onChange={update} placeholder="Timeline, subjects, practice strategy" /></Field>
            <Field label="Resources (links / PDFs only)"><textarea className="input" name="resources" rows={3} value={form.resources} onChange={update} placeholder="https://example.com/resource\nhttps://example.com/guide.pdf" /></Field>
            <Field label="Resource suggestions (text)"><textarea className="input" name="resourceSuggestions" rows={3} value={form.resourceSuggestions} onChange={update} placeholder="Books, courses, topics, or other recommendations" /></Field>
            <Field label="Advice for juniors"><textarea className="input" name="advice" rows={4} value={form.advice} onChange={update} placeholder="What should juniors do differently?" /></Field>
          </Section>

          <label className="flex items-start gap-3 text-sm leading-5">
            <input className="mt-0.5 h-4 w-4" type="checkbox" name="consent" checked={form.consent} onChange={update} />
            <span>I confirm this information is accurate and I agree to share it with the DAAN IITK community.</span>
          </label>

          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button className="btn-primary w-full sm:w-auto" disabled={busy}>{busy ? 'Submitting…' : 'Submit placement experience'}</button>
        </div>
      </form>
    </div>
  )
}

function Section({ title, children }) {
  return <section className="border border-zinc-200 p-4 sm:p-5 dark:border-zinc-800"><h2 className="font-semibold">{title}</h2><div className="mt-4 space-y-4">{children}</div></section>
}

function Field({ label, required = false, children }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">
        {label}{required && <span className="ml-1 text-red-600" aria-label="required">*</span>}
      </span>
      {children}
    </label>
  )
}
