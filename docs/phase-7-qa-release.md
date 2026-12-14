# Phase 7: QA, Accessibility and Release

**Goal:** Verify the whole site, fix defects and publish on GitHub Pages. Make only fixes; add no features.

**Prerequisite:** Phases 0 to 6 complete.
**Read first:** `ref-content.md` (for the copy audit).

## Task 1: Automated scans (run and report)

Search the repository and report every match, then fix:
- Hex or `rgb()` colors outside `css/tokens.css`.
- `localStorage`, `sessionStorage`, `indexedDB` outside `js/data/service.js`, `js/auth.js` (session only) and the concierge choice.
- The phrases "security guard," "security guards," "guard services" (allowed only in the PNP-SOSIA citation).
- The words "oldest," "longest-serving," "world-class," "best-in-class," "guarantee."
- Client names (Bloomberg, Amazon, Novartis, IBM, Dell, HPE, Equinix), "Securitas," "CPP."
- Absolute URLs beginning with `/` that would break under a repository subpath.
- `fetch(` calls to any external domain.
- `console.log` left in production code.

## Task 2: Accessibility pass (WCAG 2.2 AA)

Check each page type (concierge, home, services, application steps, careers, portal, admin table, modal, chatbot):
- Every control reachable and operable by keyboard; logical tab order; no focus traps except open modals.
- Visible focus ring on every interactive element.
- Every input has a label; errors are tied to fields and announced.
- Headings in order; one `h1` per view; landmarks present.
- Text contrast: black on all four grays; accent used only on strokes with at least 3:1 where it marks focus or state.
- Status is never color-only.
- Touch targets at least 44 px; layout works at 360 px and at 200% zoom.
- `prefers-reduced-motion` respected.
- Watermarks are `aria-hidden` and never overlap text.

## Task 3: Functional walkthroughs

Run these scenarios using the Demo Control Bar and report pass or fail for each step:

1. **Client:** concierge → Request Services → complete five steps → submit → track with reference and email.
2. **Ops:** log in → open the request → request information → issue proposal → accept → start mobilization. Confirm the client's tracking page shows each update and no internal notes.
3. **Candidate:** register → verify through the simulated inbox → complete profile → apply → see tracker.
4. **HR:** shortlist → invite to interview → candidate confirms a slot → complete interview with scorecard → request documents.
5. **Candidate:** upload every document (include one deliberately expired) → submit.
6. **HR:** verify some, reject one, request re-upload on one → candidate replaces → all verified.
7. **Candidate:** sign consent → **HR:** record all checks clear → final review → issue offer → candidate accepts → onboarding → hired.
8. **Admin:** add a service, add a position, edit a milestone, edit an FAQ entry; confirm each appears publicly and in the chatbot where relevant.
9. **Data:** Export JSON → Reset → Import JSON → confirm everything, including files, returns.
10. **Roles:** confirm each role's navigation and that direct URLs to restricted routes are blocked.

## Task 4: Resilience tests

- Fill storage (upload large files) and confirm a clear, recoverable quota message.
- Clear site data mid-session; confirm the app reseeds without a blank screen.
- Open in two tabs; confirm no data corruption on concurrent edits (last write wins; no crash).
- Test in current Chrome, Edge, Firefox and Safari, and on a phone-width viewport.

## Task 5: Copy audit

Compare every page against `ref-content.md`:
- Wording matches approved copy; tone is firm and direct.
- Targets labeled as targets; ISO items labeled in progress or planned; no unsupported superlatives.
- Milestone statuses correct; "1987" shows with the note that it awaits confirmation only in admin, not on the public page.
- Footer and Prototype banner present on every page.
- No personal email addresses; role-based placeholders only.

## Task 6: Release to GitHub Pages

1. Ensure `index.html` is at the publishing root (or `/docs`).
2. Confirm every asset path is relative.
3. Settings → Pages → deploy from branch `main`, root.
4. After deploy, open the live URL and repeat Tasks 3.1 and 3.3 on the live site, with a hard refresh on three deep routes.
5. Add a short `README.md` (project purpose, prototype limitations, how to run locally, how to reset demo data, demo accounts).

## Acceptance checklist

- [ ] All Task 1 scans return zero violations (or only the allowed citation).
- [ ] Accessibility items pass on every page type.
- [ ] All ten walkthroughs pass.
- [ ] Resilience tests pass with clear user messages.
- [ ] Copy audit passes.
- [ ] Live site works under the repository subpath after hard refresh on deep routes.

## Output format

Report results as a table: item, status (pass or fail), file and line for each fix, and any item you could not verify.

## Prompt to paste

> Read `.github/copilot-instructions.md`, `docs/phase-7-qa-release.md` and `docs/ref-content.md`. Run Task 1 now and list all findings before changing anything. Then fix them and move on to Task 2. Make no feature changes. Report using the table format in the phase file.
