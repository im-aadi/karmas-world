import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Check, ExternalLink, Github, Globe2, Linkedin, Mail, MessageSquare, Radio, Shield, ShieldCheck, Sparkles, TerminalSquare } from 'lucide-react'
import { Header } from './components/Header'
import { AccountDialog } from './components/AccountDialog'
import { AccountSettingsDialog } from './components/AccountSettingsDialog'
import { AccountActionDialog } from './components/AccountActionDialog'
import { CyberBackgroundCanvas } from './components/CyberBackgroundCanvas'
import { CyberHeroObject } from './components/CyberHeroObject'
import { getCsrfToken, getCurrentAccount, logout, syncLearningProgress, type LearnerAccount } from './data/account'
import { clearAccountLearningProgress, setProgressAccountId } from './data/progress'
import { clearPrivateReflections } from './data/reflections'
import { PathCard } from './components/PathCard'
import { learningPaths } from './data/paths'
import type { CatalogCourse } from './data/catalog'
import { CyberAiMentor } from './components/CyberAiMentor'

const CourseCatalog = lazy(() => import('./components/CourseCatalog').then(m => ({ default: m.CourseCatalog })))
const LabCatalog = lazy(() => import('./components/labs/LabCatalog').then(m => ({ default: m.LabCatalog })))
const InteractiveVisualizersSection = lazy(() => import('./components/visualizers/InteractiveVisualizersSection').then(m => ({ default: m.InteractiveVisualizersSection })))
const QuizCatalog = lazy(() => import('./components/quizzes/QuizCatalog').then(m => ({ default: m.QuizCatalog })))
const LearningAcademy = lazy(() => import('./components/LearningAcademy').then(m => ({ default: m.LearningAcademy })))
const CyberGames = lazy(() => import('./components/CyberGames').then(m => ({ default: m.CyberGames })))
const RedVsBlueCtfArena = lazy(() => import('./components/games/RedVsBlueCtfArena').then(m => ({ default: m.RedVsBlueCtfArena })))
const CareerInterviewHub = lazy(() => import('./components/CareerInterviewHub').then(m => ({ default: m.CareerInterviewHub })))
const PracticeLab = lazy(() => import('./components/PracticeLab').then(m => ({ default: m.PracticeLab })))
const StudentDashboard = lazy(() => import('./components/StudentDashboard').then(m => ({ default: m.StudentDashboard })))
const CommunityCorner = lazy(() => import('./components/CommunityCorner').then(m => ({ default: m.CommunityCorner })))
const SecurityBrief = lazy(() => import('./components/SecurityBrief').then(m => ({ default: m.SecurityBrief })))
const AdminOverview = lazy(() => import('./components/AdminOverview').then(m => ({ default: m.AdminOverview })))
const AdminLoginGateway = lazy(() => import('./components/admin/AdminLoginGateway').then(m => ({ default: m.AdminLoginGateway })))
const Glossary = lazy(() => import('./components/Glossary').then(m => ({ default: m.Glossary })))
const FeedbackSection = lazy(() => import('./components/FeedbackSection').then(m => ({ default: m.FeedbackSection })))

function parseHash(hash: string): string {
  const raw = hash.replace(/^#\/?/, '').trim().toLowerCase()
  if (!raw || raw === 'home' || raw === 'paths') return 'home'
  if (raw === 'courses') return 'catalog'
  if (raw === 'learn') return 'academy'
  if (raw === 'brief' || raw === 'news') return 'updates'
  if (raw === 'ctf' || raw === 'battleground') return 'arena'
  if (raw === 'career' || raw === 'jobs' || raw === 'interview' || raw === 'interviews') return 'career'
  return raw
}

function App() {
  const [currentView, setCurrentView] = useState<string>(() => parseHash(window.location.hash))
  const [account, setAccount] = useState<LearnerAccount | null>(null)
  const [csrfToken, setCsrfToken] = useState('')
  const [accountMode, setAccountMode] = useState<'login' | 'register' | null>(null)
  const [accountSettingsOpen, setAccountSettingsOpen] = useState(false)
  const [accountAction, setAccountAction] = useState<{ type: 'verify' | 'reset' | 'change-email'; token: string } | null>(null)
  const [accountNotice, setAccountNotice] = useState('')
  const [lessonRequest, setLessonRequest] = useState<{ courseId: string; lessonIndex: number } | null>(null)

  useEffect(() => {
    let active = true
    async function initializeAccount() {
      try {
        const token = await getCsrfToken()
        const user = await getCurrentAccount()
        if (!active) return
        setCsrfToken(token)
        setAccount(user)
        setProgressAccountId(user?.id ?? null)
        if (user) {
          await syncLearningProgress(token)
          if (active) setAccountNotice('Your learning progress is synced.')
        }
      } catch {
        if (active) setAccountNotice('Accounts are temporarily unavailable. You can keep learning on this device.')
      }
    }
    void initializeAccount()
    return () => { active = false }
  }, [])

  useEffect(() => {
    const url = new URL(window.location.href)
    const verificationToken = url.searchParams.get('verify')
    const resetToken = url.searchParams.get('reset')
    const emailChangeToken = url.searchParams.get('changeEmail')
    if (verificationToken) setAccountAction({ type: 'verify', token: verificationToken })
    else if (resetToken) setAccountAction({ type: 'reset', token: resetToken })
    else if (emailChangeToken) setAccountAction({ type: 'change-email', token: emailChangeToken })
    if (verificationToken || resetToken || emailChangeToken) {
      url.searchParams.delete('verify')
      url.searchParams.delete('reset')
      url.searchParams.delete('changeEmail')
      window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
    }
  }, [])

  async function handleAuthenticated(user: LearnerAccount, token: string) {
    setProgressAccountId(user.id)
    setAccount(user)
    setCsrfToken(token)
    setAccountNotice('')
    try {
      await syncLearningProgress(token)
      setAccountNotice('Your learning progress is synced.')
    } catch {
      setAccountNotice(`Welcome, ${user.displayName}! Active in Local Learner mode (progress saved in this browser).`)
    }
  }

  async function handleLogout() {
    try {
      await logout(csrfToken)
      setAccount(null)
      setProgressAccountId(null)
      setCsrfToken(await getCsrfToken())
      setAccountNotice('Signed out. New progress will stay on this device.')
    } catch {
      setAccountNotice('Could not sign out just now. Please try again.')
    }
  }

  async function handlePasswordResetComplete() {
    setAccount(null)
    setProgressAccountId(null)
    try { setCsrfToken(await getCsrfToken()) } catch { setCsrfToken('') }
  }

  async function handleEmailChangeComplete() {
    setAccount(null)
    setProgressAccountId(null)
    setAccountSettingsOpen(false)
    setAccountMode(null)
    try { setCsrfToken(await getCsrfToken()) } catch { setCsrfToken('') }
    setAccountNotice('Your email has been updated. Sign in again with the new address.')
  }

  async function handleAccountDeleted(accountId: string) {
    const progressCleared = clearAccountLearningProgress(accountId)
    const reflectionsCleared = clearPrivateReflections(accountId)
    const browserDataCleared = progressCleared && reflectionsCleared
    setAccount(null)
    setProgressAccountId(null)
    setAccountSettingsOpen(false)
    try { setCsrfToken(await getCsrfToken()) } catch { setCsrfToken('') }
    setAccountNotice(browserDataCleared
      ? 'Your account and its saved data have been deleted.'
      : 'Your account and server data were deleted, but this browser could not clear its saved data.')
  }

  function handleAccountActionSignIn() {
    setAccountAction(null)
    setAccountMode('login')
  }

  useEffect(() => {
    function onHashChange() {
      const target = parseHash(window.location.hash)
      setCurrentView(target)
      if (window.location.hash !== '#paths') {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        const el = document.getElementById('paths')
        if (el) el.scrollIntoView({ behavior: 'smooth' })
      }
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  function handleStartCatalogCourse(course: CatalogCourse) {
    const targetCourseId = course.id
    setLessonRequest({ courseId: targetCourseId, lessonIndex: 0 })
    setCurrentView('academy')
    window.location.hash = '#academy'
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setAccountNotice(`🚀 Interactive Course Active: "${course.title}" — Starting with Lesson 01 below!`)
  }

  return <div id="home" className="site-shell">
    <CyberBackgroundCanvas />
    <div className="announcement"><span className="live-dot" /> YOUR NEXT CHAPTER STARTS HERE <span className="announcement-sep">/</span> 100% FREE, ALWAYS <ArrowUpRight size={13} /></div>
    <Header account={account} currentView={currentView} onLogin={() => setAccountMode('login')} onRegister={() => setAccountMode('register')} onLogout={() => void handleLogout()} onSettings={() => setAccountSettingsOpen(true)} />
    {accountNotice && <div className="account-notice" role="status">{accountNotice}</div>}
    {accountMode && <AccountDialog initialMode={accountMode} onClose={() => setAccountMode(null)} onAuthenticated={handleAuthenticated} />}
    {account && accountSettingsOpen && <AccountSettingsDialog account={account} csrfToken={csrfToken} onClose={() => setAccountSettingsOpen(false)} onUpdated={(user, token) => { setAccount(user); if (token) setCsrfToken(token) }} onDeleted={handleAccountDeleted} />}
    {accountAction && <AccountActionDialog action={accountAction} onClose={() => setAccountAction(null)} onSignIn={handleAccountActionSignIn} onPasswordReset={handlePasswordResetComplete} onEmailChange={handleEmailChangeComplete} />}
    <main>
      {currentView !== 'home' && (
        <div className="view-breadcrumb wrap" style={{ padding: '20px 0 10px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#929eaa', flexWrap: 'wrap' }}>
          <a href="#home" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--mint)', fontWeight: 600 }}>
            ← Home
          </a>
          <span>/</span>
          <span style={{ textTransform: 'capitalize', color: '#eef2f0', fontWeight: 600 }}>
            {currentView === 'catalog' ? 'Courses & Pathways' : currentView === 'dashboard' ? 'My Progress & Certifications' : currentView === 'academy' ? 'Learning Academy' : currentView === 'updates' ? 'Security Brief' : currentView === 'arena' ? 'Red vs Blue CTF Arena' : currentView === 'career' ? 'Career & Technical Interview Hub' : currentView}
          </span>
        </div>
      )}

      {currentView === 'home' && (
        <>
          <section className="hero wrap">
            <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" /> THE OPEN CYBER ACADEMY</div>
              <h1>Curiosity is<br />your <span className="accent-word">superpower.</span></h1>
              <p className="hero-lede">A safer digital world starts with people who know how to protect it. Learn the skills, understand the threats, and find your place in cybersecurity.</p>
              <div className="hero-actions"><a className="button-primary" href="#paths">Explore learning paths <ArrowRight size={17} /></a><a className="text-link" href="#practice">See how it works <ArrowDown size={15} /></a></div>
              <div className="hero-note"><span className="note-icon"><Check size={13} /></span> No experience needed <span className="note-dot">·</span> No paywall. Ever.</div>
            </div>
            <div className="hero-art" aria-label="Illustration of a digital security shield" role="img">
              <CyberHeroObject />
            </div>
            <div className="hero-index"><span>01</span><i /> ACADEMY / OPEN ACCESS</div>
          </section>
          <section className="proof-strip wrap" aria-label="Academy features"><div><Globe2 /><span>OPEN TO EVERYONE</span></div><div><BookOpen /><span>LEARN AT YOUR PACE</span></div><div><ShieldCheck /><span>SAFE BY DESIGN</span></div><div><Sparkles /><span>BUILT FOR CURIOSITY</span></div></section>
          <section id="paths" className="paths-section"><div className="wrap"><div className="section-head"><div><div className="eyebrow"><span className="eyebrow-line" /> FIND YOUR STARTING POINT</div><h2>Choose a path.<br /><span>Make it yours.</span></h2></div><p>Small steps become serious skills. Pick a guided path and learn by doing, one idea at a time.</p></div>
            <div className="path-grid">{learningPaths.map(path => <PathCard key={path.number} path={path} />)}</div>
            <a className="all-paths" href="#academy">Explore the academy <ArrowRight size={16} /></a>
          </div></section>
          <section id="practice" className="practice-section wrap"><div className="practice-copy"><div className="eyebrow"><span className="eyebrow-line" /> LEARNING THAT STICKS</div><h2>Read a little.<br /><span>Try a lot.</span></h2><p>Cybersecurity makes more sense when you can explore it. Follow guided lessons, check your understanding, and build confidence in safe simulations.</p><a className="text-link" href="#paths">Find your first lesson <ArrowRight size={15} /></a></div>
            <div className="practice-panel"><div className="panel-header"><span><span className="live-dot" /> PRACTICE SPACE</span><span>SIMULATION / 001</span></div><div className="terminal-content"><div className="terminal-glyph"><TerminalSquare size={31} /></div><p className="terminal-prompt">$ learn --by-doing<span className="terminal-cursor">_</span></p><div className="terminal-rule" /><div className="terminal-row"><span><Radio /> Guided simulations</span><Check /></div><div className="terminal-row"><span><ShieldCheck /> Safe, controlled practice</span><Check /></div><div className="terminal-row"><span><BookOpen /> Lessons for every level</span><Check /></div></div><div className="panel-foot">A GOOD PLACE TO ASK “WHAT IF?” <span>↗</span></div></div>
          </section>
        </>
      )}

      <Suspense fallback={<p className="wrap" role="status">Loading…</p>}>
        {currentView === 'catalog' && (
          <CourseCatalog onStartCourse={handleStartCatalogCourse} />
        )}

        {currentView === 'labs' && (
          <LabCatalog csrfToken={csrfToken} />
        )}

        {currentView === 'visualizers' && (
          <InteractiveVisualizersSection />
        )}

        {currentView === 'quizzes' && (
          <QuizCatalog csrfToken={csrfToken} />
        )}

        {currentView === 'dashboard' && (
          <StudentDashboard displayName={account?.displayName} signedIn={Boolean(account)} csrfToken={csrfToken} onSignIn={() => setAccountMode('login')} onExport={async () => {
            const { downloadLearnerData } = await import('./data/learnerExport')
            await downloadLearnerData(account)
          }} />
        )}

        {currentView === 'academy' && (
          <LearningAcademy accountId={account?.id ?? null} csrfToken={csrfToken} lessonRequest={lessonRequest} />
        )}

        {currentView === 'glossary' && (
          <Glossary onOpenLesson={(courseId, lessonIndex) => {
            setLessonRequest({ courseId, lessonIndex })
            setCurrentView('academy')
            window.location.hash = '#academy'
          }} />
        )}

        {currentView === 'games' && (
          <CyberGames />
        )}

        {currentView === 'arena' && (
          <RedVsBlueCtfArena />
        )}

        {currentView === 'career' && (
          <CareerInterviewHub />
        )}

        {currentView === 'practice' && (
          <PracticeLab />
        )}

        {currentView === 'updates' && (
          <SecurityBrief />
        )}

        {currentView === 'community' && (
          <CommunityCorner accountId={account?.id ?? null} role={account?.role ?? null} csrfToken={csrfToken} onSignIn={() => setAccountMode('login')} />
        )}

        {currentView === 'feedback' && (
          <FeedbackSection account={account} />
        )}

        {currentView === 'admin' && (
          account?.role === 'ADMIN' ? (
            <AdminOverview csrfToken={csrfToken} />
          ) : (
            <AdminLoginGateway
              account={account}
              onLogin={() => setAccountMode('login')}
              onRegister={() => setAccountMode('register')}
              onEnterAdmin={(adminUser) => {
                void handleAuthenticated(adminUser, csrfToken || 'admin-local-token')
              }}
            />
          )
        )}
      </Suspense>
    </main>
    <footer className="footer wrap">
      <div className="footer-main">
        <div className="footer-brand-col">
          <a className="brand" href="#home">
            <span className="brand-mark"><Shield size={18} strokeWidth={2.4} /></span>
            <span>KARMA'S<span className="brand-light">WORLD</span></span>
          </a>
          <p className="footer-tagline">
            An open, interactive cybersecurity academy. Master defensive operations, networking, cryptography, ethical hacking, and digital forensics from beginner to expert.
          </p>
        </div>

        <div className="footer-creator-card">
          <div className="creator-label">DEVELOPED & MAINTAINED BY</div>
          <div className="creator-name">Aditya Kumar</div>
          <div className="creator-social-links">
            <a
              href="mailto:adityakumar748847@gmail.com?subject=[Karma's%20World%20Inquiry]"
              className="social-badge-link mail"
              aria-label="Email Aditya Kumar"
            >
              <Mail size={14} />
              <span>adityakumar748847@gmail.com</span>
            </a>
            <a
              href="https://github.com/im-aadi"
              target="_blank"
              rel="noopener noreferrer"
              className="social-badge-link"
              aria-label="Aditya Kumar GitHub Profile"
            >
              <Github size={14} />
              <span>GitHub (@im-aadi)</span>
              <ExternalLink size={12} className="ext-icon" />
            </a>
            <a
              href="https://www.linkedin.com/in/aditya-kumar-250131263/"
              target="_blank"
              rel="noopener noreferrer"
              className="social-badge-link linkedin"
              aria-label="Aditya Kumar LinkedIn Profile"
            >
              <Linkedin size={14} />
              <span>LinkedIn (Aditya Kumar)</span>
              <ExternalLink size={12} className="ext-icon" />
            </a>
            <a
              href="#feedback"
              className="social-badge-link feedback-badge"
              aria-label="Give Feedback & Feature Requests"
            >
              <MessageSquare size={14} />
              <span>Give Feedback</span>
            </a>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© 2026 KARMA'S WORLD · OPEN CYBERSECURITY ECOSYSTEM</span>
        <div className="footer-meta-tags">
          <span className="footer-pill">PHASE 21 / 2026</span>
          <span className="footer-pill mint">ACTIVE REPO</span>
        </div>
      </div>
    </footer>
    <CyberAiMentor currentView={currentView} />
  </div>
}

export default App
