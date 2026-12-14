# Phase 2: Security Services Application Flow

**Goal:** A client can request services and track the request. Admin can review and respond.

**Prerequisite:** Phases 0 and 1 complete.
**Read first:** `ref-data-model.md` (requests, enums, `renderQuestions`), `ref-emails.md` (request templates).

## Create

`js/pages/service-apply.js` · `js/pages/track.js` · `js/admin/requests.js` · register routes.

## Routes

`/services/apply/:serviceId` · `/track` · `/admin/requests` · `/admin/requests/:id`

## Application form (multi-step, progress indicator, autosave to `sessionStorage`)

| Step | Content |
|---|---|
| 1. Select services | The preselected service is checked; the visitor can add others from active services. At least one required. |
| 2. Organization | Company name, industry (diplomatic and international organizations, education, logistics and manufacturing, pharma and power, BPO, other), contact person, position, email, phone. All required except position. |
| 3. Site details | Site name, address, number of sites, site type, operating hours (business hours, extended, 24/7), coverage start date, estimated Security Force Member requirement. |
| 4. Requirements | Dynamic questions from `renderQuestions` for each selected service. Optional attachments (PDF, JPG, PNG, up to 5 MB). Known risks and current arrangements (textarea). |
| 5. Review and consent | Read-only summary with an Edit link per section. Data-privacy consent checkbox (required). Submit. |

Validation is inline, specific and polite, with messages tied to fields. Back and Next preserve answers.

## On submit

1. `ref = DataService.nextRef()`.
2. Create the request with `status: submitted` and a history entry.
3. `Mail.send('request_received', {toEmail, vars:{ref}})`.
4. `Audit.log` entry.
5. Show the confirmation page: reference number, summary, review period from `settings.reviewPeriodText`, **Track this request** button.

## Tracking (`/track`)

Form with reference number and email. Both must match. Shows a status timeline (all statuses with current highlighted, using status chips), messages sent to the client, and any information request. Accepts `?ref=` to prefill. Mismatch message: "No request matches those details. Check the reference number and email."

## Admin review

**Queue (`/admin/requests`):** table with reference, organization, services, submitted date, status chip, assignee. Search, status filter, sort by date. Visible to `admin` and `ops`.

**Detail (`/admin/requests/:id`):**
- All answers and attachments (download via `getFile`).
- Status timeline and message history.
- **Internal notes** (never shown to the client), with author and time.
- Assign reviewer (select from admin and ops users).
- Actions:
  - **Request information** (message required) → `info_requested`, sends `request_info`.
  - **Schedule site assessment** (date, time) → `assessment_scheduled`, sends `request_assessment`.
  - **Issue proposal** (summary text, optional file) → `proposal_issued`, sends `request_proposal`.
  - **Accept** → `accepted`, sends `request_accepted`.
  - **Decline** (internal reason required, client message optional and neutral) → `declined`, sends `request_declined`.
  - **Start mobilization** (only from `accepted`) → `mobilization`.
- Every action: update status, append to `history`, send the email, `Audit.log`, show a toast.
- Block illegal transitions with a clear message.

## Acceptance checklist

- [ ] A request completes in five steps with validation and autosave.
- [ ] A reference number is issued, a confirmation email appears in the client's Mailbox view (see Handoff), and tracking works with reference plus email.
- [ ] Admin can request information, schedule an assessment, issue a proposal, accept, decline with a reason and start mobilization.
- [ ] Each action appears in the client's tracking page and in the audit log.
- [ ] Internal notes and decline reasons never appear on the tracking page.
- [ ] A service added in the data store appears in the form without code changes.

## Handoff

Requests collection fully used. Client-side emails for requests are stored by `Mail` with `toEmail`; the tracking page shows them. Admin shell now has a working Service Requests section.

## Prompt to paste

> Read `.github/copilot-instructions.md`, `docs/phase-2-services-flow.md`, `docs/ref-data-model.md` and `docs/ref-emails.md`. Implement Phase 2 only. Reuse `renderQuestions`, `modal()`, `toast()`, `Mail`, `Audit` and the admin shell. Do not add storage calls outside `DataService`. List files changed and confirm each acceptance item.
