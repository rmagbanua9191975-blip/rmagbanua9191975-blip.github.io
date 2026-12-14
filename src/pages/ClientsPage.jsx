import { ArrowRight } from 'lucide-react'
import { Eyebrow, PageBanner } from '../components/SiteShared.jsx'
import { serviceApproach } from '../data/siteData.js'

const engagementSteps = [
  {
    number: '01',
    title: 'Understand the operating environment',
    detail: 'Review site activity, operating conditions, identified risks and applicable compliance needs.',
  },
  {
    number: '02',
    title: 'Agree the service design',
    detail: 'Define responsibilities, procedures, post orders, escalation paths and any required technology.',
  },
  {
    number: '03',
    title: 'Set clear expectations',
    detail: 'Document service levels, key performance indicators and reporting requirements before work begins.',
  },
  {
    number: '04',
    title: 'Review and improve',
    detail: 'Use agreed reports, exercises and operational reviews to address gaps and changing conditions.',
  },
]

export function ClientsPage({ navigate }) {
  return <div className="source-page">
    <PageBanner index="03 / CLIENT APPROACH" eyebrow="Cross-industry business protection" title="Designed for" emphasis="the operating environment." copy="The supplied overview describes a consultative approach: understand the risks, agree the scope and set measurable service expectations." action="Start a service request" onAction={() => navigate('client_intake')} />
    <section className="edge-section"><div className="source-section-heading"><div><Eyebrow>Engagement method</Eyebrow><h2>Clear steps.<br />Agreed expectations.</h2></div><p>Each engagement should reflect the client’s operations and documented requirements.</p></div><div className="edge-grid">{engagementSteps.map((step) => <article className="edge-card" key={step.number}><span className="edge-label">STEP {step.number}</span><h3>{step.title}</h3><p>{step.detail}</p></article>)}</div></section>
    <section className="service-facts" aria-label="People, Process and Technology approach">{serviceApproach.map((item) => <div key={item.title}><span>{item.title}</span><small>{item.detail}</small></div>)}</section>
    <section className="service-endnote"><div><Eyebrow>Client information</Eyebrow><p>This page describes a general service approach. It does not publish client names, client headcounts or client-specific performance figures.</p></div><button className="text-action" onClick={() => navigate('client_intake')}>Record a prototype request <ArrowRight size={15} /></button></section>
  </div>
}
