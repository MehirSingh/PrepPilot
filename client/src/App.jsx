import { useEffect, useState } from 'react'
import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  BrainCircuit,
  ChevronRight,
  CircleHelp,
  FileText,
  LayoutDashboard,
  Mic,
  Play,
  Settings,
  Sparkles,
  Target,
  UserRound,
  X,
} from 'lucide-react'
import { useAuth } from './context/useAuth.js'
import './App.css'

const navItems = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'My interviews', icon: Mic },
  { label: 'Progress', icon: BarChart3 },
  { label: 'Practice library', icon: BookOpen },
]

const skillProgress = [
  { name: 'Technical depth', value: 78, change: '+9%', color: 'teal' },
  { name: 'Answer structure', value: 71, change: '+14%', color: 'coral' },
  { name: 'Conciseness', value: 64, change: '+6%', color: 'yellow' },
]

const recentInterviews = [
  ['Frontend architecture', 'Technical', '84', 'Yesterday', 'teal'],
  ['Behavioral deep dive', 'Behavioral', '78', 'Aug 14', 'coral'],
  ['React fundamentals', 'Technical', '73', 'Aug 09', 'yellow'],
]

function App() {
  const { session } = useAuth()

  if (session === undefined) return <div className="auth-loading">Preparing your workspace...</div>
  if (!session) return <AuthScreen />

  return <Dashboard />
}

function AuthScreen() {
  const { authError, isConfigured, signIn, signUp } = useAuth()
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setIsSubmitting(true)
    if (mode === 'signin') await signIn(email, password)
    else await signUp(email, password)
    setIsSubmitting(false)
  }

  return (
    <main className="auth-shell">
      <section className="auth-story">
        <div className="brand-lockup"><div className="brand-mark"><BrainCircuit size={19} strokeWidth={2.5} /></div><span>PrepPilot</span></div>
        <div className="auth-story-copy"><span className="eyebrow">Your next opportunity starts here</span><h1>Practice with purpose<span className="headline-period">.</span></h1><p>Personalized mock interviews that turn your experience into confident, clear answers.</p><div className="auth-proof"><span><strong>82</strong> readiness score</span><span><strong>14</strong> points gained</span></div></div>
        <span className="auth-footer">A calmer way to get interview-ready.</span>
      </section>
      <section className="auth-form-panel"><div className="auth-form-wrap"><div className="mobile-brand"><div className="brand-mark"><BrainCircuit size={19} strokeWidth={2.5} /></div><span>PrepPilot</span></div><div className="auth-heading"><span className="eyebrow">{mode === 'signin' ? 'Welcome back' : 'Start your practice loop'}</span><h2>{mode === 'signin' ? 'Sign in to your workspace' : 'Create your workspace'}</h2><p>{mode === 'signin' ? 'Pick up where your last rep left off.' : 'A few focused reps can change your next interview.'}</p></div><form onSubmit={handleSubmit}><label htmlFor="email">Email address<input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" required /></label><label htmlFor="password">Password<input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" minLength="6" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required /></label>{authError && <p className="auth-error" role="alert">{authError}</p>}<button className="primary-button auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Opening workspace...' : mode === 'signin' ? 'Sign in' : 'Create account'} <ChevronRight size={16} /></button></form>{!isConfigured && <p className="local-mode-note"><span className="status-dot" /> Local development mode. Supabase credentials are not configured.</p>}<p className="auth-switch">{mode === 'signin' ? 'New to PrepPilot?' : 'Already have an account?'} <button type="button" onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>{mode === 'signin' ? 'Create an account' : 'Sign in'}</button></p></div></section>
    </main>
  )
}

function Dashboard() {
  const { user, session, isConfigured, signOut } = useAuth()
  const [activeNav, setActiveNav] = useState('Overview')
  const [isLaunchOpen, setIsLaunchOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isIntakeOpen, setIsIntakeOpen] = useState(false)
  const [apiStatus, setApiStatus] = useState('checking')
  const [profile, setProfile] = useState(null)
  const [profileForm, setProfileForm] = useState({ display_name: '', target_role: '', experience_level: '' })
  const [profileMessage, setProfileMessage] = useState('')
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [intake, setIntake] = useState(null)
  const [intakeForm, setIntakeForm] = useState({ resumeContent: '', jobDescription: '', jobTitle: '' })
  const [intakeMessage, setIntakeMessage] = useState('')
  const [isSavingIntake, setIsSavingIntake] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const displayName = profile?.display_name || user?.email?.split('@')[0] || 'Alex'
  const workspaceLabel = profile?.target_role || 'Frontend track'

  function openProfileEditor() {
    setProfileForm({
      display_name: profile?.display_name || displayName,
      target_role: profile?.target_role || '',
      experience_level: profile?.experience_level || '',
    })
    setProfileMessage('')
    setIsProfileOpen(true)
  }

  async function saveProfile(event) {
    event.preventDefault()
    setIsSavingProfile(true)
    setProfileMessage('')

    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(profileForm),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error?.message || 'Unable to save your profile.')
      setProfile(result.profile)
      setIsProfileOpen(false)
    } catch (error) {
      setProfileMessage(error.message)
    } finally {
      setIsSavingProfile(false)
    }
  }

  function openIntakeEditor() {
    setIntakeForm({
      resumeContent: intake?.resume?.content || '',
      jobDescription: intake?.jobDescription?.content || '',
      jobTitle: intake?.jobDescription?.title || '',
    })
    setIntakeMessage('')
    setIsIntakeOpen(true)
  }

  async function saveIntake(event) {
    event.preventDefault()
    setIsSavingIntake(true)
    setIntakeMessage('')

    try {
      const response = await fetch('/api/intake', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(intakeForm),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error?.message || 'Unable to save your interview materials.')
      setIntake({ resume: { content: intakeForm.resumeContent }, jobDescription: { content: intakeForm.jobDescription, title: intakeForm.jobTitle } })
      setIsIntakeOpen(false)
    } catch (error) {
      setIntakeMessage(error.message)
    } finally {
      setIsSavingIntake(false)
    }
  }

  async function runAnalysis() {
    setIsAnalyzing(true)
    setIntakeMessage('')

    try {
      const response = await fetch('/api/analysis/run', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error?.message || 'Unable to analyze your materials.')
      setIntake({
        resume: { ...intake.resume, analysis_status: 'complete', analysis: result.analysis.candidate },
        jobDescription: { ...intake.jobDescription, analysis_status: 'complete', analysis: { ...result.analysis.job, match: result.analysis.match } },
      })
      setIntakeMessage('Analysis complete. Your next questions will be tailored to this role.')
    } catch (error) {
      setIntakeMessage(error.message)
    } finally {
      setIsAnalyzing(false)
    }
  }

  useEffect(() => {
    fetch('/api/health')
      .then((response) => {
        if (!response.ok) throw new Error('API unavailable')
        return response.json()
      })
      .then(() => setApiStatus('online'))
      .catch(() => setApiStatus('offline'))
  }, [])

  useEffect(() => {
    if (!isConfigured || !session?.access_token) return undefined

    const controller = new AbortController()

    fetch('/api/profile', {
      headers: { Authorization: `Bearer ${session.access_token}` },
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error('Profile unavailable')
        return response.json()
      })
      .then(({ profile: nextProfile }) => setProfile(nextProfile))
      .catch((error) => {
        if (error.name !== 'AbortError') console.warn('Profile could not be loaded.')
      })

    return () => controller.abort()
  }, [isConfigured, session?.access_token])

  useEffect(() => {
    if (!isConfigured || !session?.access_token) return undefined

    const controller = new AbortController()
    fetch('/api/intake', {
      headers: { Authorization: `Bearer ${session.access_token}` },
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error('Intake unavailable')
        return response.json()
      })
      .then((nextIntake) => setIntake(nextIntake))
      .catch((error) => {
        if (error.name !== 'AbortError') console.warn('Interview materials could not be loaded.')
      })

    return () => controller.abort()
  }, [isConfigured, session?.access_token])

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup"><div className="brand-mark"><BrainCircuit size={19} strokeWidth={2.5} /></div><span>PrepPilot</span></div>
        <div className="workspace-switcher"><div className="avatar">{displayName.slice(0, 2).toUpperCase()}</div><div><strong>{displayName}</strong><span>{workspaceLabel}</span></div><ChevronRight size={16} className="muted-icon" /></div>
        <nav className="primary-nav" aria-label="Primary navigation"><span className="nav-label">Workspace</span>{navItems.map(({ label, icon: Icon }) => <button className={`nav-item ${activeNav === label ? 'active' : ''}`} key={label} onClick={() => setActiveNav(label)} type="button"><Icon size={17} /><span>{label}</span>{label === 'My interviews' && <span className="nav-count">4</span>}</button>)}</nav>
        <div className="sidebar-bottom"><div className="coach-note"><Sparkles size={16} /><p><strong>Coach insight</strong><br />Your technical clarity is trending up.</p></div><button className="nav-item" onClick={openProfileEditor} type="button"><Settings size={17} /><span>Settings</span></button><button className="nav-item" type="button"><CircleHelp size={17} /><span>Help center</span></button></div>
      </aside>

      <section className="content-area">
        <header className="topbar"><div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} /><strong>{activeNav}</strong></div><div className="topbar-actions"><span className={`system-status ${apiStatus}`}><span className="status-dot" />{apiStatus === 'online' ? 'All systems ready' : apiStatus === 'offline' ? 'API offline' : 'Connecting'}</span><button className="profile-button" onClick={signOut} type="button" title="Sign out"><UserRound size={17} /><span>Sign out</span></button></div></header>
        <div className="content-scroll">
          <section className="welcome-row reveal reveal-one"><div><p className="eyebrow">Wednesday, August 19, 2026</p><h1>Good morning, {displayName}<span className="headline-period">.</span></h1><p className="lede">Small reps compound. You are <strong>14 points</strong> closer to interview-ready.</p></div><button className="primary-button" onClick={() => setIsLaunchOpen(true)} type="button"><Play size={16} fill="currentColor" /> Start an interview</button></section>
          <section className="focus-banner reveal reveal-two"><div className="focus-icon"><Target size={21} /></div><div className="focus-copy"><span className="eyebrow">Today&apos;s focus</span><h2>Tell stronger stories about system decisions</h2><p>Based on your last three interviews, we&apos;ll help you make trade-offs feel effortless.</p></div><button className="quiet-button" type="button" onClick={() => setIsLaunchOpen(true)}>Practice now <ArrowUpRight size={15} /></button></section>
          <section className="intake-prompt reveal reveal-two"><div className="intake-prompt-icon"><FileText size={19} /></div><div><span className="eyebrow">Personalize your next rep</span><h2>{intake?.resume && intake?.jobDescription ? intake.resume.analysis_status === 'complete' ? 'Your interview profile is ready' : 'Materials saved, ready for analysis' : 'Add your resume and a target job'}</h2><p>PrepPilot uses both to ask questions that sound like your next interview.</p></div><button className="outline-button" onClick={openIntakeEditor} type="button">{intake?.resume && intake?.jobDescription ? 'Edit materials' : 'Add materials'} <ChevronRight size={15} /></button></section>
          <div className="dashboard-grid">
            <section className="panel progress-panel reveal reveal-three"><div className="panel-heading"><div><span className="eyebrow">Your trajectory</span><h2>Interview readiness</h2></div><button className="icon-button" aria-label="View progress details" type="button"><ArrowUpRight size={17} /></button></div><div className="readiness-row"><div className="readiness-score">82<span>/100</span></div><div className="readiness-copy"><strong>Strong momentum</strong><span>Up 8 points this month</span></div><div className="sparkline" aria-label="Readiness trend rising"><i /><i /><i /><i /><i /><i /><i /></div></div><div className="skill-list">{skillProgress.map((skill) => <div className="skill-row" key={skill.name}><div className="skill-meta"><span>{skill.name}</span><strong>{skill.value}<small> / 100</small></strong></div><div className="progress-track"><span className={skill.color} style={{ width: `${skill.value}%` }} /></div><em>{skill.change}</em></div>)}</div></section>
            <section className="panel next-panel reveal reveal-four"><div className="panel-heading"><div><span className="eyebrow">Recommended next</span><h2>One focused rep</h2></div><span className="duration">12 min</span></div><div className="recommendation-art"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit-core"><Mic size={22} /></div><span className="art-label label-a">trade-offs</span><span className="art-label label-b">clarity</span><span className="art-label label-c">impact</span></div><div className="recommendation-copy"><h3>System design: the decisions behind your work</h3><p>A low-pressure warm-up tuned to your current growth edge.</p><button className="outline-button" onClick={() => setIsLaunchOpen(true)} type="button">Begin practice <ChevronRight size={15} /></button></div></section>
          </div>
          <section className="section-heading reveal reveal-five"><div><span className="eyebrow">Keep going</span><h2>Recent interviews</h2></div><button className="text-button" type="button" onClick={() => setActiveNav('My interviews')}>View all <ArrowUpRight size={15} /></button></section>
          <section className="interview-list reveal reveal-five">{recentInterviews.map(([title, type, score, date, color]) => <button className="interview-row" key={title} type="button"><div className={`interview-icon ${color}`}><Mic size={17} /></div><div className="interview-title"><strong>{title}</strong><span>{type} · 8 questions</span></div><div className="interview-score"><strong>{score}</strong><span>/ 100</span></div><span className="interview-date">{date}</span><ChevronRight size={17} className="muted-icon" /></button>)}</section>
        </div>
      </section>

      {isLaunchOpen && <div className="modal-backdrop" role="presentation" onClick={() => setIsLaunchOpen(false)}><div className="launch-modal" role="dialog" aria-modal="true" aria-labelledby="launch-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setIsLaunchOpen(false)} type="button" aria-label="Close">×</button><div className="modal-kicker"><Sparkles size={16} /> Tailored for you</div><h2 id="launch-title">Ready for a real rep?</h2><p>We&apos;ll run a 12-minute system design interview focused on explaining trade-offs with clarity.</p><div className="modal-detail"><div><span>Format</span><strong>System design</strong></div><div><span>Difficulty</span><strong>Adaptive</strong></div><div><span>Focus</span><strong>Trade-offs</strong></div></div><button className="primary-button modal-start" type="button" onClick={() => setIsLaunchOpen(false)}><Play size={16} fill="currentColor" /> Enter interview room</button></div></div>}
      {isProfileOpen && <div className="modal-backdrop" role="presentation" onClick={() => setIsProfileOpen(false)}><div className="profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setIsProfileOpen(false)} type="button" aria-label="Close"><X size={18} /></button><div className="modal-kicker"><UserRound size={16} /> Your candidate profile</div><h2 id="profile-title">Make the practice feel like you.</h2><p>These details help PrepPilot tune questions to your goals and experience.</p><form className="profile-form" onSubmit={saveProfile}><label htmlFor="display-name">Display name<input id="display-name" value={profileForm.display_name} onChange={(event) => setProfileForm({ ...profileForm, display_name: event.target.value })} maxLength="100" required /></label><label htmlFor="target-role">Target role<input id="target-role" value={profileForm.target_role} onChange={(event) => setProfileForm({ ...profileForm, target_role: event.target.value })} placeholder="e.g. Senior Frontend Engineer" maxLength="120" required /></label><label htmlFor="experience-level">Experience level<select id="experience-level" value={profileForm.experience_level} onChange={(event) => setProfileForm({ ...profileForm, experience_level: event.target.value })} required><option value="">Choose a level</option><option value="Entry level">Entry level</option><option value="Mid level">Mid level</option><option value="Senior">Senior</option><option value="Staff">Staff</option></select></label>{profileMessage && <p className="auth-error" role="alert">{profileMessage}</p>}<button className="primary-button modal-start" type="submit" disabled={isSavingProfile}>{isSavingProfile ? 'Saving profile...' : 'Save profile'} <ChevronRight size={16} /></button></form></div></div>}
      {isIntakeOpen && <div className="modal-backdrop" role="presentation" onClick={() => setIsIntakeOpen(false)}><div className="intake-modal" role="dialog" aria-modal="true" aria-labelledby="intake-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setIsIntakeOpen(false)} type="button" aria-label="Close"><X size={18} /></button><div className="modal-kicker"><FileText size={16} /> Interview materials</div><h2 id="intake-title">Give your next interview context.</h2><p>Paste the text for now. File uploads and structured AI extraction come next.</p><form className="intake-form" onSubmit={saveIntake}><label htmlFor="job-title">Job title<input id="job-title" value={intakeForm.jobTitle} onChange={(event) => setIntakeForm({ ...intakeForm, jobTitle: event.target.value })} placeholder="e.g. Senior Frontend Engineer" maxLength="160" /></label><label htmlFor="resume-content">Resume text<textarea id="resume-content" value={intakeForm.resumeContent} onChange={(event) => setIntakeForm({ ...intakeForm, resumeContent: event.target.value })} placeholder="Paste your resume text here..." minLength="80" maxLength="100000" required /></label><label htmlFor="job-description">Job description<textarea id="job-description" value={intakeForm.jobDescription} onChange={(event) => setIntakeForm({ ...intakeForm, jobDescription: event.target.value })} placeholder="Paste the target job description here..." minLength="80" maxLength="50000" required /></label>{intakeMessage && <p className={intakeMessage.startsWith('Analysis complete') ? 'intake-success' : 'auth-error'} role="alert">{intakeMessage}</p>}<div className="intake-actions"><button className="primary-button modal-start" type="submit" disabled={isSavingIntake || isAnalyzing}>{isSavingIntake ? 'Saving materials...' : 'Save interview materials'} <ChevronRight size={16} /></button><button className="outline-button modal-start" type="button" onClick={runAnalysis} disabled={isAnalyzing || !intake?.resume || !intake?.jobDescription}>{isAnalyzing ? 'Analyzing...' : 'Analyze with AI'} <Sparkles size={15} /></button></div></form></div></div>}
    </main>
  )
}

export default App
