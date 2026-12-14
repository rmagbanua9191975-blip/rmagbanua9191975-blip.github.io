import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Menu, UserRound, X } from 'lucide-react'
import { navigation, serviceDomains } from './data/siteData.js'
import { Auth } from '../js/auth.js'
import { Audit } from '../js/audit.js'
import { DataService } from '../js/data/service.js'
import { Mail } from '../js/mail.js'
import { ensurePrototypeStore } from './data/prototypeStore.js'
import { ClientIntake, CareerIntake } from './components/IntakeForms.jsx'
import { AssistantWidget, ConciergeDialog } from './components/SiteOverlays.jsx'
import { Concierge } from './pages/ConciergePage.jsx'
import { AboutPage } from './pages/AboutPage.jsx'
import { ServicesPage } from './pages/ServicesPage.jsx'
import { ClientsPage } from './pages/ClientsPage.jsx'
import { ImpactPage } from './pages/ImpactPage.jsx'
import { EmploymentPage } from './pages/EmploymentPage.jsx'
import { NewsPage } from './pages/NewsPage.jsx'
import { ContactPage } from './pages/ContactPage.jsx'
import { RecruitmentPortal } from './pages/RecruitmentPortal.jsx'
import { searchSite } from './siteSearch.js'
import './soliman.css'
import './grayscale.css'

const viewPaths = {
  lobby: '/',
  employment: '/careers',
  portal: '/portal',
  about: '/about',
  services: '/services',
  clients: '/clients',
  statistics: '/company-profile',
  news: '/news',
  contact: '/contact',
}
const pathViews = Object.fromEntries(Object.entries(viewPaths).map(([view, path]) => [path, view]))

function viewFromHash() {
  const hash = window.location.hash.slice(1)
  const queryIndex = hash.indexOf('?')
  const path = queryIndex < 0 ? hash : hash.slice(0, queryIndex)
  return pathViews[path || '/'] || 'not_found'
}

export default function SolimanSite() {
  const [view, setView] = useState(viewFromHash)
  const [activeDialog, setActiveDialog] = useState(() => viewFromHash() === 'lobby' ? 'concierge' : null)
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [assistantInput, setAssistantInput] = useState('')
  const [assistantReply, setAssistantReply] = useState('Search a service, requirement, or career topic.')
  const [assistantResults, setAssistantResults] = useState([])
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [profileUser, setProfileUser] = useState(null)
  const [profileError, setProfileError] = useState('')
  const [clientStep, setClientStep] = useState(0)
  const [clientSent, setClientSent] = useState(false)
  const [clientReference, setClientReference] = useState('')
  const [clientSubmitting, setClientSubmitting] = useState(false)
  const [careerPositions, setCareerPositions] = useState([])
  const [careerPositionsLoading, setCareerPositionsLoading] = useState(false)
  const [careerPositionId, setCareerPositionId] = useState('')
  const [careerCoverNote, setCareerCoverNote] = useState('')
  const [careerSubmitting, setCareerSubmitting] = useState(false)
  const [careerSent, setCareerSent] = useState(false)
  const [careerApplicationId, setCareerApplicationId] = useState('')
  const [error, setError] = useState('')
  const [client, setClient] = useState({ scope: '', posture: '', name: '', organization: '', phone: '', email: '' })
  const dialogRef = useRef(null)

  useEffect(() => {
    let active = true
    async function syncProfile() {
      try {
        const current = await Auth.current()
        if (active) {
          setProfileUser(current)
          setProfileError('')
        }
      } catch (reason) {
        if (active) setProfileError(reason.message || 'Account details could not be loaded.')
      }
    }
    const handleStorage = (event) => {
      if (event.key === 'sssi.v1.db') syncProfile()
    }
    syncProfile()
    window.addEventListener('sssi:auth-changed', syncProfile)
    window.addEventListener('storage', handleStorage)
    return () => {
      active = false
      window.removeEventListener('sssi:auth-changed', syncProfile)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  useEffect(() => {
    if (!window.location.hash) window.location.hash = '#/'
    const handleHashChange = () => {
      const nextView = viewFromHash()
      setView(nextView)
      setMenuOpen(false)
      setProfileMenuOpen(false)
      setAssistantOpen(false)
      if (nextView !== 'lobby') setActiveDialog(null)
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    const heading = document.querySelector('#main-content h1')
    document.title = heading?.textContent
      ? `${heading.textContent} | Soliman Security Services, Inc.`
      : 'Soliman Security Services, Inc.'
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }
  }, [view])

  useEffect(() => {
    if (!activeDialog) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const escapeDialog = (event) => {
      if (event.key === 'Escape' && activeDialog !== 'concierge') setActiveDialog(null)
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = [...dialogRef.current.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href], [tabindex="0"]')]
        if (!focusable.length) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', escapeDialog)
    const firstFocusable = dialogRef.current?.querySelector('.intake-panel button, .intake-panel input, .concierge-dialog-choice, .concierge-free-reign')
      || dialogRef.current?.querySelector('button, input, a, [tabindex="0"]')
    firstFocusable?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', escapeDialog)
    }
  }, [activeDialog])

  useEffect(() => {
    const revealSelector = '#main-content section, #main-content .service-bento-item, #main-content .museum-feature, #main-content .museum-tile, #main-content .impact-metric, #main-content .news-entry, #main-content .leader-entry, #main-content .opportunity-row'
    const revealTargets = document.querySelectorAll(revealSelector)
    if (!('IntersectionObserver' in window)) {
      revealTargets.forEach((element) => element.classList.add('is-in-view'))
      return undefined
    }
    const observed = new WeakSet()
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.target.classList.toggle('is-in-view', entry.isIntersecting))
    }, { threshold: 0.08, rootMargin: '0px 0px -5% 0px' })
    function observeReveal(element) {
      if (observed.has(element)) return
      observed.add(element)
      element.classList.add('scroll-reveal')
      observer.observe(element)
    }
    revealTargets.forEach(observeReveal)
    const mutations = new MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach((node) => {
      if (!(node instanceof Element)) return
      if (node.matches(revealSelector)) observeReveal(node)
      node.querySelectorAll(revealSelector).forEach(observeReveal)
    })))
    mutations.observe(document.getElementById('main-content'), { childList: true, subtree: true })
    return () => {
      mutations.disconnect()
      observer.disconnect()
    }
  }, [view])

  function navigate(nextView) {
    setAssistantOpen(false)
    setProfileMenuOpen(false)
    if (nextView === 'lobby') {
      setView('lobby')
      setActiveDialog('concierge')
      setMenuOpen(false)
      setError('')
      if (window.location.hash !== '#/') window.location.hash = '#/'
      window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }
    if (nextView === 'client_intake') {
      setError('')
      setClientStep(0)
      setClientSent(false)
      setClientReference('')
      setClient({ scope: '', posture: '', name: '', organization: '', phone: '', email: '' })
      setActiveDialog('client_intake')
      return
    }
    if (nextView === 'career_intake') {
      setError('')
      setCareerSent(false)
      setCareerApplicationId('')
      setCareerPositionId('')
      setCareerCoverNote('')
      setCareerPositions([])
      setActiveDialog('career_intake')
      loadCareerPositions()
      return
    }
    const path = viewPaths[nextView]
    if (!path) return
    if (window.location.hash !== `#${path}`) window.location.hash = `#${path}`
    setView(nextView)
    setActiveDialog(null)
    setMenuOpen(false)
    setError('')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  function searchAssistant(query) {
    const searchQuery = query.trim()
    if (!searchQuery) return
    setAssistantInput(searchQuery)
    const normalizedQuery = searchQuery.toLowerCase().replace(/[.!?]/g, '').trim()
    if (/^(apply|apply now|apply for (a )?(position|job)|start (an )?application|begin (an )?application)$/.test(normalizedQuery)) {
      setAssistantResults([])
      setAssistantReply('The concierge is open. Choose “Apply for a position” to begin.')
      navigate('lobby')
      return
    }
    if (/^(request (security )?services|start a service enquiry|request a consultation)$/.test(normalizedQuery)) {
      setAssistantResults([])
      setAssistantReply('The service enquiry form is open.')
      navigate('client_intake')
      return
    }
    const results = searchSite(searchQuery)
    setAssistantResults(results)
    setAssistantReply(results.length
      ? `I found ${results.length} relevant ${results.length === 1 ? 'section' : 'sections'}. Choose a result to open it.`
      : 'No close matches. Try “Hiring requirements”, “CCTV monitoring”, or “Emergency readiness”.')
  }
  function submitAssistant(event) {
    event.preventDefault()
    searchAssistant(assistantInput)
  }
  function searchAssistantSuggestion(query) {
    searchAssistant(query)
  }
  function openAssistantResult(result) {
    setAssistantResults([])
    setAssistantOpen(false)
    if (result.route === 'lobby') {
      setView('lobby')
      setActiveDialog(null)
      setMenuOpen(false)
      if (window.location.hash !== '#/') window.location.hash = '#/'
      window.scrollTo({ top: 0, behavior: 'instant' })
    } else {
      navigate(result.route)
    }
    const sectionIndex = Number(result.id.slice(result.id.lastIndexOf('-') + 1))
    window.setTimeout(() => {
      document.querySelectorAll('#main-content section')[sectionIndex]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 80)
  }
  async function loadCareerPositions() {
    setCareerPositionsLoading(true)
    try {
      await ensurePrototypeStore()
      const current = await Auth.current()
      setProfileUser(current)
      const available = await DataService.all('positions')
      setCareerPositions(available.filter((position) => position.status === 'open'))
    } catch (reason) {
      setError(reason.message || 'Available positions could not be loaded.')
    } finally {
      setCareerPositionsLoading(false)
    }
  }
  function updateClient(field, value) {
    setClient((current) => ({ ...current, [field]: value }))
    setError('')
  }
  async function submitClientRequest() {
    setError('')
    setClientSubmitting(true)
    try {
      await ensurePrototypeStore()
      const ref = await DataService.nextRef()
      const services = await DataService.all('services')
      const groups = ['Security Personnel', 'Risk and Compliance', 'Security Personnel', 'Monitoring and Alarms']
      const domainIndex = serviceDomains.indexOf(client.scope)
      const selectedServices = domainIndex === 4
        ? services.filter((service) => service.active)
        : services.filter((service) => service.active && service.group === groups[domainIndex])
      const submittedAt = new Date().toISOString()
      const company = client.organization.trim() || client.name.trim()
      const request = await DataService.create('requests', {
        ref,
        serviceIds: selectedServices.map((service) => service.id),
        organization: {
          name: company,
          company,
          industry: 'other',
          contact: client.name.trim(),
          email: client.email.trim(),
          phone: client.phone.trim(),
        },
        site: {
          siteName: company,
          address: 'To be confirmed',
          operatingHours: 'To be confirmed',
          coverageStart: null,
        },
        answers: {
          serviceArea: client.scope,
          engagement: client.posture,
          contactName: client.name.trim(),
          contactPhone: client.phone.trim(),
          contactEmail: client.email.trim(),
        },
        status: 'submitted',
        submittedAt,
        history: [{ status: 'submitted', at: submittedAt, by: 'visitor', note: 'Service application submitted' }],
        notes: [],
      })
      await Mail.send('request_received', { toEmail: client.email.trim(), vars: { ref, name: client.name.trim() } })
      await Audit.log({ action: 'submit_service_request', target: request.id, note: `Submitted ${ref}` })
      setClientReference(ref)
      setClientSent(true)
    } catch (reason) {
      setError(reason.message || 'The service request could not be saved.')
    } finally {
      setClientSubmitting(false)
    }
  }
  async function submitCareerApplication(event) {
    event.preventDefault()
    setError('')
    setCareerSubmitting(true)
    try {
      await ensurePrototypeStore()
      const current = await Auth.current()
      setProfileUser(current)
      if (!current || current.role !== 'candidate') {
        throw new Error('Sign in with an employee account before submitting an application.')
      }
      const positions = await DataService.all('positions')
      const position = positions.find((item) => item.id === careerPositionId && item.status === 'open')
      if (!position) throw new Error('Choose a position that is still open.')
      const applications = await DataService.all('applications')
      if (applications.some((item) => item.userId === current.id && item.positionId === position.id)) {
        throw new Error('You already have an application for this position. Check your employee portal for its status.')
      }
      const submittedAt = new Date().toISOString()
      const application = await DataService.create('applications', {
        userId: current.id,
        positionId: position.id,
        stage: 'applied',
        answers: { coverNote: careerCoverNote.trim() },
        history: [{ stage: 'applied', at: submittedAt, by: current.id, note: 'Application submitted' }],
        interview: {},
        scorecard: {},
        offer: {},
        consentSignedAt: null,
      })
      await Mail.send('application_received', { toUserId: current.id, vars: { position: position.title } })
      await Audit.log({ action: 'submit_application', target: application.id, note: `Applied for ${position.title}` })
      setCareerApplicationId(application.id)
      setCareerSent(true)
    } catch (reason) {
      setError(reason.message || 'The application could not be saved.')
    } finally {
      setCareerSubmitting(false)
    }
  }
  function signOutFromProfile() {
    Auth.logout()
    setProfileMenuOpen(false)
  }
  function advanceClient() {
    if (clientStep === 0 && !client.scope) return setError('Select a service area to continue.')
    if (clientStep === 1 && !client.posture) return setError('Select an engagement preference to continue.')
    if (clientStep === 2) {
      if (!client.name.trim() || !client.email.trim()) return setError('Name and email are required.')
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.email)) return setError('Enter a valid email address.')
    }
    setError('')
    setClientStep((step) => Math.min(step + 1, 3))
  }
  return <div className="app-shell min-h-screen bg-alabaster text-navy soliman-shell">
    <div className="soliman-status-bar" aria-label="Profile and account access" inert={activeDialog ? '' : undefined}>
      <div className="profile-menu-wrap">
        <button type="button" className="profile-menu-trigger" aria-expanded={profileMenuOpen} aria-controls="header-profile-menu" onClick={() => setProfileMenuOpen((open) => !open)}>
          <UserRound size={20} aria-hidden="true" />
          <span><strong>{profileUser?.name || 'MY PROFILE'}</strong><small>{profileUser?.email || 'Employee and admin access'}</small></span>
          <ChevronDown size={16} aria-hidden="true" />
        </button>
        {profileMenuOpen && <div className="profile-menu" id="header-profile-menu">
          {profileError && <p role="alert">{profileError}</p>}
          {profileUser && <p><strong>{profileUser.name}</strong><br />{profileUser.email}<br /><span>{profileUser.role === 'candidate' ? 'Employee' : profileUser.role.toUpperCase()}</span></p>}
          <button type="button" onClick={() => navigate('portal')}>{profileUser ? 'View profile and applications' : 'Sign in or create an account'}</button>
          {profileUser && <button type="button" onClick={signOutFromProfile}>Sign out</button>}
        </div>}
      </div>
      <span className="status-tag">LOCAL PROTOTYPE · BROWSER STORAGE</span>
    </div>
    <header className={`site-header soliman-header ${activeDialog ? 'is-behind-dialog' : ''}`} inert={activeDialog ? '' : undefined}>
      <a className="brand-mark soliman-brand" href="#concierge" onClick={(event) => { event.preventDefault(); navigate('lobby') }} aria-label="Soliman Security Services home">
        <img className="soliman-logo" src="./soliman-logo.svg" alt="Soliman Security Services logo" />
        <span className="brand-copy"><strong>SOLIMAN</strong><small>SECURITY SERVICES INC.</small></span>
      </a>
      <nav className={`primary-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation" inert={activeDialog ? '' : undefined}>
        {navigation.map(([id, label]) => <button key={id} className={`nav-link ${view === id ? 'is-active' : ''}`} onClick={() => navigate(id)} aria-current={view === id ? 'page' : undefined}>{label}</button>)}
      </nav>
      <button className="menu-toggle" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} tabIndex={activeDialog ? -1 : undefined}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
    </header>
    <main id="main-content" tabIndex={-1} className={`site-route ${activeDialog ? 'is-dialog-background' : ''}`} key={view} inert={activeDialog ? '' : undefined}>
      {view === 'lobby' && <Concierge navigate={navigate} />}
      {view === 'about' && <AboutPage navigate={navigate} />}
      {view === 'services' && <ServicesPage navigate={navigate} />}
      {view === 'clients' && <ClientsPage navigate={navigate} />}
      {view === 'statistics' && <ImpactPage navigate={navigate} />}
      {view === 'employment' && <EmploymentPage navigate={navigate} />}
      {view === 'portal' && <RecruitmentPortal navigate={navigate} />}
      {view === 'news' && <NewsPage />}
      {view === 'contact' && <ContactPage navigate={navigate} />}
      {view === 'not_found' && <section className="container"><h1 tabIndex="-1">Page not found</h1><p>The requested page does not exist.</p><button type="button" onClick={() => navigate('lobby')}>Go home</button></section>}
    </main>
    <footer className="site-footer soliman-footer" inert={activeDialog ? '' : undefined}>
      <a className="footer-brand" href="#concierge" onClick={(event) => { event.preventDefault(); navigate('lobby') }}>SOLIMAN <span>/</span> SECURITY SERVICES INC.</a>
      <span className="footer-copy">PHILIPPINES · EST. 1957</span>
    </footer>
    {activeDialog && <div className="focus-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && activeDialog !== 'concierge') setActiveDialog(null) }}>
      <section className={`focus-dialog ${activeDialog === 'concierge' ? 'concierge-dialog' : 'transaction-dialog'}`} role="dialog" aria-modal="true" aria-labelledby="focused-dialog-title" ref={dialogRef}>
        {activeDialog === 'concierge' && <button type="button" className="concierge-close" onClick={() => setActiveDialog(null)} aria-label="Close concierge and explore the website"><X size={18} /></button>}
        {activeDialog === 'concierge' ? <ConciergeDialog navigate={navigate} close={() => setActiveDialog(null)} /> : <>
          <div className="transaction-dialog-top"><a className="dialog-brand" href="#concierge" onClick={(event) => { event.preventDefault(); setActiveDialog('concierge') }}><img src="./soliman-logo.svg" alt="" /><span>SOLIMAN <small>LOCAL PROTOTYPE</small></span></a><button type="button" className="dialog-close" onClick={() => setActiveDialog(null)} aria-label="Close application"><X size={18} /></button></div>
          {activeDialog === 'client_intake' && <ClientIntake step={clientStep} setStep={setClientStep} form={client} update={updateClient} error={error} next={advanceClient} sent={clientSent} reference={clientReference} submitting={clientSubmitting} transmit={submitClientRequest} navigate={navigate} />}
          {activeDialog === 'career_intake' && <CareerIntake user={profileUser} positions={careerPositions} positionsLoading={careerPositionsLoading} positionId={careerPositionId} setPositionId={setCareerPositionId} coverNote={careerCoverNote} setCoverNote={setCareerCoverNote} error={error} submitting={careerSubmitting} sent={careerSent} applicationId={careerApplicationId} onSubmit={submitCareerApplication} onOpenPortal={() => navigate('portal')} navigate={navigate} />}
        </>}
      </section>
    </div>}
    <AssistantWidget open={assistantOpen} setOpen={setAssistantOpen} input={assistantInput} setInput={setAssistantInput} reply={assistantReply} results={assistantResults} onSubmit={submitAssistant} onResult={openAssistantResult} onSearchSuggestion={searchAssistantSuggestion} navigate={navigate} />
  </div>
}
