import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const hasSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey)
export const supabase = hasSupabaseConfig
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

const LOCAL_SESSION_KEY = 'preppilot.local.session'

function getLocalUser() {
  try {
    const storedSession = window.localStorage.getItem(LOCAL_SESSION_KEY)
    return storedSession ? JSON.parse(storedSession) : null
  } catch {
    return null
  }
}

export const localAuth = {
  getSession() {
    return Promise.resolve({ data: { session: getLocalUser() }, error: null })
  },
  signInWithPassword({ email, password }) {
    const session = {
      access_token: 'local-development-token',
      user: { id: 'local-user', email },
    }
    window.localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(session))
    return Promise.resolve({ data: { session, user: session.user }, error: null })
  },
  signUp({ email, password }) {
    return this.signInWithPassword({ email, password })
  },
  signOut() {
    window.localStorage.removeItem(LOCAL_SESSION_KEY)
    return Promise.resolve({ error: null })
  },
  onAuthStateChange(callback) {
    return { data: { subscription: { unsubscribe: () => {}, callback } } }
  },
}

export const authClient = hasSupabaseConfig
  ? {
      async getSession() {
        return supabase.auth.getSession()
      },
      async signInWithPassword({ email, password }) {
        return supabase.auth.signInWithPassword({ email, password })
      },
      async signUp({ email, password }) {
        return supabase.auth.signUp({ email, password })
      },
      async signOut() {
        return supabase.auth.signOut()
      },
      onAuthStateChange(callback) {
        return supabase.auth.onAuthStateChange(callback)
      },
    }
  : localAuth
