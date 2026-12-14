# Phase 5: Admin Dashboard and Content Management

**Goal:** Give admin control of services, positions, milestones, FAQ and settings, plus a dashboard and audit log.

**Prerequisite:** Phases 0 to 4b complete.
**Read first:** `ref-data-model.md`.

## Create (in `js/admin/`)

`dashboard.js` · `services-admin.js` · `positions-admin.js` · `milestones-admin.js` · `faq-admin.js` · `mailbox-admin.js` · `audit-view.js` · `settings.js` · `question-builder.js` · register routes.

## Routes and access

| Route | Roles |
|---|---|
| `/admin` (dashboard) | admin, hr, ops (each sees relevant widgets) |
| `/admin/services` | admin, ops |
| `/admin/positions` | admin, hr |
| `/admin/milestones` | admin |
| `/admin/faq` | admin |
| `/admin/mailbox` | admin, hr |
| `/admin/audit` | admin |
| `/admin/settings` | admin |

## Dashboard

- Counters: new service requests, requests awaiting action, open positions, new applications, interviews this week, documents awaiting verification, checks in progress.
- Recruitment funnel: candidates per stage with average days in stage, shown as a bar list (text values beside each bar, no color dependence).
- Needs attention: applications and requests aging more than 5 days in one stage, each linking to its detail.
- Recent activity: last 10 audit entries.
- All numbers are computed from `DataService`; no hard-coded values.

## Services management

- Table: name, group, active, order, request count. Actions: add, edit, activate or deactivate, reorder (up and down buttons plus drag), delete only when no requests reference it (otherwise deactivate).
- Form: name, group (existing groups or a new one), description, active, display order, intake questions through the **question builder**, optional required attachments, optional applicant note.
- Changes appear immediately on the public Services page and in the application form.

## Question builder (`question-builder.js`)

Reusable editor for dynamic forms, used by services (intake questions) and positions (screening questions). Add, remove and reorder questions. Each has: label, type (`text`, `textarea`, `number`, `select`, `multiselect`, `date`, `yesno`, `file`), required, help text, options (for select types). Outputs the array consumed by `renderQuestions`. Validate: unique ids, at least one option for select types, no empty labels.

## Positions management

- Table: title, group, location, status, openings, applicants count. Actions: add, edit, duplicate, open, close, archive.
- Form: title, group (Security and Emergency Management Operations or Support Operation Specialists), location, employment type, openings, summary, responsibilities (list), qualifications (list), **required documents checklist** (pick from the standard list or add custom), **required background checks** (checkboxes for the eight types), screening questions (question builder), opens date, closes date, status (`draft`, `open`, `closed`).
- Closing a position stops new applications and keeps existing candidates.
- Warn before editing required documents for a position that already has active candidates (changes apply to new requests only).

## Milestones

Table with year, title, status, visible, order. Add, edit, reorder, hide, delete. Fields: year or range, title, one-sentence statement, status (`achieved`, `inprogress`, `planned`). Validation reminds the editor that *In progress* and *Planned* items must not read as achieved.

## FAQ and chatbot knowledge

Table with question, active, last edited. Fields: question, answer, keywords (comma list), related route, active. A **Test** box runs the same matcher the chatbot will use (Phase 6) and shows the best matches. Build this box against a `match(query)` function that Phase 6 provides; until then, stub it.

## Admin mailbox

A read-only view of every message the system has "sent," searchable by recipient and subject, so the admin can verify what candidates and clients received.

## Audit log

Filterable by actor, action, target and date. Export to CSV. No edit or delete controls.

## Settings

Review period text for service requests, contact email and phone (placeholders), upload limit (MB, maximum 5), session timeout (minutes), Prototype banner on or off. Saving logs to `Audit`.

## Acceptance checklist

- [ ] Dashboard numbers match the data and update after actions in other phases.
- [ ] A new service appears on the public page and in the application form with its questions.
- [ ] A new position appears on Careers; closing it blocks new applications but keeps existing ones.
- [ ] Milestone edits appear on the public Milestones page and the home preview.
- [ ] FAQ edits appear on the FAQ page.
- [ ] Role-based navigation hides sections a role cannot use, and direct URLs are blocked.
- [ ] Audit log records every edit made in this phase and cannot be altered.
- [ ] No inline hex colors; no storage calls outside `DataService`.

## Handoff

Admin owns all content. `faq` collection is editable. `match(query)` hook expected from Phase 6.

## Prompt to paste

> Read `.github/copilot-instructions.md`, `docs/phase-5-admin-cms.md` and `docs/ref-data-model.md`. Implement Phase 5 only. Build `question-builder.js` once and reuse it for services and positions. Compute dashboard values from `DataService`. List files changed and confirm each acceptance item.
