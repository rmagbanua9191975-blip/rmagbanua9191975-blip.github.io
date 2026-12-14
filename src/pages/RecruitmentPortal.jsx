import { useEffect, useState } from 'react'
import { Auth } from '../../js/auth.js'
import { Audit } from '../../js/audit.js'
import { DataService } from '../../js/data/service.js'
import { Mail } from '../../js/mail.js'
import { canMove, move, NEXT } from '../../js/pipeline.js'
import { ensurePrototypeStore } from '../data/prototypeStore.js'
import '../../css/tokens.css'
import './RecruitmentPortal.css'

const stageLabels = {
  applied: 'Application received',
  screening: 'Under review',
  shortlisted: 'Shortlisted',
  not_selected: 'Application closed',
  interview_invited: 'Interview invitation',
  interview_scheduled: 'Interview confirmed',
  interview_completed: 'Interview completed',
  documents_requested: 'Submit your documents',
  documents_review: 'Documents under review',
  background_checks: 'Pre-employment checks',
  final_review: 'Final review',
  offer_issued: 'Job offer',
  offer_accepted: 'Offer accepted',
  offer_declined: 'Offer declined',
  onboarding: 'Onboarding',
  hired: 'Welcome to Soliman',
  withdrawn: 'Withdrawn',
  submitted: 'Submitted',
  under_review: 'Under review',
  info_requested: 'Information requested',
  assessment_scheduled: 'Assessment scheduled',
  proposal_issued: 'Proposal issued',
  accepted: 'Approved',
  declined: 'Declined',
  mobilization: 'Mobilization',
}
const trackerStages = [
  'applied', 'screening', 'shortlisted', 'interview_invited', 'interview_scheduled',
  'interview_completed', 'documents_requested', 'documents_review', 'background_checks',
  'final_review', 'offer_issued', 'offer_accepted', 'onboarding', 'hired',
]
const documentStages = new Set([
  'documents_requested', 'documents_review', 'background_checks', 'final_review',
  'offer_issued', 'offer_accepted', 'onboarding', 'hired',
])
const expiringDocument = /NBI|police|barangay|medical and drug/i
const checkTypes = ['identity', 'clearances', 'employment', 'references', 'education', 'licensing', 'medical_drug', 'conduct']
const onboardingTasks = ['Uniform and equipment issue', 'Orientation', 'Training schedule', 'Contract signing', 'Payroll set-up']

export function RecruitmentPortal({ navigate }) {
  const [user, setUser] = useState(null)
  const [positions, setPositions] = useState([])
  const [applications, setApplications] = useState([])
  const [users, setUsers] = useState([])
  const [documents, setDocuments] = useState([])
  const [checks, setChecks] = useState([])
  const [messages, setMessages] = useState([])
  const [profile, setProfile] = useState(null)
  const [services, setServices] = useState([])
  const [serviceRequests, setServiceRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loginType, setLoginType] = useState('candidate')
  const [registering, setRegistering] = useState(false)
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  useEffect(() => {
    let active = true
    ensurePrototypeStore().then(async () => {
      const current = await Auth.current()
      if (active) {
        setUser(current)
        await refresh(current)
        setLoading(false)
      }
    }).catch((reason) => {
      if (active) {
        setError(reason.message || 'The prototype data could not be loaded.')
        setLoading(false)
      }
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!user) return undefined
    const syncOtherTab = (event) => {
      if (event.key !== 'sssi.v1.db') return
      refresh(user).catch((reason) => setError(reason.message || 'The latest portal data could not be loaded.'))
    }
    window.addEventListener('storage', syncOtherTab)
    return () => window.removeEventListener('storage', syncOtherTab)
  }, [user])

  useEffect(() => {
    let active = true
    async function syncSignedInUser() {
      try {
        const current = await Auth.current()
        if (active) {
          setUser(current)
          await refresh(current)
        }
      } catch (reason) {
        if (active) setError(reason.message || 'The account could not be refreshed.')
      }
    }
    window.addEventListener('sssi:auth-changed', syncSignedInUser)
    return () => {
      active = false
      window.removeEventListener('sssi:auth-changed', syncSignedInUser)
    }
  }, [])

  async function refresh(currentUser = user) {
    const [allPositions, allApplications, allUsers, allChecks, allServices, allRequests] = await Promise.all([
      DataService.all('positions'),
      DataService.all('applications'),
      DataService.all('users'),
      DataService.all('checks'),
      DataService.all('services'),
      DataService.all('requests'),
    ])
    for (const application of allApplications.filter((item) => documentStages.has(item.stage))) {
      await ensureApplicationDocuments(application)
    }
    const allDocuments = await DataService.all('documents')
    setPositions(allPositions)
    setApplications(currentUser?.role === 'candidate'
      ? allApplications.filter((application) => application.userId === currentUser.id)
      : currentUser ? allApplications : [])
    setUsers(currentUser && currentUser.role !== 'candidate' ? allUsers : [])
    setDocuments(allDocuments)
    setChecks(allChecks)
    setServices(allServices)
    setServiceRequests(currentUser && currentUser.role !== 'candidate' ? allRequests : [])
    setProfile(currentUser?.role === 'candidate'
      ? await DataService.find('profiles', (item) => item.userId === currentUser.id)
      : null)
    setMessages(currentUser?.role === 'candidate' ? await Mail.list(currentUser.id) : [])
  }

  async function perform(action, successMessage) {
    setError('')
    setNotice('')
    try {
      await action()
      setNotice(successMessage)
      const current = await Auth.current()
      setUser(current)
      await refresh(current)
    } catch (reason) {
      setError(reason.message || 'The requested action could not be completed.')
    }
  }

  async function signIn(event) {
    event.preventDefault()
    const form = event.currentTarget
    await perform(async () => {
      const account = await Auth.login(form.elements.email.value, form.elements.password.value)
      const matches = loginType === 'candidate'
        ? account.role === 'candidate'
        : ['admin', 'hr', 'ops'].includes(account.role)
      if (!matches) {
        Auth.logout()
        throw new Error(`Use the ${loginType === 'candidate' ? 'employee' : 'admin'} account type for this account.`)
      }
      setUser(account)
      await Audit.log({ action: `${loginType}_login`, target: account.id, note: 'Signed in to recruitment portal' })
      await refresh(account)
    }, 'Signed in.')
  }

  async function register(event) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    const name = String(formData.get('name') || '').trim()
    const email = String(formData.get('email') || '').trim()
    const mobile = String(formData.get('mobile') || '').trim()
    const password = String(formData.get('password') || '')
    const role = String(formData.get('role') || 'candidate')
    if (password.length < 10 || !/\d/.test(password)) {
      setError('Use at least 10 characters and include at least one number.')
      return
    }
    if (!formData.get('privacy')) {
      setError('Confirm the prototype data notice before creating an account.')
      return
    }
    await perform(async () => {
      const created = await Auth.register({ name, email, mobile, password, role, verified: true })
      const signedIn = await Auth.login(email, password)
      setUser(signedIn)
      await Audit.log({ action: 'create_prototype_account', target: created.id, note: `Created ${role} account` })
      await refresh(signedIn)
    }, 'Account created.')
  }

  async function saveProfile(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const name = String(values.get('name') || '').trim()
    const mobile = String(values.get('mobile') || '').trim()
    if (!name || !mobile) {
      setError('Enter your name and mobile number.')
      return
    }
    await perform(async () => {
      const currentProfile = await DataService.find('profiles', (item) => item.userId === user.id)
      const personal = { ...(currentProfile?.personal || {}), name, mobile }
      if (currentProfile) {
        await DataService.update('profiles', currentProfile.id, { personal })
      } else {
        await DataService.create('profiles', { userId: user.id, personal, education: [], experience: [], licenses: [], resumeFileId: null })
      }
      await DataService.update('users', user.id, { name })
      await Audit.log({ action: 'update_candidate_profile', target: user.id, note: 'Updated name and mobile number' })
      window.dispatchEvent(new CustomEvent('sssi:auth-changed'))
    }, 'Profile saved.')
  }

  async function reviewServiceRequest(request, nextStatus) {
    await perform(async () => {
      const current = await DataService.get('requests', request.id)
      if (!current) throw new Error('Service request was not found.')
      const transitions = {
        submitted: ['under_review', 'accepted', 'declined'],
        under_review: ['accepted', 'declined'],
        info_requested: ['under_review', 'accepted', 'declined'],
        assessment_scheduled: ['proposal_issued', 'accepted', 'declined'],
        proposal_issued: ['accepted', 'declined'],
        accepted: ['mobilization'],
        declined: [],
        mobilization: [],
      }
      if (!(transitions[current.status] || []).includes(nextStatus)) {
        throw new Error(`This request cannot move from ${current.status} to ${nextStatus}.`)
      }
      let internalReason = ''
      if (nextStatus === 'declined') {
        internalReason = window.prompt('Enter an internal reason for declining this request.') || ''
        if (!internalReason.trim()) throw new Error('An internal reason is required to decline a request.')
      }
      const at = new Date().toISOString()
      const history = [...(current.history || []), {
        status: nextStatus,
        at,
        by: user.id,
        note: nextStatus === 'declined' ? 'Request declined' : `Request ${nextStatus.replaceAll('_', ' ')}`,
      }]
      const notes = internalReason
        ? [...(current.notes || []), { text: `Decline reason: ${internalReason.trim()}`, author: user.name, at }]
        : current.notes || []
      await DataService.update('requests', current.id, { status: nextStatus, history, notes })
      if (nextStatus === 'accepted') {
        await Mail.send('request_accepted', {
          toEmail: current.organization?.email,
          vars: { ref: current.ref, name: current.organization?.contact || 'Applicant' },
        })
      } else if (nextStatus === 'declined') {
        await Mail.send('request_declined', {
          toEmail: current.organization?.email,
          vars: { ref: current.ref, message: '', name: current.organization?.contact || 'Applicant' },
        })
      }
      await Audit.log({ action: `service_request_${nextStatus}`, target: current.id, note: internalReason.trim() || `Request ${nextStatus}` })
    }, `Service request ${nextStatus === 'accepted' ? 'approved' : nextStatus.replaceAll('_', ' ')}.`)
  }

  async function logout() {
    Auth.logout()
    setUser(null)
    setError('')
    setNotice('You have signed out.')
    await refresh(null)
  }

  async function applyStage(application, toStage, note = '') {
    await perform(async () => {
      const actor = user
      const errorMessage = canMove(application, toStage)
      if (errorMessage) throw new Error(errorMessage)
      if (toStage === 'interview_invited') {
        const date = document.getElementById(`interview-date-${application.id}`)?.value
        const time = document.getElementById(`interview-time-${application.id}`)?.value
        const location = document.getElementById(`interview-location-${application.id}`)?.value.trim()
        if (!date || !time || !location) throw new Error('Add an interview date, time and location or meeting link.')
        await DataService.update('applications', application.id, {
          interview: { mode: 'video', interviewers: actor.name, location, slots: [{ date, time }], selectedSlot: null, rescheduleCount: 0 },
        })
      }
      if (toStage === 'not_selected') {
        const reason = window.prompt('Enter the internal reason for closing this application.')
        if (!reason?.trim()) throw new Error('A reason is required to close an application.')
        note = reason.trim()
      }
      if (toStage === 'final_review') {
        const required = checks.filter((check) => check.applicationId === application.id)
        if (required.some((check) => check.status !== 'clear')) {
          if (user.role !== 'admin') throw new Error('Only an admin can record a manager override.')
          const reason = window.prompt('Manager override reason (required):')
          if (!reason?.trim()) throw new Error('A manager override reason is required.')
          note = `Manager override: ${reason.trim()}`
        }
      }
      if (toStage === 'screening' || toStage === 'shortlisted') {
        note = note || `Application moved to ${stageLabels[toStage]}.`
      }
      await move(application.id, toStage, { note, by: actor.id })
      if (toStage === 'final_review' && note.startsWith('Manager override:')) {
        await Audit.log({ action: 'background_check_manager_override', target: application.id, note: note.slice('Manager override:'.length).trim() })
      }
      if (toStage === 'background_checks') await createRequiredChecks(application)
    }, `Application updated: ${stageLabels[toStage]}.`)
  }

  async function confirmInterview(application, slot) {
    await perform(async () => {
      const current = await DataService.get('applications', application.id)
      await DataService.update('applications', application.id, {
        interview: { ...current.interview, selectedSlot: slot },
      })
      await move(application.id, 'interview_scheduled', { note: 'Candidate confirmed interview time', by: user.id })
    }, 'Interview time confirmed.')
  }

  async function completeInterview(application) {
    await perform(async () => {
      const recommendation = document.getElementById(`recommendation-${application.id}`).value
      await DataService.update('applications', application.id, {
        scorecard: { ...(application.scorecard || {}), recommendation, notes: 'Recorded by the Recruitment Team' },
      })
      await move(application.id, 'interview_completed', { note: `Interview completed; recommendation: ${recommendation}`, by: user.id })
    }, 'Interview recorded.')
  }

  async function saveDocument(event, documentRecord) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const file = values.get('file')
    const expiry = String(values.get('expiry') || '')
    if (expiringDocument.test(documentRecord.type) && !expiry) {
      setError('Enter an expiry date for this requirement.')
      return
    }
    if (expiry && new Date(`${expiry}T23:59:59`).getTime() < Date.now()) {
      setError('Expiry date cannot be in the past.')
      return
    }
    await perform(async () => {
      let fileId = documentRecord.fileId
      const versions = [...(documentRecord.versions || [])]
      if (file instanceof File && file.size) {
        if (file.size > 5 * 1024 * 1024) throw new Error('Files must be 5 MB or smaller.')
        if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) throw new Error('Upload a PDF, JPG or PNG file.')
        fileId = await DataService.putFile(file, { name: file.name })
        if (documentRecord.fileId) versions.push({ fileId: documentRecord.fileId, at: new Date().toISOString() })
      }
      await DataService.update('documents', documentRecord.id, {
        fileId,
        reference: String(values.get('reference') || '').trim(),
        expiry: expiry || null,
        status: file instanceof File && file.size
          ? 'pending'
          : documentRecord.status === 'rejected' || documentRecord.status === 'reupload' ? 'pending' : documentRecord.status,
        reason: '',
        versions,
      })
      await Audit.log({ action: 'upload_application_document', target: documentRecord.id, note: documentRecord.type })
    }, 'Requirement saved.')
  }

  async function submitDocuments(application) {
    await perform(async () => {
      const required = documents.filter((item) => item.applicationId === application.id)
      if (!required.length || required.some((item) => !item.fileId)) throw new Error('Upload every listed requirement before submitting.')
      await move(application.id, 'documents_review', { note: 'Candidate submitted requirements', by: user.id })
    }, 'Requirements submitted for review.')
  }

  async function signConsent(application, event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const typedName = String(formData.get('consent-name') || '').trim()
    if (!formData.get('consent-check')) {
      setError('Confirm that you have read the consent statement.')
      return
    }
    if (typedName.toLowerCase() !== user.name.toLowerCase()) {
      setError('Enter your full name as shown on your account.')
      return
    }
    await perform(async () => {
      await DataService.update('applications', application.id, { consentSignedAt: new Date().toISOString(), consentName: typedName })
      await Audit.log({ action: 'sign_background_check_consent', target: application.id, note: 'Candidate signed consent' })
    }, 'Consent recorded.')
  }

  async function reviewDocument(application, documentRecord, status) {
    let reason = ''
    if (status !== 'verified') {
      reason = window.prompt(status === 'rejected' ? 'Reason for rejection:' : 'What should the candidate change?') || ''
      if (!reason.trim()) {
        setError('A reason or re-upload instruction is required.')
        return
      }
    }
    await perform(async () => {
      if (status === 'verified' && !documentRecord.fileId) throw new Error('Upload a file before verifying this requirement.')
      await DataService.update('documents', documentRecord.id, { status, reason: reason.trim() })
      await Mail.send('document_decision', {
        toUserId: application.userId,
        vars: {
          document: documentRecord.type,
          decision: status === 'verified' ? 'verified' : status === 'rejected' ? 'rejected' : 'requested for re-upload',
          reason: reason.trim(),
        },
      })
      await Audit.log({ action: `document_${status}`, target: documentRecord.id, note: reason.trim() || 'Document verified' })
    }, `Requirement marked ${status}.`)
  }

  async function downloadDocument(documentRecord) {
    setError('')
    try {
      const record = await DataService.getFile(documentRecord.fileId)
      if (!record?.blob) throw new Error('The uploaded file is not available in prototype storage.')
      const url = URL.createObjectURL(record.blob)
      const link = document.createElement('a')
      link.href = url
      link.download = record.meta?.name || `${documentRecord.type}-requirement`
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (reason) {
      setError(reason.message || 'The uploaded file could not be opened.')
    }
  }

  async function startChecks(application) {
    await perform(async () => {
      const currentDocs = documents.filter((item) => item.applicationId === application.id)
      if (!application.consentSignedAt || currentDocs.some((item) => item.status !== 'verified')) {
        throw new Error('The candidate must sign consent and all requirements must be verified first.')
      }
      await move(application.id, 'background_checks', { note: 'Requirements verified and consent recorded', by: user.id })
      await createRequiredChecks(application)
    }, 'Pre-employment checks started.')
  }

  async function saveCheck(check, event) {
    const form = event.currentTarget
    const values = new FormData(form)
    await perform(async () => {
      const status = String(values.get('status'))
      await DataService.update('checks', check.id, {
        status,
        date: String(values.get('date') || ''),
        reviewer: user.name || user.email,
        notes: String(values.get('notes') || ''),
      })
      await Audit.log({ action: 'update_background_check', target: check.id, note: status })
    }, 'Background check updated.')
  }

  async function issueOffer(application, event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const offer = {
      startDate: String(values.get('startDate')),
      compensation: String(values.get('compensation')).trim(),
      terms: String(values.get('terms')).trim(),
      deadline: String(values.get('deadline')),
    }
    if (Object.values(offer).some((value) => !value)) {
      setError('Complete each offer field before issuing it.')
      return
    }
    await perform(async () => {
      await DataService.update('applications', application.id, { offer })
      await move(application.id, 'offer_issued', { note: 'Offer issued', by: user.id })
      await Audit.log({ action: 'issue_job_offer', target: application.id, note: `Response deadline ${offer.deadline}` })
    }, 'Offer issued to the candidate.')
  }

  async function respondToOffer(application, decision, event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    if (String(values.get('offer-name') || '').trim().toLowerCase() !== user.name.toLowerCase()) {
      setError('Enter your full name as shown on your account.')
      return
    }
    await perform(async () => {
      await move(application.id, decision, { note: `Candidate ${decision === 'offer_accepted' ? 'accepted' : 'declined'} the offer`, by: user.id })
    }, decision === 'offer_accepted' ? 'Offer accepted.' : 'Offer declined.')
  }

  async function saveOnboarding(application, event, markHired = false) {
    const form = event.currentTarget
    const completed = [...form.querySelectorAll('input[name="task"]:checked')].map((input) => input.value)
    await perform(async () => {
      if (markHired) {
        if (completed.length !== onboardingTasks.length) throw new Error('Complete every onboarding task before marking the candidate hired.')
      }
      await DataService.update('applications', application.id, { onboarding: completed })
      if (markHired) {
        await move(application.id, 'hired', { note: 'Onboarding completed', by: user.id })
      } else if (application.stage === 'offer_accepted') {
        await move(application.id, 'onboarding', { note: 'Onboarding started', by: user.id })
      }
      await Audit.log({ action: markHired ? 'hire_candidate' : 'update_onboarding_checklist', target: application.id, note: `${completed.length} tasks complete` })
    }, markHired ? 'Candidate marked as hired.' : 'Onboarding updated.')
  }

  async function sendMessage(application, event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    await perform(async () => {
      const subject = String(values.get('subject') || '').trim()
      const body = String(values.get('body') || '').trim()
      if (!subject || !body) throw new Error('Enter both a subject and a message.')
      await Mail.sendCustom({ toUserId: application.userId, subject, body })
      await Audit.log({ action: 'send_candidate_message', target: application.id, note: subject })
    }, 'Message added to the candidate mailbox.')
  }

  if (loading) return <PortalFrame><p role="status">Loading the prototype portal…</p></PortalFrame>
  if (!user) {
    return <PortalFrame>
      <header className="portal-heading">
        <p className="portal-kicker">RECRUITMENT PORTAL</p>
        <h1 id="page-heading">Employee and admin access</h1>
        <p>This prototype stores demo records in this browser only. Do not enter real personal or employment information.</p>
      </header>
      <div className="portal-auth-grid">
        <section className="portal-panel">
          <div className="portal-tab-row" role="group" aria-label="Account type">
            <button type="button" className={loginType === 'candidate' ? 'is-selected' : ''} onClick={() => setLoginType('candidate')}>Employee</button>
            <button type="button" className={loginType === 'admin' ? 'is-selected' : ''} onClick={() => setLoginType('admin')}>Admin</button>
          </div>
          <h2>{registering ? 'Create a prototype account' : `Sign in as ${loginType === 'candidate' ? 'an employee' : 'an admin'}`}</h2>
          {registering ? <form key="register-form" className="portal-form" onSubmit={register}>
            <label>Account type
              <select name="role" defaultValue={loginType}>
                <option value="candidate">Employee / applicant</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <label>Full name<input name="name" autoComplete="name" required /></label>
            <label>Email<input name="email" type="email" autoComplete="email" required /></label>
            <label>Mobile<input name="mobile" type="tel" autoComplete="tel" required /></label>
            <label>Password (10+ characters, one number)<input name="password" type="password" autoComplete="new-password" minLength="10" required /></label>
            <label className="portal-checkbox"><input type="checkbox" name="privacy" required /> I understand this is a local prototype and will use sample information only.</label>
            <button className="portal-primary" type="submit">Create account</button>
          </form> : <form key="login-form" className="portal-form" onSubmit={signIn}>
            <label>Email<input name="email" type="email" autoComplete="username" value={loginEmail} onChange={(event) => setLoginEmail(event.target.value)} required /></label>
            <label>Password<input name="password" type="password" autoComplete="current-password" value={loginPassword} onChange={(event) => setLoginPassword(event.target.value)} required /></label>
            <button className="portal-primary" type="submit">Sign in</button>
          </form>}
          <button type="button" className="portal-text-button" onClick={() => { setRegistering(!registering); setError(''); setNotice('') }}>
            {registering ? 'Already have an account? Sign in' : 'Create an employee or admin account'}
          </button>
          <div className="portal-demo-accounts">
            <h3>Temporary demo accounts</h3>
            <p>Password for each account: <code>Password1!</code></p>
            <button type="button" onClick={() => { setLoginType('candidate'); setRegistering(false); setLoginEmail('candidate1@demo.local'); setLoginPassword('Password1!') }}>Fill employee account</button>
            <button type="button" onClick={() => { setLoginType('admin'); setRegistering(false); setLoginEmail('admin@demo.local'); setLoginPassword('Password1!') }}>Fill admin account</button>
            <small>Admin registration is enabled for demonstration only. This is not a secure access-control system.</small>
          </div>
        </section>
        <section className="portal-panel portal-explainer">
          <h2>Hiring stages</h2>
          <ol>{trackerStages.map((stage) => <li key={stage}>{stageLabels[stage]}</li>)}</ol>
          <p>Applications, messages, requirement files, review decisions and progress are saved in this browser. No email or upload leaves this device.</p>
        </section>
      </div>
      <PortalAlerts error={error} notice={notice} />
    </PortalFrame>
  }

  const isAdmin = ['admin', 'hr', 'ops'].includes(user.role)
  const canReviewServices = ['admin', 'ops'].includes(user.role)
  return <PortalFrame>
    <header className="portal-heading portal-dashboard-heading">
      <p className="portal-kicker">{isAdmin ? 'ADMIN WORKSPACE' : 'EMPLOYEE WORKSPACE'}</p>
      <h1 id="page-heading">{isAdmin ? 'Recruitment overview' : `Welcome, ${user.name}`}</h1>
      <div className="portal-user-row"><span>{user.email}</span><button type="button" className="portal-secondary" onClick={logout}>Sign out</button></div>
    </header>
    <PortalAlerts error={error} notice={notice} />
    {isAdmin ? <AdminWorkspace
      applications={applications} users={users} positions={positions} documents={documents} checks={checks}
      serviceRequests={serviceRequests} services={services} canReviewServices={canReviewServices}
      onMove={applyStage} onCompleteInterview={completeInterview} onReviewDocument={reviewDocument}
      onDownloadDocument={downloadDocument}
      onStartChecks={startChecks} onSaveCheck={saveCheck} onIssueOffer={issueOffer}
      onSaveOnboarding={saveOnboarding} onSendMessage={sendMessage} onReviewServiceRequest={reviewServiceRequest}
    /> : <EmployeeWorkspace
      user={user} profile={profile} applications={applications} positions={positions} documents={documents} messages={messages}
      onSaveProfile={saveProfile}
      onOpenConcierge={() => navigate('lobby')}
      onSaveDocument={saveDocument} onSubmitDocuments={submitDocuments}
      onSignConsent={signConsent} onConfirmInterview={confirmInterview}
      onRespondToOffer={respondToOffer} onMarkRead={async (message) => {
        await Mail.markRead(message.id)
        setMessages(await Mail.list(user.id))
      }}
    />}
  </PortalFrame>
}

function PortalFrame({ children }) {
  return <div className="recruitment-portal"><div className="portal-inner">{children}</div></div>
}

function PortalAlerts({ error, notice }) {
  return <div className="portal-alerts" aria-live="polite">
    {error && <p className="portal-alert portal-error" role="alert">{error}</p>}
    {notice && <p className="portal-alert portal-notice" role="status">{notice}</p>}
  </div>
}

function EmployeeWorkspace({
  user, profile, applications, positions, documents, messages, onOpenConcierge,
  onSaveDocument, onSubmitDocuments, onSignConsent,
  onConfirmInterview, onRespondToOffer, onMarkRead, onSaveProfile,
}) {
  return <div className="portal-content">
    <section className="portal-panel">
      <h2>My profile</h2>
      <p>Update your contact details for this prototype account.</p>
      <form className="portal-form" onSubmit={onSaveProfile}>
        <label>Full name<input name="name" autoComplete="name" defaultValue={profile?.personal?.name || user.name || ''} required /></label>
        <label>Email<input value={user.email} readOnly aria-label="Account email" /></label>
        <label>Mobile<input name="mobile" type="tel" autoComplete="tel" defaultValue={profile?.personal?.mobile || ''} required /></label>
        <button className="portal-secondary" type="submit">Save profile</button>
      </form>
    </section>
    <section className="portal-panel">
      <h2>Apply for a position</h2>
      <p>Create applications in the concierge popup. Use this portal to track progress and submit documents if requested.</p>
      <button className="portal-primary" type="button" onClick={onOpenConcierge}>Open concierge application form</button>
    </section>

    <section className="portal-panel">
      <div className="portal-section-title"><div><p className="portal-kicker">YOUR APPLICATIONS</p><h2>Hiring tracker</h2></div><span>{applications.length} total</span></div>
      {applications.length ? <div className="portal-application-list">
        {applications.map((application) => {
          const position = positions.find((item) => item.id === application.positionId)
          const applicationDocuments = documents.filter((item) => item.applicationId === application.id)
          return <article className="portal-application" key={application.id}>
            <div className="portal-application-title"><div><h3>{position?.title || 'Position'}</h3><p>Application ID: {application.id}</p></div><StatusLabel stage={application.stage} /></div>
            <HiringTracker stage={application.stage} />
            <p className="portal-next-step"><strong>Next step:</strong> {nextStep(application.stage)}</p>
            {application.stage === 'interview_invited' && <section className="portal-subpanel">
              <h4>Interview invitation</h4>
              {(application.interview?.slots || []).map((slot) => <button type="button" className="portal-secondary" key={`${slot.date}-${slot.time}`} onClick={() => onConfirmInterview(application, slot)}>Confirm {slot.date} at {slot.time}</button>)}
              <p>{application.interview?.mode || 'Interview'} · {application.interview?.location}</p>
            </section>}
            {documentStages.has(application.stage) && <DocumentChecklist
              application={application} documents={applicationDocuments}
              onSave={onSaveDocument} onSubmit={onSubmitDocuments}
            />}
            {application.stage === 'documents_review' && applicationDocuments.length > 0 && applicationDocuments.every((item) => item.status === 'verified') && !application.consentSignedAt && <form className="portal-subpanel portal-form" onSubmit={(event) => onSignConsent(application, event)}>
              <h4>Background-check consent</h4>
              <p>Sign to confirm that the Recruitment Team may record the pre-employment checks for this application. The team records checks manually.</p>
              <label className="portal-checkbox"><input type="checkbox" name="consent-check" required /> I have read and agree to this consent.</label>
              <label>Type your full name<input name="consent-name" autoComplete="name" required /></label>
              <button className="portal-primary" type="submit">Sign consent</button>
            </form>}
            {application.consentSignedAt && <p className="portal-inline-status">✓ Consent signed on {new Date(application.consentSignedAt).toLocaleDateString()}</p>}
            {application.stage === 'offer_issued' && <section className="portal-subpanel">
              <h4>Offer details</h4>
              <dl className="portal-details"><dt>Start date</dt><dd>{application.offer?.startDate}</dd><dt>Compensation</dt><dd>{application.offer?.compensation}</dd><dt>Terms</dt><dd>{application.offer?.terms}</dd><dt>Respond by</dt><dd>{application.offer?.deadline}</dd></dl>
              <form className="portal-form" onSubmit={(event) => onRespondToOffer(application, 'offer_accepted', event)}>
                <label>Type your full name to accept<input name="offer-name" required /></label>
                <button className="portal-primary" type="submit">Accept offer</button>
              </form>
              <form className="portal-form" onSubmit={(event) => onRespondToOffer(application, 'offer_declined', event)}>
                <label>Type your full name to decline<input name="offer-name" required /></label>
                <button className="portal-secondary" type="submit">Decline offer</button>
              </form>
            </section>}
            {application.stage === 'onboarding' && <section className="portal-subpanel"><h4>Onboarding</h4><ul>{onboardingTasks.map((task) => <li key={task}>{(application.onboarding || []).includes(task) ? '✓' : '○'} {task}</li>)}</ul><p>The Recruitment Team will update this checklist.</p></section>}
            <ApplicationHistory application={application} />
          </article>
        })}
      </div> : <p className="portal-empty">No applications yet. Choose a position above to begin.</p>}
    </section>

    <section className="portal-panel">
      <h2>Mailbox</h2>
      {messages.length ? <div className="portal-message-list">{messages.map((message) => <article className="portal-message" key={message.id}>
        <div><strong>{message.subject}</strong><span>{message.read ? 'Read' : 'Unread'}</span></div>
        <p>{message.body}</p>
        {!message.read && <button type="button" className="portal-text-button" onClick={() => onMarkRead(message)}>Mark as read</button>}
      </article>)}</div> : <p className="portal-empty">No messages yet.</p>}
    </section>
  </div>
}

function AdminWorkspace({
  applications, users, positions, documents, checks, serviceRequests, services, canReviewServices, onReviewServiceRequest, onMove, onCompleteInterview,
  onReviewDocument, onDownloadDocument, onStartChecks, onSaveCheck, onIssueOffer, onSaveOnboarding, onSendMessage,
}) {
  const [activeSection, setActiveSection] = useState('applications')
  return <div className="portal-content">
    <nav className="portal-admin-navigation" aria-label="Admin workspace sections">
      <button type="button" aria-pressed={activeSection === 'applications'} onClick={() => setActiveSection('applications')}>Hiring applications <span>{applications.length}</span></button>
      {canReviewServices && <button type="button" aria-pressed={activeSection === 'services'} onClick={() => setActiveSection('services')}>Service applications <span>{serviceRequests.length}</span></button>}
    </nav>
    {activeSection === 'applications' ? <section className="portal-panel" aria-labelledby="admin-applications-title">
      <div className="portal-section-title"><div><p className="portal-kicker">CANDIDATE PIPELINE</p><h2 id="admin-applications-title">Applications</h2></div><span>{applications.length} total</span></div>
      <p className="portal-admin-hint">Open an applicant record to review progress, documents and available actions.</p>
      {applications.length ? <div className="portal-application-list">
        {applications.map((application) => {
          const candidate = users.find((item) => item.id === application.userId)
          const position = positions.find((item) => item.id === application.positionId)
          const applicationDocuments = documents.filter((item) => item.applicationId === application.id)
          const applicationChecks = checks.filter((item) => item.applicationId === application.id)
          return <article className="portal-application" key={application.id}>
            <div className="portal-application-title"><div><h3>{candidate?.name || 'Applicant'}</h3><p>{candidate?.email} · {position?.title}</p><p>Application ID: {application.id}</p></div><StatusLabel stage={application.stage} /></div>
            <details className="portal-admin-details">
              <summary>Open application review and hiring actions</summary>
              <div className="portal-admin-details-content">
                <HiringTracker stage={application.stage} />
                <div className="portal-subpanel">
                  <h4>Application decision</h4>
                  <p>{application.answers?.coverNote || 'No cover note provided.'}</p>
                  <div className="portal-actions">
                    {(NEXT[application.stage] || []).filter((stage) => !['background_checks', 'onboarding', 'hired', 'offer_accepted', 'offer_declined'].includes(stage)).map((stage) => stage === 'interview_invited'
                      ? <InterviewInvite key={stage} application={application} onInvite={() => onMove(application, stage)} />
                      : stage === 'interview_completed'
                        ? <button className="portal-primary" type="button" key={stage} onClick={() => onCompleteInterview(application)}>Record interview outcome</button>
                        : <button className={stage === 'not_selected' ? 'portal-secondary' : 'portal-primary'} type="button" key={stage} onClick={() => onMove(application, stage)}>{stage === 'not_selected' ? 'Close application' : `Move to ${stageLabels[stage]}`}</button>)}
                  </div>
                  {application.stage === 'interview_completed' && <label>Interview recommendation
                    <select id={`recommendation-${application.id}`} defaultValue={application.scorecard?.recommendation || 'advance'}>
                      <option value="advance">Advance</option><option value="hold">Hold</option><option value="do-not-advance">Do not advance</option>
                    </select>
                  </label>}
                </div>
                {documentStages.has(application.stage) && <AdminDocumentReview application={application} documents={applicationDocuments} onReview={onReviewDocument} onDownload={onDownloadDocument} />}
                {application.stage === 'documents_review' && <div className="portal-subpanel">
                  <h4>Consent and document gate</h4>
                  <p>Consent: {application.consentSignedAt ? `Signed ${new Date(application.consentSignedAt).toLocaleDateString()}` : 'Awaiting employee'}</p>
                  <p>Verified requirements: {applicationDocuments.filter((item) => item.status === 'verified').length} / {applicationDocuments.length}</p>
                  <button className="portal-primary" type="button" onClick={() => onStartChecks(application)}>Start background checks</button>
                </div>}
                {application.stage === 'background_checks' && <AdminChecks application={application} checks={applicationChecks} onSave={onSaveCheck} onMove={onMove} />}
                {application.stage === 'final_review' && <form className="portal-subpanel portal-form" onSubmit={(event) => onIssueOffer(application, event)}>
                  <h4>Prepare a job offer</h4>
                  <label>Start date<input name="startDate" type="date" required /></label>
                  <label>Compensation summary<input name="compensation" required /></label>
                  <label>Terms summary<textarea name="terms" rows="3" required /></label>
                  <label>Response deadline<input name="deadline" type="date" required /></label>
                  <button className="portal-primary" type="submit">Issue offer</button>
                </form>}
                {['offer_accepted', 'onboarding', 'hired'].includes(application.stage) && <form className="portal-subpanel portal-form" onSubmit={(event) => onSaveOnboarding(application, event, application.stage === 'onboarding')}>
                  <h4>{application.stage === 'hired' ? 'Hiring complete' : 'Onboarding checklist'}</h4>
                  {onboardingTasks.map((task) => <label className="portal-checkbox" key={task}><input name="task" type="checkbox" value={task} defaultChecked={(application.onboarding || []).includes(task)} disabled={application.stage === 'hired'} />{task}</label>)}
                  {application.stage === 'offer_accepted' && <button className="portal-primary" type="submit">Start onboarding</button>}
                  {application.stage === 'onboarding' && <>
                    <button className="portal-secondary" type="button" onClick={(event) => onSaveOnboarding(application, { currentTarget: event.currentTarget.form }, false)}>Save checklist</button>
                    <button className="portal-primary" type="submit">Mark as hired</button>
                  </>}
                  {application.stage === 'hired' && <p>All onboarding steps are complete.</p>}
                </form>}
                <form className="portal-subpanel portal-form" onSubmit={(event) => onSendMessage(application, event)}>
                  <h4>Send an update</h4>
                  <label>Subject<input name="subject" required /></label>
                  <label>Message<textarea name="body" rows="3" required /></label>
                  <button className="portal-secondary" type="submit">Send to employee mailbox</button>
                </form>
                <ApplicationHistory application={application} showNotes />
              </div>
            </details>
          </article>
        })}
      </div> : <p className="portal-empty">No applications are waiting for review.</p>}
    </section>
      : <AdminServiceRequests requests={serviceRequests} services={services} onReview={onReviewServiceRequest} />}
  </div>
}

function AdminServiceRequests({ requests, services, onReview }) {
  return <section className="portal-panel">
    <div className="portal-section-title">
      <div><p className="portal-kicker">CLIENT SERVICES</p><h2>Service applications</h2></div>
      <span>{requests.length} total</span>
    </div>
    {requests.length ? <div className="portal-application-list">
      {requests.map((request) => {
        const serviceNames = (request.serviceIds || [])
          .map((id) => services.find((service) => service.id === id)?.name)
          .filter(Boolean)
        const closed = ['declined', 'mobilization'].includes(request.status)
        return <article className="portal-application" key={request.id}>
          <div className="portal-application-title">
            <div>
              <h3>{request.organization?.company || request.organization?.name || 'Service applicant'}</h3>
              <p>Reference: {request.ref}</p>
            </div>
            <StatusLabel status={request.status} />
          </div>
          <details className="portal-admin-details">
            <summary>Open service request details and review actions</summary>
            <dl className="portal-details">
              <dt>Contact</dt><dd>{request.organization?.contact || request.answers?.contactName || 'Not provided'}</dd>
              <dt>Email</dt><dd>{request.organization?.email || 'Not provided'}</dd>
              <dt>Service</dt><dd>{request.answers?.serviceArea || serviceNames.join(', ') || 'Not specified'}</dd>
              <dt>Request</dt><dd>{request.answers?.engagement || 'Not specified'}</dd>
              <dt>Submitted</dt><dd>{request.submittedAt ? new Date(request.submittedAt).toLocaleString() : 'Not available'}</dd>
            </dl>
            <div className="portal-actions">
              {request.status === 'submitted' && <button className="portal-secondary" type="button" onClick={() => onReview(request, 'under_review')}>Mark under review</button>}
              {!closed && request.status !== 'accepted' && <button className="portal-primary" type="button" onClick={() => onReview(request, 'accepted')}>Approve service request</button>}
              {!closed && request.status !== 'accepted' && <button className="portal-secondary" type="button" onClick={() => onReview(request, 'declined')}>Decline</button>}
              {request.status === 'accepted' && <button className="portal-primary" type="button" onClick={() => onReview(request, 'mobilization')}>Start mobilization</button>}
            </div>
            <ApplicationHistory application={{ ...request, history: (request.history || []).map((entry) => ({ ...entry, stage: entry.status })) }} showNotes />
          </details>
        </article>
      })}
    </div> : <p className="portal-empty">No service applications have been submitted.</p>}
  </section>
}

function InterviewInvite({ application, onInvite }) {
  return <div className="portal-interview-invite">
    <label>Interview date<input id={`interview-date-${application.id}`} type="date" required /></label>
    <label>Time<input id={`interview-time-${application.id}`} type="time" required /></label>
    <label>Location or meeting link<input id={`interview-location-${application.id}`} required /></label>
    <button className="portal-primary" type="button" onClick={onInvite}>Send interview invitation</button>
  </div>
}

function DocumentChecklist({ application, documents, onSave, onSubmit }) {
  return <section className="portal-subpanel">
    <h4>Required documents</h4>
    {documents.length ? <div className="portal-document-list">{documents.map((documentRecord) => <form className="portal-document" key={documentRecord.id} onSubmit={(event) => onSave(event, documentRecord)}>
      <div className="portal-document-heading"><strong>{documentRecord.type}</strong><StatusLabel status={documentRecord.status} /></div>
      {documentRecord.reason && <p className="portal-document-reason">Update requested: {documentRecord.reason}</p>}
      <label>Reference number<input name="reference" defaultValue={documentRecord.reference || ''} /></label>
      {expiringDocument.test(documentRecord.type) && <label>Expiry date<input name="expiry" type="date" defaultValue={documentRecord.expiry || ''} /></label>}
      <label>Upload file (PDF, JPG or PNG; 5 MB maximum)<input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" /></label>
      {documentRecord.fileId && <p>File on record · {documentRecord.versions?.length || 0} previous version(s)</p>}
      <button className="portal-secondary" type="submit">Save requirement</button>
    </form>)}</div> : <p>Requirements are being prepared.</p>}
    {application.stage === 'documents_requested' && <button className="portal-primary" type="button" onClick={() => onSubmit(application)}>Submit all requirements</button>}
  </section>
}

function AdminDocumentReview({ application, documents, onReview, onDownload }) {
  return <section className="portal-subpanel">
    <h4>Requirement review</h4>
    {documents.length ? <div className="portal-document-list">{documents.map((documentRecord) => <article className="portal-document" key={documentRecord.id}>
      <div className="portal-document-heading"><strong>{documentRecord.type}</strong><StatusLabel status={documentRecord.status} /></div>
      <p>{documentRecord.fileId ? 'File submitted' : 'Waiting for file'} · Reference: {documentRecord.reference || 'Not provided'} · Expiry: {documentRecord.expiry || 'Not provided'}</p>
      {documentRecord.reason && <p>Previous instruction: {documentRecord.reason}</p>}
      <div className="portal-actions">
        {documentRecord.fileId && <button className="portal-secondary" type="button" onClick={() => onDownload(documentRecord)}>Download file</button>}
        <button className="portal-primary" type="button" disabled={!documentRecord.fileId} onClick={() => onReview(application, documentRecord, 'verified')}>Verify</button>
        <button className="portal-secondary" type="button" onClick={() => onReview(application, documentRecord, 'rejected')}>Reject</button>
        <button className="portal-secondary" type="button" onClick={() => onReview(application, documentRecord, 'reupload')}>Request re-upload</button>
      </div>
    </article>)}</div> : <p>No requirements were generated.</p>}
  </section>
}

function AdminChecks({ application, checks, onSave, onMove }) {
  return <section className="portal-subpanel">
    <h4>Background checks</h4>
    {checks.length ? checks.map((check) => <form className="portal-check-row" key={check.id} onSubmit={(event) => onSave(check, event)}>
      <strong>{check.type.replaceAll('_', ' ')}</strong>
      <label>Status<select name="status" defaultValue={check.status}><option>pending</option><option>in_progress</option><option>clear</option><option>requires_review</option><option>unable_to_verify</option></select></label>
      <label>Review date<input name="date" type="date" defaultValue={check.date || ''} /></label>
      <label>Notes<textarea name="notes" defaultValue={check.notes || ''} rows="2" /></label>
      <button className="portal-secondary" type="submit">Save check</button>
    </form>) : <p>No required checks were configured for this position.</p>}
    {(NEXT[application.stage] || []).includes('final_review') && <button className="portal-primary" type="button" onClick={() => onMove(application, 'final_review', 'All required checks reviewed')}>Move to final review</button>}
  </section>
}

function HiringTracker({ stage }) {
  const currentIndex = trackerStages.indexOf(stage)
  return <ol className="portal-tracker" aria-label="Hiring progress">
    {trackerStages.map((item, index) => {
      const current = item === stage
      const complete = currentIndex >= 0 && index < currentIndex
      return <li className={current ? 'is-current' : complete ? 'is-complete' : ''} key={item}>
        <span aria-hidden="true">{complete ? '✓' : current ? '◷' : '○'}</span><span>{stageLabels[item]}</span>
      </li>
    })}
  </ol>
}

function StatusLabel({ stage, status }) {
  const value = status || stage
  const label = stageLabels[value] || value?.replaceAll('_', ' ') || 'Pending'
  const icon = ['hired', 'offer_accepted', 'verified', 'clear', 'accepted'].includes(value) ? '✓'
    : ['not_selected', 'withdrawn', 'offer_declined', 'rejected', 'requires_review', 'unable_to_verify'].includes(value) ? '!'
      : ['applied', 'screening', 'shortlisted', 'interview_invited', 'interview_scheduled', 'interview_completed', 'documents_requested', 'documents_review', 'background_checks', 'final_review', 'offer_issued', 'onboarding', 'in_progress', 'under_review', 'info_requested', 'assessment_scheduled', 'proposal_issued'].includes(value) ? '◷' : '○'
  return <span className={`portal-status portal-status-${value}`}><span aria-hidden="true">{icon}</span>{label}</span>
}

function ApplicationHistory({ application, showNotes = false }) {
  const history = [...(application.history || [])].reverse()
  return <details className="portal-history">
    <summary>Progress history ({history.length})</summary>
    <ol>{history.map((entry, index) => <li key={`${entry.at}-${index}`}><strong>{stageLabels[entry.stage] || entry.stage}</strong><span>{new Date(entry.at).toLocaleString()}</span>{showNotes && entry.note && <p>{entry.note}</p>}</li>)}</ol>
  </details>
}

async function createRequiredChecks(application) {
  const position = await DataService.get('positions', application.positionId)
  const existing = (await DataService.all('checks')).filter((item) => item.applicationId === application.id)
  for (const type of position?.requiredChecks || checkTypes) {
    if (!existing.some((item) => item.type === type)) {
      await DataService.create('checks', {
        applicationId: application.id, type, status: 'pending', date: null, reviewer: '', notes: '',
      })
    }
  }
}

async function ensureApplicationDocuments(application) {
  const position = await DataService.get('positions', application.positionId)
  const existing = (await DataService.all('documents')).filter((item) => item.applicationId === application.id)
  for (const type of position?.requiredDocs || []) {
    if (!existing.some((item) => item.type === type)) {
      await DataService.create('documents', {
        applicationId: application.id,
        type,
        fileId: null,
        reference: '',
        expiry: null,
        status: 'pending',
        reason: '',
        versions: [],
      })
    }
  }
}

function nextStep(stage) {
  return ({
    applied: 'The Recruitment Team will review your application.',
    screening: 'The Recruitment Team is completing an initial review.',
    shortlisted: 'The Recruitment Team may invite you to an interview.',
    interview_invited: 'Confirm one of the proposed interview times.',
    interview_scheduled: 'Prepare for your confirmed interview.',
    interview_completed: 'The Recruitment Team will record its review.',
    documents_requested: 'Upload each requested item and submit the checklist.',
    documents_review: 'The Recruitment Team is reviewing your requirements.',
    background_checks: 'The Recruitment Team is recording pre-employment checks.',
    final_review: 'The Recruitment Team is completing its final review.',
    offer_issued: 'Review and respond to the offer.',
    offer_accepted: 'The Recruitment Team will prepare onboarding.',
    offer_declined: 'No further action is required.',
    onboarding: 'The Recruitment Team is updating onboarding steps.',
    hired: 'The hiring process is complete.',
    not_selected: 'No further action is required.',
    withdrawn: 'No further action is required.',
  })[stage] || 'Wait for the next update.'
}
