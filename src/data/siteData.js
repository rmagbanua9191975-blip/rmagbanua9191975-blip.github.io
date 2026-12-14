import { allPositions } from '../../js/data/roles.js'

export const navigation = [
  ['lobby', 'Home'], ['employment', 'Careers'], ['portal', 'Employee & admin portal'], ['about', 'About Us'], ['services', 'Services'],
  ['clients', 'Client approach'], ['statistics', 'Service targets'], ['news', 'Emergency readiness'], ['contact', 'Contact Us'],
]
export const serviceDomains = [
  'Security Force Member services', 'Monitoring and alarms', 'Risk and compliance',
  'Emergency readiness and business continuity', 'Program and account support',
]
export const servicePostures = ['New site or contract', 'Review an existing operation', 'Time-sensitive security concern']
export const positions = allPositions
export const credentials = ['Security license, where required for the role', 'Relevant industry experience', 'Education or training relevant to the role']
export const applicationDocuments = [
  'Security license (for security personnel)',
  'Résumé',
  'Certificate of employment, if available',
  'Birth certificate, if available',
]
export const preEmploymentRequirements = [
  'SSS, Pag-IBIG, PhilHealth, and TIN information',
  'Valid government IDs',
  'NBI clearance',
  'Police clearance',
  'Barangay certificates',
  'Training certificates',
  'Certificate of employment from previous employer, if applicable',
  'School records (Form 137 or Transcript of Records)',
  'Diploma or NCII certificate, if applicable',
  'BIR Form 2316',
  'SSS and Pag-IBIG statements of account, as applicable',
]
export const recruitmentReadiness = [
  'Confirm role availability and qualifications with HR. The listed categories are not confirmed vacancies.',
  'The portal provides a prototype application, review and interview flow.',
  'If an application advances, the employee can upload sample requirements and sign a consent record.',
  'An admin records pre-employment check statuses manually. The prototype does not run real background checks.',
]
export const editorialImages = {
  architecture: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=2400&q=90',
  architectureAlternate: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2200&q=88',
  training: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=2200&q=88',
  trainingAlternate: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=2200&q=88',
  briefing: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=2200&q=88',
  briefingAlternate: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=2200&q=88',
  office: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=2200&q=88',
  officeAlternate: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=2200&q=88',
  assessment: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=2200&q=88',
  assessmentAlternate: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=2200&q=88',
  interior: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=2200&q=88',
  interiorAlternate: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=2200&q=88',
  seminar: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=2200&q=88',
  seminarAlternate: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=2200&q=88',
}

export const serviceApproach = [
  { title: 'People', principle: 'Trained practitioners', detail: 'Trained, licensed and motivated security practitioners, matched to the agreed site requirements.' },
  { title: 'Process', principle: 'Clear procedures', detail: 'Actionable standard operating procedures, post orders and escalation matrices.' },
  { title: 'Technology', principle: 'Appropriate technology', detail: 'CCTV, video analytics, patrol-tour systems and digital dashboards, as agreed for the program.' },
]

export const serviceSections = [
  {
    number: '01', title: 'Security Force Member services', image: editorialImages.training, alternate: editorialImages.trainingAlternate,
    paragraphs: [
      'The service overview lists Security Force Member deployment, supervision, emergency response and executive protection.',
      'Programs are tailored to the site, client operations, identified risks and compliance needs.',
    ],
  },
  {
    number: '02', title: 'Monitoring & alarms', image: editorialImages.briefing, alternate: editorialImages.briefingAlternate,
    paragraphs: [
      'The supplied overview lists CCTV monitoring, Security Operations Centre support and radio communications.',
      'Coverage and equipment depend on the service scope agreed with the client.',
    ],
  },
  {
    number: '03', title: 'Risk & compliance', image: editorialImages.office, alternate: editorialImages.officeAlternate,
    paragraphs: [
      'The overview describes security assessments, crime-trend analysis and sustainability support.',
      'Recommendations are developed around the client’s operations, risks and compliance requirements.',
    ],
  },
  {
    number: '04', title: 'Emergency readiness & business continuity', image: editorialImages.seminar, alternate: editorialImages.seminarAlternate,
    paragraphs: [
      'The overview describes contingency planning and site-specific support for major disruptions, including typhoons, earthquakes, floods and transport strikes.',
      'Support may include emergency exercises, evacuation coordination, police and fire liaison, and assistance to client emergency teams where applicable.',
    ],
  },
  {
    number: '05', title: 'Program & account support', image: editorialImages.assessment, alternate: editorialImages.assessmentAlternate,
    paragraphs: [
      'Support services in the overview include digital dashboards, dedicated account management and relief staffing.',
      'Service scope, service-level agreements and key performance indicators should be clear, achievable and mutually agreed before contract signing.',
    ],
  },
]

export const emergencySupport = [
  { title: 'Plan for disruption', detail: 'Contingency planning and site-specific support for typhoons, earthquakes, floods and transport strikes.' },
  { title: 'Exercise and coordinate', detail: 'Support for fire, earthquake, workplace-threat and evacuation exercises, with police and fire liaison where applicable.' },
  { title: 'Share relevant advisories', detail: 'Scam and fraud advisories, weather alerts and emerging-threat information tailored to the client’s stated needs.' },
]

export const serviceTargets = [
  { area: 'Security Force Member attendance', target: '99.8%', frequency: 'Daily report' },
  { area: 'Initial incident report', target: '100% within 30 minutes', frequency: 'Real-time' },
  { area: 'Full investigation report', target: 'Within 24 hours', frequency: 'Per incident' },
  { area: 'Client satisfaction rating', target: 'At least 95%', frequency: 'Quarterly survey' },
  { area: 'Training compliance', target: '100%', frequency: 'Annual verification' },
]

export const serviceStandards = [
  'Clear service scope and responsibilities',
  'Actionable standard operating procedures and post orders',
  'Escalation matrices for agreed operating scenarios',
  'Mutually agreed service-level agreements and key performance indicators',
]
