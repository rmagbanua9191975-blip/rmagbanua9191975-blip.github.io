import { ArrowLeft, ArrowRight, LockKeyhole } from 'lucide-react'
import { serviceDomains, servicePostures } from '../data/siteData.js'
import { ChoiceList, Confirmation, Eyebrow, IntakeActions, IntakeLayout, Receipt, StepBlock } from './SiteShared.jsx'

export function ClientIntake({ step, setStep, form, update, error, next, sent, reference, submitting, transmit, navigate }) {
  const labels = ['Service', 'Engagement', 'Contact', 'Review']
  if (sent) return <Confirmation title="Your service request was saved." copy="The request is stored in this browser prototype. An admin can review and approve it from the portal. This does not send information to Soliman Security Services, Inc." reference={reference} action="Return to concierge" onAction={() => navigate('lobby')} />
  const fields = [['name', 'Name', 'Full name', 'text', true], ['organization', 'Organization', 'Company or site name', 'text', false], ['phone', 'Direct phone', '+63', 'tel', false], ['email', 'Email address', 'you@company.com', 'email', true]]
  return <IntakeLayout step={step} labels={labels} title="A service enquiry." subtitle="Tell us what you need. This prototype saves the request locally for admin review; it does not contact the company.">
    {step === 0 && <StepBlock number="01" eyebrow="Service requirement" title="What can we assist with?" description="Select the service area closest to your requirement."><ChoiceList label="Service area" options={serviceDomains} value={form.scope} onChange={(value) => update('scope', value)} /></StepBlock>}
    {step === 1 && <StepBlock number="02" eyebrow="Engagement" title="Where are you in the process?" description="This helps frame the first conversation."><ChoiceList label="Engagement preference" options={servicePostures} value={form.posture} onChange={(value) => update('posture', value)} /></StepBlock>}
    {step === 2 && <StepBlock number="03" eyebrow="Contact details" title="Add sample contact details." description="Only name and email are required to demonstrate the request flow. Use sample information."><div className="field-grid">{fields.map(([key, label, placeholder, type, required]) => <label className="form-field" key={key}><span>{label}{required && <i> *</i>}</span><input type={type} value={form[key]} placeholder={placeholder} required={required} onChange={(event) => update(key, event.target.value)} /></label>)}</div></StepBlock>}
    {step === 3 && <StepBlock number="04" eyebrow="Service request summary" title="Review before submitting." description="Your request will be saved in this browser for admin review. It will not be sent to Soliman Security Services, Inc."><Receipt rows={[["Service", form.scope], ["Engagement", form.posture], ["Name", form.name], ["Organization", form.organization], ["Phone", form.phone], ["Email", form.email]]} /><div className="privacy-note"><LockKeyhole size={14} />Use sample information only. This is a local prototype.</div></StepBlock>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {step < 3 ? <IntakeActions step={step} setStep={setStep} next={next} total={4} /> : <div className="intake-actions"><button className="button-quiet" onClick={() => setStep(2)}><ArrowLeft size={15} />Edit details</button><button className="button-primary" onClick={transmit} disabled={submitting}>{submitting ? 'Saving request…' : 'Submit service request'} <ArrowRight size={15} /></button></div>}
  </IntakeLayout>
}

export function CareerIntake({
  user, positions, positionsLoading, positionId, setPositionId, coverNote, setCoverNote,
  error, submitting, sent, applicationId, onSubmit, onOpenPortal, navigate,
}) {
  if (sent) return <Confirmation
    title="Application submitted."
    copy="Your application is saved in this browser prototype. Check the employee portal for progress and any document requests; no email or upload leaves this device."
    reference={`APPLICATION / ${applicationId}`}
    action="View application tracker"
    onAction={() => navigate('portal')}
  />

  if (positionsLoading && !user) {
    return <IntakeLayout step={0} labels={['Account', 'Application']} title="Checking your account." subtitle="The concierge is loading your local prototype account and available role categories.">
      <StepBlock number="01" eyebrow="Employee account" title="One moment." description="Your account is checked only in this browser prototype.">
        <p role="status">Loading application options…</p>
      </StepBlock>
    </IntakeLayout>
  }

  if (!user || user.role !== 'candidate') {
    return <IntakeLayout step={0} labels={['Account', 'Application']} title="Sign in to apply." subtitle="Applications are linked to an employee account so the recruitment team can record progress.">
      <StepBlock number="01" eyebrow="Employee account" title={user ? 'Use an employee account.' : 'Sign in or register first.'} description={user ? 'An admin account cannot submit an employee application. Sign out and use an employee account to continue.' : 'Create or sign in to an employee account, then return to this concierge to submit your application.'}>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="button" className="button-primary" onClick={onOpenPortal}>Open employee portal <ArrowRight size={15} /></button>
      </StepBlock>
    </IntakeLayout>
  }

  return <IntakeLayout step={0} labels={['Position', 'Submit']} title="Apply for a position." subtitle="Choose a role and submit your application from this concierge popup.">
    <StepBlock number="01" eyebrow="Application details" title="Select a position." description="Role categories are prototype openings, not confirmation of current vacancies.">
      {positionsLoading ? <p role="status">Loading available role categories…</p> : positions.length ? <form className="career-application-form" onSubmit={onSubmit}>
        <label className="form-field"><span>Position *</span><select value={positionId} onChange={(event) => setPositionId(event.target.value)} required><option value="">Choose a position</option>{positions.map((position) => <option key={position.id} value={position.id}>{position.title}</option>)}</select></label>
        <label className="form-field"><span>Cover note (optional)</span><textarea rows="4" value={coverNote} onChange={(event) => setCoverNote(event.target.value)} /></label>
        <div className="privacy-note"><LockKeyhole size={14} />Use sample information only. Documents can be submitted later if requested.</div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="intake-actions"><button className="button-primary" type="submit" disabled={submitting}>{submitting ? 'Submitting…' : 'Submit application'} <ArrowRight size={15} /></button></div>
      </form> : <p>No prototype positions are currently marked open. Check with the company for current hiring needs.</p>}
    </StepBlock>
  </IntakeLayout>
}
