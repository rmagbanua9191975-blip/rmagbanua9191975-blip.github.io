import { ArrowDownRight, LockKeyhole } from 'lucide-react'
import { ConciergeLink, Eyebrow, ImageSwap } from '../components/SiteShared.jsx'
import { editorialImages } from '../data/siteData.js'
import { AboutContent } from './AboutPage.jsx'

export function Concierge({ navigate }) {
  return <>
    <section className="lobby-hero source-hero" style={{ position: 'relative' }}>
      <div className="hero-copy"><Eyebrow index="PHILIPPINES · SERVICE APPROACH">Established in 1957</Eyebrow>
        <h1>Steadfast service.<br /><em>Trusted protection.</em></h1>
        <p>Soliman Security Services, Inc. describes its work as comprehensive risk, security and emergency management, tailored to client operations and identified risks.</p>
        <button className="text-action" onClick={() => navigate('about')}>Discover Soliman <ArrowDownRight size={17} /></button>
        <div className="hero-caption"><span className="caption-rule" />PEOPLE · PROCESS · TECHNOLOGY</div>
      </div>
      <div className="hero-photo-wrap"><ImageSwap className="hero-photo-swap" src={editorialImages.architecture} alternate={editorialImages.architectureAlternate} alt="Modern glass office tower in daylight, shown as representative architecture" loading="eager" />
        <div className="photo-index"><span>EST. 1957</span><span>REPRESENTATIVE ARCHITECTURE</span></div>
      </div>
    </section>
    <AboutContent highlightTimeline />
    <section className="concierge-section" aria-labelledby="concierge-title">
      <div className="concierge-heading"><div><Eyebrow>Soliman digital concierge</Eyebrow><h2 id="concierge-title">Where shall we begin?</h2></div><p>Choose a path. This prototype saves service requests and career activity in the current browser; it does not contact the company.</p></div>
      <div className="concierge-options">
        <ConciergeLink number="01" title="Careers & recruitment" detail="Open the application in this concierge. Sign in to track progress." onClick={() => navigate('career_intake')} />
        <ConciergeLink number="02" title="Arrange security services" detail="Share a site requirement or request a consultation" onClick={() => navigate('client_intake')} />
        <ConciergeLink number="03" title="Discover the company" detail="Service approach, operating standards, and emergency readiness" onClick={() => navigate('about')} />
      </div>
      <div className="concierge-note"><LockKeyhole size={14} strokeWidth={1.6} />SERVICE ENQUIRIES ARE SAVED IN THIS BROWSER DEMO ONLY</div>
    </section>
    <section className="lobby-quickfacts"><div><span className="quickfact-value">1957</span><span className="quickfact-label">Establishment year reported in the supplied FAQ</span></div><div><span className="quickfact-value">P · P · T</span><span className="quickfact-label">People, Process and Technology approach</span></div><div><span className="quickfact-value">Across industries</span><span className="quickfact-label">Comprehensive business protection services</span></div></section>
  </>
}
