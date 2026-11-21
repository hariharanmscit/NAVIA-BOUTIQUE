import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api, { PROFILE_KEY, TOKEN_KEY, errorMessage } from '../lib/api'

const AuthContext = createContext(null)

function readStored() {
  const token = localStorage.getItem(TOKEN_KEY)
  const saved = localStorage.getItem(PROFILE_KEY)
  if (!token || !saved) return null
  try {
    return JSON.parse(saved)
  } catch {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(PROFILE_KEY)
    return null
  }
}

export function AuthProvider({ children }) {
  const [profile, setProfile] = useState(readStored)
  const [loading] = useState(false)

  useEffect(() => {
    const onLogout = () => setProfile(null)
    window.addEventListener('navia:logout', onLogout)
    return () => window.removeEventListener('navia:logout', onLogout)
  }, [])

  const persist = (data) => {
    localStorage.setItem(TOKEN_KEY, data.token)
    localStorage.setItem(PROFILE_KEY, JSON.stringify(data.profile))
    setProfile(data.profile)
  }

  const signUp = async (email, password, fullName) => {
    try {
      const { data } = await api.post('/auth/register', { email, password, fullName })
      persist(data)
      return data
    } catch (err) {
      throw new Error(errorMessage(err, 'Could not create your account'))
    }
  }

  const signIn = async (email, password) => {
    try {
      const { data } = await api.post('/auth/login', { email, password })
      persist(data)
      return data
    } catch (err) {
      throw new Error(errorMessage(err, 'Could not sign in'))
    }
  }

  const signOut = useCallback(async () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(PROFILE_KEY)
    setProfile(null)
  }, [])

  const updateProfile = async (changes) => {
    const { data } = await api.put('/profile/me', changes)
    const merged = { ...profile, ...data }
    localStorage.setItem(PROFILE_KEY, JSON.stringify(merged))
    setProfile(merged)
    return merged
  }

  const value = {
    user: profile,
    profile,
    isAdmin: profile?.role === 'admin',
    loading,
    signUp,
    signIn,
    signOut,
    updateProfile,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
