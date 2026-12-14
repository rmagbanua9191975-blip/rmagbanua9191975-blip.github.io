import { useState } from 'react'
import { ArrowRight, ArrowUpRight, Bot, LockKeyhole, MessageCircle, Send, X } from 'lucide-react'
import { Eyebrow } from './SiteShared.jsx'

export function ConciergeDialog({ navigate, close }) {
  return <div className="concierge-dialog-content">
    <div className="concierge-dialog-kicker"><div><Eyebrow index="LOCAL PROTOTYPE">Digital concierge</Eyebrow></div><img src="./soliman-title-logo.png" alt="Soliman Security Services" /></div>
    <h1 id="focused-dialog-title">How can we<br /><em>assist you?</em></h1>
    <p className="concierge-dialog-intro">Choose a focused path to start an enquiry, or enter the full website at your own pace.</p>
    <div className="concierge-dialog-actions">
      <button type="button" className="concierge-dialog-choice" onClick={() => navigate('client_intake')}><span className="dialog-choice-index">01</span><span><strong>Request security services</strong><small>Site needs, protection and consultancy</small></span><ArrowRight size={17} /></button>
      <button type="button" className="concierge-dialog-choice" onClick={() => navigate('career_intake')}><span className="dialog-choice-index">02</span><span><strong>Apply for a position</strong><small>Start here. Sign in as an employee to submit and track your application.</small></span><ArrowRight size={17} /></button>
    </div>
    <button type="button" className="concierge-free-reign" onClick={close}>Explore the website <ArrowUpRight size={15} /><span>Browse all sections without the guided flow</span></button>
    <div className="concierge-dialog-foot"><LockKeyhole size={13} /> YOUR DETAILS STAY IN THIS BROWSER DEMO</div>
  </div>
}

export function AssistantWidget({ open, setOpen, input, setInput, reply, results, onSubmit, onResult, onSearchSuggestion, navigate }) {
  const [hasOpenedAssistant, setHasOpenedAssistant] = useState(false)

  return <div className={`assistant-widget ${open ? 'is-open' : ''}`}>
    {open && <section className="assistant-panel" aria-label="Soliman digital assistant">
      <div className="assistant-panel-head"><span className="assistant-avatar"><Bot size={18} /></span><div><strong>Ask Soliman</strong><small>Search this website</small></div><button type="button" onClick={() => setOpen(false)} aria-label="Close assistant"><X size={17} /></button></div>
      <div className="assistant-conversation" aria-live="polite"><p className="assistant-message">{reply}</p>{results.length > 0 ? <ul className="assistant-results" aria-label="Search results">{results.map((result) => <li key={result.id}><button type="button" className="assistant-result" onClick={() => onResult(result)}><span>{result.label}</span><strong>{result.title}</strong><small>{result.excerpt}</small></button></li>)}</ul> : <div className="assistant-suggestions" aria-label="Suggested searches"><button type="button" onClick={() => onSearchSuggestion('Hiring requirements')}>Hiring requirements</button><button type="button" onClick={() => onSearchSuggestion('CCTV monitoring')}>CCTV monitoring</button><button type="button" onClick={() => onSearchSuggestion('Emergency readiness')}>Emergency readiness</button><button type="button" onClick={() => navigate('lobby')}>Open concierge</button></div>}</div>
      <form className="assistant-compose" onSubmit={onSubmit}><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Search services, requirements, or careers" aria-label="Search Soliman website content" /><button type="submit" aria-label="Search the website"><Send size={16} /></button></form>
    </section>}
    {!hasOpenedAssistant && !open && <div className="assistant-help-hint">Need assistance? <strong>Ask Soliman</strong></div>}
    <button type="button" className="assistant-launcher" onClick={() => { setHasOpenedAssistant(true); setOpen((value) => !value) }} aria-label={open ? 'Close Soliman assistant' : 'Open Soliman assistant'} aria-expanded={open}>{open ? <X size={22} /> : <MessageCircle size={22} />}<span>{open ? 'Close' : 'Ask Soliman'}</span></button>
  </div>
}
