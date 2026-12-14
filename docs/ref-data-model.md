# Reference: Data Model and Module APIs

This file is the contract between phases. Do not rename methods, keys or enum values.

## Storage

- `localStorage` key: `sssi.v1.db` holds one JSON object with a `schemaVersion` (start at 1).
- `IndexedDB` database `sssi-files`, store `files`, holds blobs keyed by `fileId`.
- `sessionStorage` holds the session (`sssi.v1.session`) and the concierge choice (`sssi.v1.choice`).
- Uploads: PDF, JPG, PNG (resume also DOC and DOCX), maximum 5 MB. Compress images before storing.
- Handle quota errors with a visible message.

## Collections

| Collection | Fields |
|---|---|
| `users` | id, role (`candidate` `admin` `hr` `ops`), email, passwordHash, salt, verified, failedAttempts, lockedUntil, createdAt |
| `profiles` | userId, personal{}, education[], experience[], licenses[], resumeFileId |
| `positions` | id, title, group, location, type, openings, summary, responsibilities[], qualifications[], requiredDocs[], requiredChecks[], questions[], status (`draft` `open` `closed`), opens, closes |
| `applications` | id, userId, positionId, stage, answers{}, history[{stage, at, by, note}], interview{}, scorecard{}, offer{}, consentSignedAt |
| `documents` | id, applicationId, type, fileId, reference, expiry, status, reason, versions[] |
| `checks` | id, applicationId, type, status, date, reviewer, notes |
| `services` | id, group, name, description, active, order, questions[], attachments[] |
| `requests` | id, ref, serviceIds[], organization{}, site{}, answers{}, status, history[], notes[] |
| `mailbox` | id, toUserId, toEmail, subject, body, actionLabel, actionRoute, sentAt, read |
| `milestones` | id, year, title, statement, status, visible, order |
| `faq` | id, question, answer, keywords[], link, active |
| `audit` | id, actor, role, action, target, at, note |
| `settings` | reviewPeriodText, contactEmail, contactPhone, uploadLimitMb, sessionTimeoutMin, showPrototypeBanner |

## Enums

- **Request status:** `submitted`, `under_review`, `info_requested`, `assessment_scheduled`, `proposal_issued`, `accepted`, `declined`, `mobilization`
- **Application stage:** `applied`, `screening`, `shortlisted`, `not_selected`, `interview_invited`, `interview_scheduled`, `interview_completed`, `documents_requested`, `documents_review`, `background_checks`, `final_review`, `offer_issued`, `offer_accepted`, `onboarding`, `hired`, `withdrawn`, `offer_declined`
- **Document status:** `pending`, `verified`, `rejected`, `reupload`
- **Check status:** `pending`, `in_progress`, `clear`, `requires_review`, `unable_to_verify`
- **Check types:** `identity`, `clearances`, `employment`, `references`, `education`, `licensing`, `medical_drug`, `conduct`
- **Milestone status:** `achieved`, `inprogress`, `planned`
- **Question types (dynamic forms):** `text`, `textarea`, `number`, `select`, `multiselect`, `date`, `yesno`, `file`

## Candidate-facing stage labels

applied: Application received · screening: Under review · shortlisted: Shortlisted · not_selected: Application closed · interview_invited: Interview invitation · interview_scheduled: Interview confirmed · interview_completed: Interview completed · documents_requested: Submit your documents · documents_review: Documents under review · background_checks: Pre-employment checks · final_review: Final review · offer_issued: Job offer · offer_accepted: Offer accepted · onboarding: Onboarding · hired: Welcome to Soliman · withdrawn: Withdrawn · offer_declined: Offer declined

## Module APIs (all async)

**`js/data/service.js` — `DataService`**
`all(collection)` · `get(collection, id)` · `find(collection, predicateFn)` · `create(collection, record)` returns record with generated id · `update(collection, id, patch)` · `remove(collection, id)` · `nextRef()` returns `SR-2026-0001` style · `putFile(blob, meta)` returns fileId · `getFile(fileId)` · `removeFile(fileId)` · `exportAll()` · `importAll(json)` · `reset()` reloads seed data

**`js/auth.js` — `Auth`**
`register({name,email,mobile,password})` · `login(email,password)` · `logout()` · `current()` returns user or null · `verifyEmail(userId)` · `requestReset(email)` · `resetPassword(userId,newPassword)` · `requireRole(...roles)` for route guards. Hash with Web Crypto SHA-256 plus salt. Five failed attempts lock the account for five minutes. Session expires after the configured inactivity timeout, with a warning one minute before.

**`js/mail.js` — `Mail`**
`send(templateKey, {toUserId|toEmail, vars})` · `sendCustom({toUserId, subject, body})` · `list(userId)` · `markRead(id)` · `unreadCount(userId)` · `icsFor(interview)` returns a `.ics` string. Templates are defined in `ref-emails.md`.

**`js/audit.js` — `Audit`**
`log({action, target, note})` takes actor and role from `Auth.current()`. `list(filters)`. The UI never edits or deletes entries.

**`js/app.js` — Router**
`Router.add(pattern, handler, {roles})` with patterns like `/services/apply/:id`. `Router.go(path)`. Handlers receive `{params, query}` and render into `#app`. Unknown routes render a "Page not found" view.

## Dynamic form renderer

One shared `renderQuestions(container, questions, answers)` and `readAnswers(container)` in `js/pages/form-utils.js` render and read the question types above. It handles required fields, inline errors tied to fields, and file inputs that call `DataService.putFile`.
