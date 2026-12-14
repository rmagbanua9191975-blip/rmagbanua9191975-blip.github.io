import { AlertTriangle, CalendarCheck, Radio } from 'lucide-react'
import { Eyebrow, PageBanner } from '../components/SiteShared.jsx'
import { emergencySupport } from '../data/siteData.js'

const readinessPrinciples = [
  { title: 'Plan for likely disruptions', detail: 'Review site-specific risks and define practical response and continuity steps.', Icon: CalendarCheck },
  { title: 'Exercise the plan', detail: 'Use appropriate fire, earthquake, workplace-threat and evacuation exercises to prepare teams.', Icon: AlertTriangle },
  { title: 'Coordinate communications', detail: 'Agree escalation paths and liaison arrangements with relevant response organizations.', Icon: Radio },
]

export function NewsPage() {
  return <div className="source-page">
    <PageBanner index="05 / EMERGENCY READINESS" eyebrow="Preparedness and continuity" title="Prepare before" emphasis="disruption happens." copy="The supplied service overview describes contingency planning, exercises and coordination to support site-specific emergency readiness." />
    <section className="edge-section"><div className="source-section-heading"><div><Eyebrow>Readiness support</Eyebrow><h2>Plan, exercise<br />and coordinate.</h2></div><p>Services depend on the site, agreed scope and the client’s emergency-management arrangements.</p></div><div className="edge-grid">{emergencySupport.map((item, index) => <article className="edge-card" key={item.title}><span className="edge-label">READINESS 0{index + 1}</span><h3>{item.title}</h3><p>{item.detail}</p></article>)}</div></section>
    <section className="news-principles news-readiness-note"><Eyebrow>Practical approach</Eyebrow><h2>Readiness is<br />site-specific.</h2><ul>{readinessPrinciples.map((item) => <li key={item.title}><item.Icon size={15} aria-hidden="true" /><span><strong>{item.title}.</strong> {item.detail}</span></li>)}</ul><p>This page is not a live alert feed or a substitute for emergency instructions from local authorities.</p></section>
  </div>
}
