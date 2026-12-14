# Phase 4b: Documents, Consent, Background Checks, Offer and Onboarding

**Goal:** Complete the hiring pipeline from document submission to hired.

**Prerequisite:** Phases 0 to 4a complete.
**Read first:** `ref-data-model.md` (documents, checks, enums), `ref-emails.md`, `ref-seed-data.md` (default documents and checks).

## Create

`js/pages/portal-documents.js` (candidate) · `js/pages/portal-offer.js` (candidate consent and offer) · `js/admin/documents.js` · `js/admin/checks.js` · `js/admin/offer.js` · extend `js/pipeline.js` and `js/admin/candidate.js`.

## Extend `pipeline.js`

| From | Allowed to |
|---|---|
| documents_requested | documents_review (automatic when the candidate submits the full checklist), not_selected |
| documents_review | background_checks (automatic when all required documents are `verified` and consent is signed), documents_requested, not_selected |
| background_checks | final_review (when every required check is `clear`, or a manager override is recorded), not_selected |
| final_review | offer_issued, not_selected |
| offer_issued | offer_accepted, offer_declined |
| offer_accepted | onboarding |
| onboarding | hired |

Emails: `documents_requested` → `document_request`; `background_checks` → `background_notice`; `offer_issued` → `job_offer`; `offer_accepted` → `offer_confirmed`; `onboarding` → `onboarding`; `hired` → `welcome`.

## Candidate documents (`/me/documents`)

- On entering `documents_requested`, create one `documents` record (status `pending`, no file) per item in the position's `requiredDocs`.
- Checklist shows each item with: name, status chip, upload control, reference number field, expiry date field (required for NBI, police, barangay clearance and medical and drug test), and the admin's reason when rejected or re-upload requested.
- Rules: PDF, JPG or PNG, 5 MB maximum, images compressed, preview before saving. Replacing a file keeps the old one in `versions`.
- **Submit documents** is enabled only when every item has a file. Submitting moves the application to `documents_review`. The candidate can still replace rejected or re-upload items afterwards.
- Expiry dates in the past are rejected with a message.

## Admin document review

In the candidate detail page, replace the placeholder with a table: document, file name, reference, expiry, status chip, actions.
- **Preview** in a modal (image or PDF in an `<iframe>` or `<embed>` from a blob URL).
- **Verify**, **Reject** (reason required), **Request re-upload** (instruction required). Each updates `status`, sends `document_decision` with the decision and reason, and writes to `Audit`.
- Show version history with timestamps. Filter on the recruitment list: "Documents awaiting verification."

## Consent

When all documents are `verified`, show the candidate a **consent form** in `/me`: the consent wording from `ref-content.md`, a typed full-name field that must match the profile name (case-insensitive), a checkbox, and **Sign**. Store `consentSignedAt` and the typed name. Signing triggers the move to `background_checks` and creates one `checks` record per type in the position's `requiredChecks` (status `pending`). The candidate sees checks as *In progress* or *Completed* only; no detail.

## Admin background checks panel

Board of the eight check types (`ref-data-model.md`). Per check: status select, date, reviewer (current user by default), notes. Changes log to `Audit`. Statuses with `requires_review` or `unable_to_verify` show an attention chip.
- Move to `final_review` requires every required check `clear`. A **manager override** (admin role only) allows moving with a mandatory written reason, recorded in history and audit.
- Adverse findings are handled offline; the candidate never sees the notes.

## Offer and onboarding

**Admin offer builder (stage `final_review`):** position (read-only), start date, compensation and terms summary (textarea), response deadline. **Issue offer** → `offer_issued`.

**Candidate offer panel:** terms, deadline, **Accept** or **Decline**. Each requires typing the full name and confirming. Accept → `offer_accepted`; Decline → `offer_declined` with an optional reason.

**Onboarding:** admin starts onboarding with a short checklist (uniform and equipment issue, orientation, training schedule, contract signing, payroll set-up). Items are ticked by admin; candidate sees the list read-only. When all are ticked, **Mark as hired** → `hired`. Hired candidates show the label "Welcome to Soliman."

## Acceptance checklist

- [ ] Document records are created from the position's required list; uploads obey type, size and expiry rules.
- [ ] Admin can preview, verify, reject with reason and request re-upload; the candidate is notified each time.
- [ ] The application moves to `background_checks` only after all documents are verified and consent is signed.
- [ ] Checks are created per position; the move to `final_review` requires all clear or a logged manager override.
- [ ] An offer can be issued, accepted or declined with typed-name confirmation.
- [ ] Onboarding checklist completes and the candidate becomes `hired`.
- [ ] Notes, scores and check details never appear in candidate views.
- [ ] A seeded candidate at each stage (Phase 0 seed) shows the correct panels.

## Handoff

The full hiring pipeline works end to end. Admin dashboard counts (Phase 5) can read `applications`, `documents` and `checks`.

## Prompt to paste

> Read `.github/copilot-instructions.md`, `docs/phase-4b-documents-checks-offer.md`, `docs/ref-data-model.md`, `docs/ref-emails.md` and `docs/ref-seed-data.md`. Implement Phase 4b only. Extend `js/pipeline.js` rather than writing new transition logic elsewhere. Use `DataService.putFile` for uploads. List files changed and confirm each acceptance item.
