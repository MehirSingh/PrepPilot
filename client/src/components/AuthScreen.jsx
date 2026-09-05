import { useState } from 'react'
import { ArrowRight, BrainCircuit, LoaderCircle } from 'lucide-react'
import { useAuth } from '../context/useAuth.js'

const screenStyle = {
  minHeight: '100vh',
  display: 'grid',
  placeItems: 'center',
  padding: '32px 20px',
  background: '#f5f2ec',
  color: '#1d2928',
}

const cardStyle = {
  width: 'min(100%, 430px)',
  padding: '40px',
  border: '1px solid rgba(29, 41, 40, 0.12)',
  borderRadius: '8px',
  background: '#fffdf9',
  boxShadow: '0 24px 70px rgba(29, 41, 40, 0.12)',
}

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  marginTop: '8px',
  padding: '13px 14px',
  border: '1px solid rgba(29, 41, 40, 0.2)',
  borderRadius: '4px',
  background: '#fffdf9',
  color: '#1d2928',
  font: 'inherit',
}

export default function AuthScreen() {
  const { signIn, signUp, authError } = useAuth()
  const [mode, setMode] = useState('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  const isSignIn = mode === 'sign-in'

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    setIsSubmitting(true)

    try {
      const result = isSignIn
        ? await signIn(email, password)
        : await signUp(email, password)

      if (result?.error) setFormError(result.error.message || 'Authentication failed. Please try again.')
    } catch (error) {
      setFormError(error.message || 'Authentication failed. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function toggleMode() {
    setMode(isSignIn ? 'sign-up' : 'sign-in')
    setFormError('')
  }

  const errorMessage = formError || authError

  return (
    <main style={screenStyle}>
      <section style={cardStyle} aria-labelledby="auth-title">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '28px', fontWeight: 700, letterSpacing: '0.02em' }}>
          <span style={{ display: 'grid', placeItems: 'center', width: '34px', height: '34px', borderRadius: '50%', background: '#1d2928', color: '#f4c95d' }}><BrainCircuit size={18} /></span>
          PrepPilot
        </div>
        <p style={{ margin: '0 0 8px', color: '#d26954', fontSize: '12px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>Interview practice, tuned to you</p>
        <h1 id="auth-title" style={{ margin: '0 0 10px', fontSize: 'clamp(28px, 7vw, 40px)', lineHeight: 1.05 }}>{isSignIn ? 'Welcome back.' : 'Start your practice.'}</h1>
        <p style={{ margin: '0 0 28px', color: '#60706d', lineHeight: 1.6 }}>{isSignIn ? 'Sign in to continue building your interview edge.' : 'Create an account to make every practice rep count.'}</p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="auth-email" style={{ display: 'block', marginBottom: '18px', fontSize: '14px', fontWeight: 700 }}>
            Email
            <input id="auth-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required style={inputStyle} />
          </label>
          <label htmlFor="auth-password" style={{ display: 'block', marginBottom: '18px', fontSize: '14px', fontWeight: 700 }}>
            Password
            <input id="auth-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={isSignIn ? 'current-password' : 'new-password'} minLength="6" required style={inputStyle} />
          </label>
          {errorMessage && <p role="alert" style={{ margin: '0 0 18px', color: '#b54735', fontSize: '14px', lineHeight: 1.5 }}>{errorMessage}</p>}
          <button type="submit" disabled={isSubmitting} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%', padding: '14px 18px', border: 0, borderRadius: '4px', background: '#1d2928', color: '#fffdf9', font: 'inherit', fontWeight: 700, cursor: isSubmitting ? 'wait' : 'pointer', opacity: isSubmitting ? 0.7 : 1 }}>
            {isSubmitting ? <><LoaderCircle size={16} className="auth-spinner" /> {isSignIn ? 'Signing in...' : 'Creating account...'}</> : <>{isSignIn ? 'Sign in' : 'Sign up'} <ArrowRight size={16} /></>}
          </button>
        </form>
        <p style={{ margin: '24px 0 0', textAlign: 'center', color: '#60706d', fontSize: '14px' }}>
          {isSignIn ? 'New to PrepPilot?' : 'Already have an account?'}{' '}
          <button type="button" onClick={toggleMode} style={{ padding: 0, border: 0, background: 'transparent', color: '#147d78', font: 'inherit', fontWeight: 700, cursor: 'pointer' }}>
            {isSignIn ? 'Create an account' : 'Sign in'}
          </button>
        </p>
      </section>
    </main>
  )
}