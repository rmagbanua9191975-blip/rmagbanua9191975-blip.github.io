import { BriefcaseBusiness, MessageSquareText, ShieldCheck } from 'lucide-react'
import { Eyebrow, PageBanner } from '../components/SiteShared.jsx'

export function ContactPage({ navigate }) {
  const paths = [
    { number: '01', title: 'Service enquiry', detail: 'Prepare a sample service request. It stays in this browser and is not sent to the company.', action: 'Open service request', onClick: () => navigate('client_intake'), Icon: MessageSquareText },
    { number: '02', title: 'Careers', detail: 'Review role categories and the hiring process demonstrated by this prototype.', action: 'Explore careers', onClick: () => navigate('employment'), Icon: BriefcaseBusiness },
    { number: '03', title: 'Employee & admin portal', detail: 'Sign in with a demo account to explore application review and service-request tracking.', action: 'Open the portal', onClick: () => navigate('portal'), Icon: ShieldCheck },
  ]

  return <div className="source-page">
    <PageBanner index="06 / CONTACT" eyebrow="Prototype contact page" title="Choose the right" emphasis="next step." copy="The supplied materials do not include approved contact details. This static prototype does not send emails or contact the company." action="Prepare a sample service request" onAction={() => navigate('client_intake')} />
    <section className="edge-section"><div className="source-section-heading"><div><Eyebrow>Prototype pathways</Eyebrow><h2>Start with a<br />sample interaction.</h2></div><p>All activity is saved locally in the current browser. Use sample information only.</p></div><div className="edge-grid">{paths.map(({ number, title, detail, action, onClick, Icon }) => <article className="edge-card contact-path-card" key={number}><span className="edge-label"><Icon size={15} aria-hidden="true" /> PATH {number}</span><h3>{title}</h3><p>{detail}</p><button className="text-action" onClick={onClick}>{action}</button></article>)}</div></section>
  </div>
}
