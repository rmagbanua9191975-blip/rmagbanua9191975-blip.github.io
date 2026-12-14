import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Concierge } from './pages/ConciergePage.jsx'
import { AboutPage } from './pages/AboutPage.jsx'
import { ServicesPage } from './pages/ServicesPage.jsx'
import { ClientsPage } from './pages/ClientsPage.jsx'
import { ImpactPage } from './pages/ImpactPage.jsx'
import { EmploymentPage } from './pages/EmploymentPage.jsx'
import { NewsPage } from './pages/NewsPage.jsx'
import { ContactPage } from './pages/ContactPage.jsx'

const pages = [
  { id: 'lobby', label: 'Home', component: Concierge },
  { id: 'about', label: 'About Us', component: AboutPage },
  { id: 'services', label: 'Services', component: ServicesPage },
  { id: 'clients', label: 'Client approach', component: ClientsPage },
  { id: 'statistics', label: 'Service targets', component: ImpactPage },
  { id: 'employment', label: 'Careers', component: EmploymentPage },
  { id: 'news', label: 'Emergency readiness', component: NewsPage },
  { id: 'contact', label: 'Contact Us', component: ContactPage },
]

const routeKeywords = {
  lobby: 'company overview business protection',
  about: 'company background history milestones training',
  services: 'security emergency management cctv monitoring risk',
  clients: 'industries sectors operating environment',
  statistics: 'service targets standards performance measures',
  employment: 'career recruitment hiring application position requirements documents',
  news: 'emergency incident readiness continuity',
  contact: 'office location map enquiry',
}

const synonyms = {
  apply: ['application', 'recruitment', 'career', 'position'],
  application: ['apply', 'recruitment', 'career', 'job', 'position'],
  career: ['recruitment', 'application', 'job', 'position'],
  hiring: ['recruitment', 'application', 'career', 'job'],
  job: ['career', 'application', 'position', 'recruitment'],
  role: ['position', 'career', 'job'],
  requirement: ['document', 'clearance', 'background', 'screening'],
  document: ['requirement', 'clearance', 'upload', 'preemployment'],
  clearance: ['document', 'background', 'screening'],
  resume: ['curriculum', 'application', 'career'],
  cctv: ['camera', 'monitoring', 'surveillance'],
  camera: ['cctv', 'monitoring', 'surveillance'],
  monitoring: ['cctv', 'camera', 'security'],
  emergency: ['incident', 'readiness', 'continuity'],
  incident: ['emergency', 'readiness', 'continuity'],
  risk: ['assessment', 'security', 'emergency'],
  audit: ['compliance', 'risk', 'assessment'],
  contact: ['office', 'location', 'map'],
  location: ['office', 'contact', 'map'],
  map: ['location', 'office', 'contact'],
  tracker: ['progress', 'application', 'hiring'],
  progress: ['tracker', 'application', 'hiring'],
}

const stopWords = new Set([
  'a', 'an', 'and', 'are', 'about', 'can', 'do', 'does', 'for', 'from', 'find',
  'how', 'i', 'in', 'is', 'it', 'me', 'of', 'on', 'or', 'please', 'show', 'tell',
  'that', 'the', 'this', 'to', 'what', 'when', 'where', 'which', 'who', 'with',
])

let searchIndex

function normalize(value) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

function simplify(token) {
  if (token.length > 4 && token.endsWith('ies')) return `${token.slice(0, -3)}y`
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) return token.slice(0, -1)
  return token
}

function tokenize(value) {
  return (normalize(value).match(/[a-z0-9]+/g) || []).map(simplify)
}

function tokenSet(value) {
  return new Set(tokenize(value))
}

function getSearchIndex() {
  if (searchIndex) return searchIndex

  searchIndex = pages.flatMap(({ id, label, component: Page }) => {
    const markup = renderToStaticMarkup(createElement(Page, { navigate: () => {} }))
    const parsed = new DOMParser().parseFromString(markup, 'text/html')
    return [...parsed.querySelectorAll('section')].map((section, index) => {
      const headings = [...section.querySelectorAll('h1, h2, h3, h4')]
        .map((heading) => heading.textContent.trim())
        .filter(Boolean)
      const title = headings[0] || label
      const text = section.textContent.replace(/\s+/g, ' ').trim()
      const keywords = routeKeywords[id] || ''
      return {
        id: `${id}-${index}`,
        route: id,
        label,
        title,
        text,
        titleTokens: tokenSet(title),
        headingTokens: tokenSet(headings.join(' ')),
        contentTokens: tokenSet(text),
        keywordTokens: tokenSet(`${label} ${id} ${keywords}`),
        normalizedContent: normalize(text),
        normalizedText: normalize(`${title} ${headings.join(' ')} ${text} ${keywords}`),
      }
    }).filter(({ text }) => text.length > 0)
  })

  return searchIndex
}

function scoreDocument(document, terms, phrase) {
  let score = 0
  let matchedTerms = 0

  for (const term of terms) {
    const related = synonyms[term] || []
    const directMatch = [
      document.titleTokens,
      document.headingTokens,
      document.contentTokens,
      document.keywordTokens,
    ].some((tokens) => tokens.has(term))
    const candidates = [term, ...related]
    const titleMatch = candidates.some((candidate) => document.titleTokens.has(candidate))
    const headingMatch = candidates.some((candidate) => document.headingTokens.has(candidate))
    const contentMatch = candidates.some((candidate) => document.contentTokens.has(candidate))
    const keywordMatch = candidates.some((candidate) => document.keywordTokens.has(candidate))

    if (directMatch || titleMatch || headingMatch || contentMatch || keywordMatch) matchedTerms += 1
    score += (document.titleTokens.has(term) ? 9 : titleMatch ? 4 : 0)
    score += (document.headingTokens.has(term) ? 5 : headingMatch ? 2 : 0)
    score += (document.contentTokens.has(term) ? 2 : contentMatch ? 1 : 0)
    score += (document.keywordTokens.has(term) ? 1 : keywordMatch ? 0.5 : 0)
  }

  if (matchedTerms === terms.length) score += 4
  if (document.normalizedText.includes(phrase)) score += 6
  if (document.normalizedContent.includes(phrase)) score += 3
  return score
}

export function searchSite(query) {
  const normalizedQuery = normalize(query.trim()).replace(/\s+/g, ' ')
  const terms = [...new Set(tokenize(query))].filter((term) => term.length > 1 && !stopWords.has(term))
  if (!terms.length) return []

  return getSearchIndex()
    .map((document) => ({ ...document, score: scoreDocument(document, terms, normalizedQuery) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, 5)
    .map(({ id, route, label, title, text, normalizedContent }) => {
      const candidates = terms.flatMap((term) => [term, ...(synonyms[term] || [])])
      const matchAt = candidates
        .map((term) => normalizedContent.indexOf(term))
        .filter((index) => index >= 0)
        .sort((a, b) => a - b)[0] ?? 0
      const start = Math.max(0, matchAt - 55)
      const end = Math.min(text.length, matchAt + 150)
      return { id, route, label, title, excerpt: `${start ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}` }
    })
}
