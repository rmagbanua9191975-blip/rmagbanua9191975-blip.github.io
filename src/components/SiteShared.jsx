import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Copy } from 'lucide-react'

export function Eyebrow({ children, index }) {
  return <div className="eyebrow">{index && <span className="eyebrow-index">{index}</span>}<span>{children}</span></div>
}

export function ConciergeLink({ number, title, detail, onClick }) {
  return <button className="concierge-option" onClick={onClick}><span className="option-number">{number}</span><span className="option-copy"><strong>{title}</strong><small>{detail}</small></span><ArrowRight size={19} strokeWidth={1.35} /></button>
}

export function PageBanner({ index, eyebrow, title, emphasis, copy, action, onAction }) {
  return <section className="editorial-banner source-banner" style={{ position: 'relative' }}><div className="banner-content"><Eyebrow index={index}>{eyebrow}</Eyebrow><h1>{title}{emphasis && <><br /><em>{emphasis}</em></>}</h1><div className="banner-bottom"><p>{copy}</p>{action && <button className="button-primary" onClick={onAction}>{action}<ArrowRight size={15} /></button>}</div></div><div className="banner-crest" aria-hidden="true"><img src="./soliman-title-logo.png" alt="" loading="eager" /></div></section>
}

export function ProcessList({ title, items }) { return <div className="process-list"><h3>{title}</h3><ol>{items.map((item) => <li key={item}>{item}</li>)}</ol></div> }

export function PhotoTile({ src, alternate, label }) { return <figure className="employment-photo"><ImageSwap src={src} alternate={alternate} alt={`Representative editorial image: ${label}`} /><figcaption>{label}</figcaption></figure> }

export function ImageSwap({ src, alternate, alt, className = '', loading = 'lazy' }) {
  return <div className={`image-swap ${className}`}><img className="image-swap-primary" src={src} alt={alt} loading={loading} /><img className="image-swap-alternate" src={alternate} alt="" aria-hidden="true" loading="lazy" /></div>
}

export function CopyButton({ label, value }) {
  const [status, setStatus] = useState('')
  async function copyValue() {
    try {
      await navigator.clipboard.writeText(value)
      setStatus('Copied')
    } catch {
      setStatus('Copy unavailable')
    }
    window.setTimeout(() => setStatus(''), 1400)
  }
  return <button type="button" className="copy-button" onClick={copyValue} aria-label={`Copy ${label}`}><Copy size={13} />{status || `Copy ${label}`}</button>
}

export function ProgressHeader({ step, labels, title, subtitle }) {
  return <div className="intake-heading"><Eyebrow index="LOCAL PROTOTYPE">Guided intake</Eyebrow><h1 id="focused-dialog-title">{title}</h1><p>{subtitle}</p><div className="progress-track" aria-label={`Step ${step + 1} of ${labels.length}`}>{labels.map((label, index) => <div className={`progress-item ${index < step ? 'is-complete' : ''} ${index === step ? 'is-current' : ''}`} key={label}><span className="progress-dot">{index < step ? <Check size={12} /> : `0${index + 1}`}</span><span className="progress-label">{label}</span></div>)}</div></div>
}

export function IntakeLayout({ step, labels, title, subtitle, children }) { return <div className="intake-page"><div className="intake-layout"><ProgressHeader step={step} labels={labels} title={title} subtitle={subtitle} /><section className="intake-panel" aria-live="polite">{children}</section></div></div> }

export function StepBlock({ number, eyebrow, title, description, children }) { return <div className="step-content"><Eyebrow index={number}>{eyebrow}</Eyebrow><h2>{title}</h2><p className="step-description">{description}</p>{children}</div> }

export function ChoiceList({ options, value, onChange, label }) { return <div className="choice-list" role="radiogroup" aria-label={label}>{options.map((option) => <button className={`choice-row ${value === option ? 'is-selected' : ''}`} role="radio" aria-checked={value === option} key={option} onClick={() => onChange(option)}><span>{option}</span><span className="choice-indicator">{value === option && <Check size={14} />}</span></button>)}</div> }

export function Receipt({ rows }) { return <div className="receipt-card">{rows.map(([label, value]) => <div className="receipt-row" key={label}><span>{label}</span><strong>{value || 'Not provided'}</strong></div>)}</div> }

export function IntakeActions({ step, setStep, next, total }) { return <div className="intake-actions">{step > 0 && <button className="button-quiet" onClick={() => setStep((current) => Math.max(0, current - 1))}><ArrowLeft size={15} />Previous</button>}<button className="button-primary" onClick={next}>Continue <ArrowRight size={15} /></button></div> }

export function Confirmation({ title, copy, reference, action, onAction }) { return <section className="confirmation-page"><div className="confirmation-mark"><Check size={23} /></div><Eyebrow>{reference}</Eyebrow><h1>{title}</h1><p>{copy}</p><div className="confirmation-rule" /><span className="confirmation-small">LOCAL PROTOTYPE · NOT SENT TO THE COMPANY</span>{action && <button className="text-action" onClick={onAction}>{action}<ArrowRight size={15} /></button>}</section> }
