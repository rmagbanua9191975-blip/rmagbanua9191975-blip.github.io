import { ArrowRight, ChevronRight } from 'lucide-react'
import { Eyebrow, ImageSwap, PageBanner } from '../components/SiteShared.jsx'
import { emergencySupport, serviceApproach, serviceSections } from '../data/siteData.js'

const serviceFaqs = [
  {
    question: 'Are service programs standard or tailored?',
    answer: 'Service categories provide a structure. The supplied overview says each program is tailored to client operations, identified risks and compliance needs.',
  },
  {
    question: 'What does People, Process and Technology mean?',
    answer: 'People refers to trained practitioners. Process includes procedures, post orders and escalation matrices. Technology may include CCTV, video analytics, patrol-tour systems and dashboards.',
  },
  {
    question: 'What support is available for emergencies?',
    answer: 'The overview describes contingency planning, emergency exercises, evacuation coordination, police and fire liaison, and support for client emergency teams where applicable.',
  },
  {
    question: 'How are service expectations set?',
    answer: 'The service overview says responsibilities, service-level agreements and key performance indicators should be clear, achievable and mutually agreed before contract signing.',
  },
]

export function ServicesPage({ navigate }) {
  return <div className="source-page">
    <PageBanner index="02 / SERVICES" eyebrow="Cross Industry Business Protection Services" title="Comprehensive risk," emphasis="security and emergency management." copy="The supplied service overview describes programs tailored to client operations, identified risks and compliance needs." action="Request a service consultation" onAction={() => navigate('client_intake')} />
    <section className="service-facts" aria-label="People, Process and Technology approach">{serviceApproach.map((item) => <div key={item.title}><span>{item.title}</span><small>{item.detail}</small></div>)}</section>
    <section className="service-bento-wrap">
      <div className="service-bento-heading"><div><Eyebrow>Service portfolio</Eyebrow><h2>Five connected capabilities.</h2></div><p>Service scope and operating conditions are agreed with each client before work begins.</p></div>
      <div className="service-bento-grid">{serviceSections.map((service) => <article className="service-bento-item" key={service.number}>
        <div className="service-bento-image"><ImageSwap src={service.image} alternate={service.alternate} alt={`Representative editorial photograph for ${service.title}`} /><span>{service.number}</span></div>
        <div className="service-bento-copy"><Eyebrow>Service / {service.number}</Eyebrow><h3>{service.title}</h3><p>{service.paragraphs[0]}</p><details><summary>Operational detail <ChevronRight size={14} /></summary><p>{service.paragraphs[1]}</p></details></div>
      </article>)}</div>
    </section>
    <section className="edge-section"><div className="source-section-heading"><div><Eyebrow>Emergency preparedness</Eyebrow><h2>Plan for disruption<br />and recovery.</h2></div><p>The supplied overview describes site-specific planning and assistance for major disruptions.</p></div><div className="edge-grid">{emergencySupport.map((item) => <article className="edge-card" key={item.title}><span className="edge-label">READINESS</span><h3>{item.title}</h3><p>{item.detail}</p></article>)}</div></section>
    <section className="service-faq-section"><div className="source-section-heading"><div><Eyebrow>Questions & answers</Eyebrow><h2>About the service approach.</h2></div><p>These answers summarize the supplied service overview. Contract scope and conditions depend on written agreement.</p></div><div className="service-faq-list">{serviceFaqs.map((item) => <details key={item.question}><summary>{item.question}<ChevronRight size={15} /></summary><p>{item.answer}</p></details>)}</div></section>
    <section className="service-endnote"><p>Performance figures are service targets, not results. Review the stated targets and agree measures for each engagement before contract signing.</p><button className="text-action" onClick={() => navigate('statistics')}>Review service targets <ArrowRight size={15} /></button></section>
  </div>
}
