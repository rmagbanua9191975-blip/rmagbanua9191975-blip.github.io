import { Eyebrow, PageBanner } from '../components/SiteShared.jsx'
import { serviceApproach, serviceStandards } from '../data/siteData.js'

const timelineEvents = [
  {
    year: '1957',
    title: 'Security services established',
    summary: 'The supplied company materials identify 1957 as the start of the original security business.',
  },
  {
    year: '1995',
    title: 'Specialist operations added',
    summary: 'The company history records an expansion into specialized security operations.',
  },
  {
    year: '2004',
    title: 'Security training school established',
    summary: 'The training school is listed as TESDA-accredited in the supplied materials.',
  },
  {
    year: '2014',
    title: 'Integrated security solutions launched',
    summary: 'The group added integrated security solutions to its service offerings.',
  },
  {
    year: '2016',
    title: 'Workforce solutions established',
    summary: 'Workforce solutions became a distinct part of the group’s service range.',
  },
  {
    year: '2018',
    title: 'Fleet and transportation support added',
    summary: 'The group expanded its support services to include fleet and transportation.',
  },
]

export function AboutPage({ navigate }) {
  return <div className="source-page">
    <PageBanner index="01 / ABOUT" eyebrow="Cross Industry Business Protection Services" title="Protect life and property." emphasis="Support business resilience." copy="Soliman Security Services, Inc. describes its work as comprehensive risk, security and emergency management, tailored to client operations and identified risks." action="Explore services" onAction={() => navigate('services')} />
    <AboutContent navigate={navigate} />
  </div>
}

export function AboutContent({ highlightTimeline = false }) {
  return <>
    <section className={`history-section ${highlightTimeline ? 'home-timeline-highlight' : ''}`} id={highlightTimeline ? 'home-about' : undefined}>
      <div className="source-section-intro">
        <Eyebrow>{highlightTimeline ? 'Company background' : 'Company overview'}</Eyebrow>
        <h2>{highlightTimeline ? <>A service partner<br />for business resilience.</> : <>Security and emergency<br />management services.</>}</h2>
        <p>The supplied FAQ reports 1957 as the establishment year. This page summarizes the service approach in the supplied materials.</p>
      </div>
      <div className="history-copy">
        <AboutTimeline home={highlightTimeline} />
      </div>
    </section>
    <section className="company-principles"><Eyebrow>What guides the work</Eyebrow><h2>People, Process<br />and Technology.</h2><p>The service overview describes these three elements as the foundation of a tailored Security and Emergency Management Program.</p><div className="principle-rules">{serviceApproach.map((item) => <article key={item.title}><strong>{item.principle}</strong><p>{item.detail}</p></article>)}</div></section>
    <section className="discovery-section"><div className="source-section-heading"><div><Eyebrow>Service approach</Eyebrow><h2>Designed around<br />each operating environment.</h2></div><p>Service categories provide a structure. The program is tailored to the client’s operations, identified risks and compliance needs.</p></div><div className="discovery-grid">{serviceApproach.map((item) => <article className="discovery-card" key={item.title}><span className="discovery-kicker">SERVICE MODEL</span><h3>{item.title}</h3><p>{item.detail}</p></article>)}</div></section>
    <section className="certification-showcase"><div className="source-section-heading"><div><Eyebrow>Operating standards</Eyebrow><h2>Clear expectations<br />before work begins.</h2></div><p>The supplied overview says service scope, responsibilities and performance measures should be clear, achievable and mutually agreed before contract signing.</p></div><div className="certification-grid">{serviceStandards.map((item) => <div className="certification-item" key={item}><span>{item}</span></div>)}</div></section>
  </>
}

export function AboutTimeline({ home = false }) {
  return <div className={`about-timeline ${home ? 'home-about-timeline' : ''}`}>
    <ol className="company-timeline" aria-label="Company history milestones">
      {timelineEvents.map((event, index) => <li className="company-timeline-item" key={event.year}>
        <span className="timeline-year">{event.year}</span>
        <article className="timeline-card">
          <span className="timeline-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <h3>{event.title}</h3>
          <p>{event.summary}</p>
        </article>
      </li>)}
    </ol>
    <p className="history-note">Milestones summarize supported company and service history from the supplied materials.</p>
  </div>
}
