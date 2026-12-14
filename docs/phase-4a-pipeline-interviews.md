# Phase 4a: Admin Recruitment Views, Stage Control and Interviews

**Goal:** Admin and HR can manage candidates through screening, shortlisting and interviews. Candidates can respond to interview invitations.

**Prerequisite:** Phases 0 to 3 complete.
**Read first:** `ref-data-model.md` (stages, labels), `ref-emails.md`.

## Create

`js/admin/recruitment.js` (list and board) · `js/admin/candidate.js` (detail) · `js/pipeline.js` (transition rules) · `js/pages/portal-interview.js` (candidate interview panel, mounted in `/me`) · register routes.

## Routes

`/admin/recruitment` · `/admin/recruitment/:applicationId`

Access: `admin` and `hr`.

## Transition rules (`js/pipeline.js`)

Export `canMove(application, toStage)`, `move(applicationId, toStage, {note, by})` and `NEXT[stage]`. `move` updates `stage`, appends to `history`, sends the matching email, writes to `Audit`, and returns the updated application.

| From | Allowed to |
|---|---|
| applied | screening, not_selected |
| screening | shortlisted, not_selected |
| shortlisted | interview_invited, not_selected |
| interview_invited | interview_scheduled, not_selected |
| interview_scheduled | interview_completed, interview_invited (reschedule) |
| interview_completed | documents_requested, not_selected |

Phase 4b adds the remaining stages. Rules:
- `not_selected` requires a reason (stored in history, never shown to the candidate).
- Moving backward requires an admin note.
- Illegal moves return an error message; the UI shows it in a toast.
- Emails: `shortlisted` → `shortlisted`; `interview_invited` → `interview_invitation`; `interview_scheduled` → `interview_confirmed`; `not_selected` → `application_update`; `documents_requested` → `document_request`.

## Recruitment list and board

- **Table view:** candidate, position, stage chip, applied date, days in stage, last update. Search by name or email. Filters: position, stage, date range.
- **Board view:** one column per active stage with cards (name, position, days in stage). Moving a card calls `move` through the same rules; invalid drops snap back with a message. Provide a keyboard alternative (a "Move to…" menu) for accessibility.
- Toggle between table and board; remember the choice in the session.
- Bulk actions on table rows: shortlist, reject with a standard reason, send a custom message.
- Export the filtered table to CSV.

## Candidate detail page

Sections, in this order:
1. Header: name, position, stage chip, **stage control** (buttons for allowed next stages, each opening a modal for notes where required).
2. Profile and resume viewer (download or inline preview).
3. Application answers.
4. **Interview panel** (below).
5. Internal notes (author, time; never visible to the candidate).
6. Messages: history plus **Send custom message** using `Mail.sendCustom` or a template picker.
7. Audit trail for this application.

Documents, checks and offer panels are added in Phase 4b; leave collapsed placeholder sections.

## Interview panel (admin)

- Fields: mode (on-site, video, phone), interviewers (text), location or pasted meeting link, up to three proposed date-and-time slots.
- **Send invitation** → stage `interview_invited`, stores `interview = {mode, interviewers, location, slots:[...], rescheduleCount:0}`.
- When confirmed by the candidate: show the selected slot, a **Download .ics** button, and **Mark completed**.
- **Scorecard** after completion: attendance (attended / no-show), ratings 1 to 5 for communication, role fit, integrity and conduct; overall recommendation (advance, hold, do not advance); notes. Stored in `scorecard`. Internal only.
- Recommendation "advance" enables the move to `documents_requested` (Phase 4b sends the checklist).

## Candidate interview panel (`/me`)

- At `interview_invited`: list the proposed slots with radio selection and a **Confirm** button. A **Request another time** button with a reason (maximum two requests; the second shows a final-notice line). Confirming moves the application to `interview_scheduled` and sends `interview_confirmed`.
- At `interview_scheduled`: show date, time, mode, location or link, and **Add to calendar** (`.ics`).
- Replace the Phase 3 placeholder for the interview action.

## Acceptance checklist

- [ ] Admin can shortlist, reject with reason, invite to interview and complete an interview with a scorecard.
- [ ] Illegal transitions are blocked; backward moves require a note.
- [ ] Board drag and the keyboard "Move to…" menu both work and obey the same rules.
- [ ] Candidates select a slot or request another time; limits enforced.
- [ ] `.ics` downloads for admin and candidate open correctly in a calendar app.
- [ ] Every transition sends the correct email and writes an audit entry.
- [ ] Internal notes and scorecards never appear in candidate views.
- [ ] CSV export matches the current filters.

## Handoff

`pipeline.js` rules cover stages up to `documents_requested`. Candidate detail has placeholder sections for documents, checks and offer.

## Prompt to paste

> Read `.github/copilot-instructions.md`, `docs/phase-4a-pipeline-interviews.md`, `docs/ref-data-model.md` and `docs/ref-emails.md`. Implement Phase 4a only. Put all transition logic in `js/pipeline.js` and call it from the UI. Do not duplicate rules in page files. List files changed and confirm each acceptance item.
