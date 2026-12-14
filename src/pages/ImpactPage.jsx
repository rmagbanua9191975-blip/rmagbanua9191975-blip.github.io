import { ClipboardCheck, Clock3, ShieldCheck, UsersRound } from 'lucide-react'
import { Eyebrow, PageBanner } from '../components/SiteShared.jsx'
import { serviceTargets } from '../data/siteData.js'

const targetIcons = [UsersRound, Clock3, ClipboardCheck, ShieldCheck, ClipboardCheck]

export function ImpactPage() {
  return <div className="source-page">
    <PageBanner index="07 / SERVICE TARGETS" eyebrow="Service targets · Not results" title="Clear measures." emphasis="Agreed expectations." copy="The supplied service overview lists the following targets. They are not reported results and must be reviewed and agreed for each engagement." />
    <section className="impact-metrics"><div className="impact-intro"><Eyebrow>Targets in the overview</Eyebrow><h2>Measures to discuss<br />before work begins.</h2><p>Service-level agreements and key performance indicators should be clear, achievable and mutually agreed before contract signing. Actual scope may vary by engagement.</p></div><div className="impact-grid">{serviceTargets.map((target, index) => { const Icon = targetIcons[index]; return <article className="impact-metric" key={target.area}><div className="impact-metric-top"><span className="impact-index">0{index + 1}</span><span className="impact-icon"><Icon size={20} strokeWidth={1.7} aria-hidden="true" /></span></div><strong>{target.target}</strong><h3>{target.area}</h3><small>{target.frequency}</small></article> })}</div></section>
    <section className="impact-timeline"><Eyebrow>How to read these targets</Eyebrow><div className="impact-timeline-list"><article><strong>Targets</strong><span>These figures describe proposed service expectations, not achieved outcomes.</span></article><article><strong>Agreement</strong><span>Confirm definitions, reporting intervals and responsibilities in the service agreement.</span></article><article><strong>Context</strong><span>Review requirements against the specific site, operating conditions and agreed service scope.</span></article></div></section>
  </div>
}
