import { useEffect, useMemo, useState } from 'react'
import { authClient, hasSupabaseConfig } from '../lib/auth'
import { AuthContext } from './auth-context.js'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined)
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    let isMounted = true

    authClient.getSession().then(({ data, error }) => {
      if (!isMounted) return
      if (error) setAuthError(error.message)
      setSession(data.session)
    })

    if (!hasSupabaseConfig) return () => { isMounted = false }

    const { data: authListener } = authClient.onAuthStateChange((_event, nextSession) => {
      if (isMounted) setSession(nextSession)
    })

    return () => {
      isMounted = false
      authListener.subscription.unsubscribe()
    }
  }, [])

  const value = useMemo(() => ({
    session,
    user: session?.user ?? null,
    authError,
    isConfigured: hasSupabaseConfig,
    async signIn(email, password) {
      setAuthError('')
      const { data, error } = await authClient.signInWithPassword({ email, password })
      if (error) {
        setAuthError(error.message)
        return { error }
      }
      setSession(data.session)
      return { error: null }
    },
    async signUp(email, password) {
      setAuthError('')
      const { data, error } = await authClient.signUp({ email, password })
      if (error) {
        setAuthError(error.message)
        return { error }
      }
      setSession(data.session)
      return { error: null }
    },
    async signOut() {
      const { error } = await authClient.signOut()
      if (error) {
        setAuthError(error.message)
        return { error }
      }
      setSession(null)
      return { error: null }
    },
  }), [authError, session])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

