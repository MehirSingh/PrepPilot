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
import AuthScreen from './components/AuthScreen.jsx'
import InterviewRoom from './components/InterviewRoom.jsx'
import './App.css'

const navItems = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'My interviews', icon: Mic },
  { label: 'Progress', icon: BarChart3 },
  { label: 'Practice library', icon: BookOpen },
]

function App() {
  const { user, session } = useAuth()

  if (!user || !session) return <AuthScreen />

  return <Dashboard />
}

function Dashboard() {
  const { user, session, isConfigured, signOut } = useAuth()
  const activeSession = session
  const userData = user
  const [activeNav, setActiveNav] = useState('Overview')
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
  const [isUploadingResume, setIsUploadingResume] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false)
  const [interviewSession, setInterviewSession] = useState(null)

  const displayName = profile?.display_name || userData.email?.split('@')[0] || 'Guest'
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
          Authorization: `Bearer ${activeSession.access_token}`,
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
          Authorization: `Bearer ${activeSession.access_token}`,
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

  async function uploadResume(event) {
    const file = event.target.files?.[0]
    if (!file) return

    setIsUploadingResume(true)
    setIntakeMessage('')

    try {
      const formData = new FormData()
      formData.append('resume', file)
      const response = await fetch('/api/intake/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${activeSession.access_token}` },
        body: formData,
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error?.message || 'Unable to extract text from this resume.')
      setIntakeForm((currentForm) => ({ ...currentForm, resumeContent: result.text }))
      setIntakeMessage('Resume uploaded. Review the extracted text before saving.')
    } catch (error) {
      setIntakeMessage(error.message)
    } finally {
      setIsUploadingResume(false)
      event.target.value = ''
    }
  }

  async function runAnalysis() {
    setIsAnalyzing(true)
    setIntakeMessage('')

    try {
      const response = await fetch('/api/analysis/run', {
        method: 'POST',
        headers: { Authorization: `Bearer ${activeSession.access_token}` },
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

  async function proceedToInterview() {
    setIsGeneratingQuestions(true)
    setIntakeMessage('')

    try {
      const response = await fetch('/api/interview/generate-questions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${activeSession.access_token}` },
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error?.message || 'Unable to generate interview questions.')
      if (!result.sessionId || !Array.isArray(result.questions) || result.questions.length === 0) {
        throw new Error('The interview service returned an invalid question set.')
      }
      setInterviewSession({ sessionId: result.sessionId, questions: result.questions })
      setIsIntakeOpen(false)
    } catch (error) {
      setIntakeMessage(error.message)
    } finally {
      setIsGeneratingQuestions(false)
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
      headers: { Authorization: `Bearer ${activeSession.access_token}` },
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

  if (interviewSession) {
    return <InterviewRoom {...interviewSession} onExit={() => setInterviewSession(null)} />
  }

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
          <section className="welcome-row reveal reveal-one"><div><p className="eyebrow">Wednesday, August 19, 2026</p><h1>Good morning, {displayName}<span className="headline-period">.</span></h1><p className="lede">Small reps compound. You are <strong>14 points</strong> closer to interview-ready.</p></div><button className="primary-button" onClick={openIntakeEditor} type="button"><Play size={16} fill="currentColor" /> Start an interview</button></section>
          <section className="focus-banner reveal reveal-two"><div className="focus-icon"><Target size={21} /></div><div className="focus-copy"><span className="eyebrow">Today&apos;s focus</span><h2>Tell stronger stories about system decisions</h2><p>Based on your last three interviews, we&apos;ll help you make trade-offs feel effortless.</p></div><button className="quiet-button" type="button" onClick={openIntakeEditor}>Practice now <ArrowUpRight size={15} /></button></section>
          <section className="intake-prompt reveal reveal-two"><div className="intake-prompt-icon"><FileText size={19} /></div><div><span className="eyebrow">Personalize your next rep</span><h2>{intake?.resume && intake?.jobDescription ? intake.resume.analysis_status === 'complete' ? 'Your interview profile is ready' : 'Materials saved, ready for analysis' : 'Add your resume and a target job'}</h2><p>PrepPilot uses both to ask questions that sound like your next interview.</p></div><button className="outline-button" onClick={openIntakeEditor} type="button">{intake?.resume && intake?.jobDescription ? 'Edit materials' : 'Add materials'} <ChevronRight size={15} /></button></section>
          <div className="dashboard-grid">
            <section className="panel progress-panel reveal reveal-three"><div className="panel-heading"><div><span className="eyebrow">Your trajectory</span><h2>Interview readiness</h2></div><button className="icon-button" aria-label="View progress details" type="button"><ArrowUpRight size={17} /></button></div><div className="readiness-row"><div className="readiness-copy"><strong>No interviews yet</strong><span>Complete an interview to see your readiness score.</span></div></div></section>
            <section className="panel next-panel reveal reveal-four"><div className="panel-heading"><div><span className="eyebrow">Recommended next</span><h2>One focused rep</h2></div><span className="duration">12 min</span></div><div className="recommendation-art"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit-core"><Mic size={22} /></div><span className="art-label label-a">trade-offs</span><span className="art-label label-b">clarity</span><span className="art-label label-c">impact</span></div><div className="recommendation-copy"><h3>System design: the decisions behind your work</h3><p>A low-pressure warm-up tuned to your current growth edge.</p><button className="outline-button" onClick={openIntakeEditor} type="button">Begin practice <ChevronRight size={15} /></button></div></section>
          </div>
          <section className="section-heading reveal reveal-five"><div><span className="eyebrow">Keep going</span><h2>Recent interviews</h2></div><button className="text-button" type="button" onClick={() => setActiveNav('My interviews')}>View all <ArrowUpRight size={15} /></button></section>
          <section className="interview-list reveal reveal-five"><div className="interview-row" role="status"><div className="interview-title"><strong>No interviews yet</strong><span>You haven&apos;t completed an interview yet — start one above to see your results here.</span></div></div></section>
        </div>
      </section>

      {isProfileOpen && <div className="modal-backdrop" role="presentation" onClick={() => setIsProfileOpen(false)}><div className="profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setIsProfileOpen(false)} type="button" aria-label="Close"><X size={18} /></button><div className="modal-kicker"><UserRound size={16} /> Your candidate profile</div><h2 id="profile-title">Make the practice feel like you.</h2><p>These details help PrepPilot tune questions to your goals and experience.</p><form className="profile-form" onSubmit={saveProfile}><label htmlFor="display-name">Display name<input id="display-name" value={profileForm.display_name} onChange={(event) => setProfileForm({ ...profileForm, display_name: event.target.value })} maxLength="100" required /></label><label htmlFor="target-role">Target role<input id="target-role" value={profileForm.target_role} onChange={(event) => setProfileForm({ ...profileForm, target_role: event.target.value })} placeholder="e.g. Senior Frontend Engineer" maxLength="120" required /></label><label htmlFor="experience-level">Experience level<select id="experience-level" value={profileForm.experience_level} onChange={(event) => setProfileForm({ ...profileForm, experience_level: event.target.value })} required><option value="">Choose a level</option><option value="Entry level">Entry level</option><option value="Mid level">Mid level</option><option value="Senior">Senior</option><option value="Staff">Staff</option></select></label>{profileMessage && <p className="auth-error" role="alert">{profileMessage}</p>}<button className="primary-button modal-start" type="submit" disabled={isSavingProfile}>{isSavingProfile ? 'Saving profile...' : 'Save profile'} <ChevronRight size={16} /></button></form></div></div>}
      {isIntakeOpen && <div className="modal-backdrop" role="presentation" onClick={() => setIsIntakeOpen(false)}><div className="intake-modal" role="dialog" aria-modal="true" aria-labelledby="intake-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setIsIntakeOpen(false)} type="button" aria-label="Close"><X size={18} /></button><div className="modal-kicker"><FileText size={16} /> Interview materials</div><h2 id="intake-title">Give your next interview context.</h2><p>Paste your materials or upload a resume to get started.</p><form className="intake-form" onSubmit={saveIntake}><label htmlFor="job-title">Job title<input id="job-title" value={intakeForm.jobTitle} onChange={(event) => setIntakeForm({ ...intakeForm, jobTitle: event.target.value })} placeholder="e.g. Senior Frontend Engineer" maxLength="160" /></label><label htmlFor="resume-upload">Upload resume (PDF or DOCX)<input id="resume-upload" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={uploadResume} disabled={isUploadingResume} /><span>{isUploadingResume ? 'Extracting resume text...' : 'Choose a PDF or DOCX file to pre-fill the resume text.'}</span></label><label htmlFor="resume-content">Resume text<textarea id="resume-content" value={intakeForm.resumeContent} onChange={(event) => setIntakeForm({ ...intakeForm, resumeContent: event.target.value })} placeholder="Paste your resume text here..." minLength="80" maxLength="100000" required /></label><label htmlFor="job-description">Job description<textarea id="job-description" value={intakeForm.jobDescription} onChange={(event) => setIntakeForm({ ...intakeForm, jobDescription: event.target.value })} placeholder="Paste the target job description here..." minLength="80" maxLength="50000" required /></label>{intakeMessage && <p className={intakeMessage.startsWith('Analysis complete') || intakeMessage.startsWith('Resume uploaded') ? 'intake-success' : 'auth-error'} role="alert">{intakeMessage}</p>}<div className="intake-actions"><button className="primary-button modal-start" type="submit" disabled={isSavingIntake || isAnalyzing || isUploadingResume}>{isSavingIntake ? 'Saving materials...' : 'Save interview materials'} <ChevronRight size={16} /></button><button className="outline-button modal-start" type="button" onClick={runAnalysis} disabled={isAnalyzing || !intake?.resume || !intake?.jobDescription}>{isAnalyzing ? 'Analyzing...' : 'Analyze with AI'} <Sparkles size={15} /></button>{intake?.resume?.analysis_status === 'complete' && intake?.jobDescription?.analysis_status === 'complete' && <button className="primary-button modal-start" type="button" onClick={proceedToInterview} disabled={isGeneratingQuestions}>{isGeneratingQuestions ? 'Generating questions...' : 'Proceed to interview room'} <ChevronRight size={16} /></button>}</div></form></div></div>}
    </main>
  )
}

export default App
