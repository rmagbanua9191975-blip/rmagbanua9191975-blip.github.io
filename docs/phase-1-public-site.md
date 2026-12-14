# Phase 1: Public Site

**Goal:** Build every public page that needs no forms: concierge, home, services, about, milestones, FAQ, contact.

**Prerequisite:** Phase 0 complete.
**Read first:** `ref-content.md`. Use its wording exactly.

## Create (in `js/pages/`)

`concierge.js` · `home.js` · `services.js` · `about.js` · `milestones.js` · `faq.js` · `contact.js` · register routes in `js/app.js`.

## Routes

`/` home · `/welcome` concierge · `/services` · `/about` · `/milestones` · `/faq` · `/contact`

## Concierge (`/welcome`)

- Full-screen panel shown on the first visit, using `sessionStorage` key `sssi.v1.choice`. Also reachable from the logo and a footer link "Change my choice."
- Copy from `ref-content.md`. Three large choices, each with one line of explanation:
  1. I need security services → `/services`
  2. I want to work with Soliman → `/careers` (or `/me` if logged in)
  3. I will explore the website → `/`
- A visible **Skip to site** control. Escape closes the panel. Focus moves into the panel on open and returns to the page on close. Screen reader announces it as a dialog.
- Logo watermark in the panel background.

## Home

Order: hero · What we provide (four service groups from the approved copy) · People, Process, Technology · Service targets table with caption · Statistics block with footnote · Milestones preview (latest four from `DataService`, link to full page) · Careers call to action · footer.

## Services page

- Reads active services from `DataService`, grouped by `group`, ordered by `order`.
- Each service card: name, description, **Request this service** button linking to `/services/apply/:id` (route built in Phase 2; show the button now).
- Intro line from the microcopy table.

## About

Approach copy, core duties, emergency preparedness, industries served, group structure described by entity names and roles (no staff names, no headcounts). Do not state leadership titles until confirmed; show the company name only.

## Milestones

- Vertical timeline on mobile, alternating rows on desktop. Data from `DataService.all('milestones')` filtered by `visible`, sorted by `order`.
- Each entry: year (black), title, statement, status chip (Achieved, In progress, Planned).
- Connector line and nodes drawn in `--accent` strokes, 1.5 to 3 px.
- Footnote: "Figures as reported by the company. Reporting period for service hours to be confirmed."
- Never style *In progress* or *Planned* as achieved.

## FAQ

Accordion (keyboard accessible, one button per question). Data from `DataService.all('faq')` where `active`. Phase 6 populates entries; show an empty state until then.

## Contact

Role-based placeholders (`info@`, `recruitment@`), phone placeholder, a note directing service requests to `/services` and job seekers to `/careers`. No contact form (no backend).

## Visual requirements

- Watermark in empty areas only: hero right side, section margins, empty states, footer. 4 to 8% opacity.
- Accent strokes: thin underline beneath section headings, timeline connector, corner brackets framing the hero, divider flourishes. No more than two accent elements per viewport.
- Section bands alternate `--gray-1`, `--gray-2`, `--gray-3`.
- Nothing may overlap dense text.

## Acceptance checklist

- [ ] First visit shows the concierge; each choice routes correctly; Skip and Escape work.
- [ ] The choice persists for the session and "Change my choice" reopens the panel.
- [ ] All copy matches `ref-content.md`; "security guard" appears nowhere.
- [ ] Targets are labeled as targets; ISO items are not shown as certified.
- [ ] Milestones render from data with correct status chips.
- [ ] No client names, headcounts or staff names appear.
- [ ] Pages are readable at 360 px width; keyboard navigation reaches every control.

## Handoff

Public routes and layout complete. Services page links to `/services/apply/:id`. FAQ page reads from `DataService`.

## Prompt to paste

> Read `.github/copilot-instructions.md`, `docs/phase-1-public-site.md` and `docs/ref-content.md`. Implement Phase 1 only. Use the existing Phase 0 modules and do not modify them unless a bug blocks you, and tell me if so. Use the approved copy exactly. List the files you changed and confirm each acceptance item.
