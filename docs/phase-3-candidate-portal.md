# Phase 3: Candidate Portal

**Goal:** Candidates can register, log in, build a profile, browse positions, apply, and see their application status and Mailbox.

**Prerequisite:** Phases 0 to 2 complete.
**Read first:** `ref-data-model.md`, `ref-emails.md`.

## Create

`js/pages/register.js` · `js/pages/login.js` · `js/pages/verify.js` · `js/pages/reset.js` · `js/pages/careers.js` · `js/pages/position.js` · `js/pages/apply.js` · `js/pages/portal.js` · `js/pages/profile.js` · `js/pages/mailbox.js` · register routes.

## Routes

`/register` · `/login` · `/verify/:userId` · `/reset/:userId` · `/forgot` · `/careers` · `/careers/:positionId` · `/careers/:positionId/apply` · `/me` · `/me/profile` · `/me/documents` · `/me/mailbox`

Candidate routes require `role: candidate`. Redirect to `/login?next=...` when not logged in.

## Authentication screens

- **Register:** full name, email, mobile, password (minimum 10 characters, at least one number, reject a short list of common passwords), confirm password, checkbox for Terms and data-privacy notice. On success: create the user with `verified: false`, send `verify_email`, show "Check your Mailbox" with a link to a simulated mailbox view.
- **Verify:** `/verify/:userId` sets `verified: true` and routes to login.
- **Login:** email and password, lockout messaging ("Too many attempts. Try again in 5 minutes."), forgot-password link.
- **Forgot and reset:** request sends `reset_password`; reset page sets a new password.
- Session timeout warning modal one minute before expiry.
- Because there is no real inbox, `/me/mailbox` is reachable only when logged in. For unverified users, show a **simulated email viewer** at `/verify-pending?email=` listing the user's messages so they can click the verify link.

## Careers

- **List:** positions with `status: open` and a closing date not passed. Search box, filters by group, location and type. Cards: title, group, location, type, closing date.
- **Detail:** summary, responsibilities, qualifications, required documents, background checks that apply, hiring steps (candidate-facing labels), **Apply** button.
- Closed or draft positions show "This position is not accepting applications."

## Profile

Six sections with a completeness indicator: personal information, education (repeatable), work experience (repeatable), skills and licenses, resume upload (PDF, DOC, DOCX, 5 MB), account (change password, delete account). Save per section with a toast. Resume stored through `DataService.putFile`.

## Apply (`/careers/:positionId/apply`)

- Requires verified email and a profile at least 60% complete; otherwise show what is missing with links.
- Pre-fills from the profile. Shows the position's screening questions (via `renderQuestions`), an optional cover note, and a confirmation step.
- One active application per position. On submit: create the application at stage `applied` with a history entry, `Mail.send('application_received')`, `Audit.log`, route to `/me`.
- **Withdraw** action with confirmation → stage `withdrawn`.

## Dashboard (`/me`)

| Panel | Content |
|---|---|
| Hiring tracker | Horizontal tracker per application using the candidate-facing stage labels. Current stage highlighted. A plain-language "What happens next" line per stage. |
| Action required | A list of tasks with buttons (select interview time, upload documents, sign consent, respond to offer). Show items only when the stage calls for them; actions are implemented in Phase 4. Render placeholders for now. |
| Applications | Table with position, stage chip, last update. |
| Mailbox preview | Latest three messages with unread count. |

`/me/documents` shows a table of the candidate's documents with status chips (empty state until Phase 4). `/me/mailbox` lists all messages, newest first, with read state and the action button from each message.

## Acceptance checklist

- [ ] Register, verify, login, logout, forgot and reset all work with seeded and new users.
- [ ] Password rules and lockout behave as specified.
- [ ] Only open positions appear; filters and search work.
- [ ] A candidate can complete a profile, upload a resume and apply; duplicate applications are blocked.
- [ ] The dashboard shows each application's correct stage label and the Mailbox.
- [ ] Withdraw works and is logged.
- [ ] Candidate pages are unreachable by other roles; admin pages are unreachable by candidates.

## Handoff

Candidate accounts, profiles, applications at `applied`, Mailbox UI, dashboard shell with placeholders for interview, documents, consent and offer actions.

## Prompt to paste

> Read `.github/copilot-instructions.md`, `docs/phase-3-candidate-portal.md`, `docs/ref-data-model.md` and `docs/ref-emails.md`. Implement Phase 3 only. Reuse `Auth`, `Mail`, `Audit`, `DataService` and `renderQuestions`. Leave clearly marked placeholders for actions that belong to Phase 4. List files changed and confirm each acceptance item.
