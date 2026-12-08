import { createContext, useContext, useEffect, useState } from 'react'
import { getRedirectResult, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db, provider } from './firebase'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading')
  const [isOwner, setIsOwner] = useState(false)
  const [isCoAdmin, setIsCoAdmin] = useState(false)
  const [deniedReason, setDeniedReason] = useState('')
  const ownerEmail = (import.meta.env.VITE_OWNER_EMAIL || 'bsvkrn.test@gmail.com').toLowerCase()

  useEffect(() => {
    if (!auth || !db) {
      setStatus('denied')
      setDeniedReason('Firebase authentication is not configured.')
      return
    }

    getRedirectResult(auth).catch((error) => {
      setDeniedReason(error.message)
      setStatus('denied')
    })

    return onAuthStateChanged(auth, async (nextUser) => {
      if (!nextUser) {
        setUser(null)
        setIsOwner(false)
        setIsCoAdmin(false)
        setStatus('signedOut')
        return
      }

      const email = (nextUser.email || '').toLowerCase()
      if (email === ownerEmail) {
        setUser(nextUser)
        setIsOwner(true)
        setIsCoAdmin(false)
        setStatus('ok')
        return
      }

      try {
        const coAdmin = await getDoc(doc(db, 'coAdmins', email))
        if (coAdmin.exists() && coAdmin.data().status === 'active') {
          setUser(nextUser)
          setIsOwner(false)
          setIsCoAdmin(true)
          setStatus('ok')
          return
        }
      } catch (error) {
        setDeniedReason(error.message)
      }

      setUser(null)
      setIsOwner(false)
      setIsCoAdmin(false)
      setStatus('denied')
      setDeniedReason('This account is not an active admin.')
      await signOut(auth)
    })
  }, [ownerEmail])

  async function signIn() {
    setDeniedReason('')
    await signInWithPopup(auth, provider)
  }

  async function logOut() {
    await signOut(auth)
  }

  return (
    <Ctx.Provider value={{
      user,
      status,
      isOwner,
      isCoAdmin,
      isAdmin: isOwner || isCoAdmin,
      deniedReason,
      signIn,
      logOut,
    }}>
      {children}
    </Ctx.Provider>
  )
}
