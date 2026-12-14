# Phase 0: Foundation

**Goal:** Build the shared plumbing every later phase depends on. No public content pages yet.

**Read first:** `ref-data-model.md`, `ref-seed-data.md`.

## Create

| File | Purpose |
|---|---|
| `index.html`, `404.html` | Shell with `<div id="app">`; 404 redirects to `./`. Viewport tag, skip-to-content link, landmarks. |
| `css/tokens.css` | The four grays, `--text`, `--accent`, spacing scale (8 px), border widths, focus ring. Ask me for the accent value if `assets/logo.svg` is missing. |
| `css/base.css` | Reset, typography (one sans-serif stack, 16 px base, weights 400 / 600 / 700), layout utilities, focus styles, reduced-motion. |
| `css/components.css` | Buttons, inputs, labels, cards, tables, status chips, modal, toast, step indicator, empty state. |
| `js/data/service.js` | `DataService` exactly as specified. |
| `js/data/seed.js` | Seed loader using `ref-seed-data.md`. Positions, services and milestones may be stubbed with the full lists now. |
| `js/auth.js` | `Auth` exactly as specified. |
| `js/mail.js` | `Mail` with all templates from `ref-emails.md` and `.ics` generation. |
| `js/audit.js` | `Audit`. |
| `js/app.js` | Hash router with role guards, layout (header, footer, prototype banner), toast helper, modal helper with focus trap. |
| `js/pages/form-utils.js` | `renderQuestions` and `readAnswers` (see end of `ref-data-model.md`). |
| `js/admin/shell.js` | Admin layout with sidebar (Dashboard, Service Requests, Recruitment, Services, Positions, Milestones, FAQ and Chatbot, Mailbox, Audit Log, Settings), sidebar filtered by role. |
| `js/admin/login.js` | Admin login at `#/admin/login`. |
| `js/demo-bar.js` | Demo Control Bar (see below). |

## Requirements

**Tokens and components**
- Only the token colors. Black text and icons. Accent for strokes only.
- Status chip component with four visual states, each using icon, text label and border style: verified/clear/achieved (check, solid), pending/in progress (clock, dashed), planned/not started (circle, dotted), rejected/attention (alert, double border, bold label).
- Primary button: `--gray-4` fill, black text. Hover: underline and `--gray-3` fill. Focus: 2 px `--accent` ring with 2 px offset. Secondary: `--gray-2` fill, `--gray-4` border.
- Logo watermark helper `watermark(position, size)` that returns inline SVG markup from `assets/logo.svg` at 6% opacity, `aria-hidden="true"`, `pointer-events: none`.

**Data and auth**
- `DataService.init()` seeds on first run and migrates by `schemaVersion`.
- Handle `QuotaExceededError` with a user-visible message.
- `Auth` follows the lockout and session-timeout rules in the data model file.

**Router**
- Hash routes only. Pattern params (`:id`). Query string support. Role guards redirect to the correct login page.
- Unknown route renders "Page not found" with a link home.
- Move focus to the main heading on each route change and update `document.title`.

**Demo Control Bar** (fixed bottom-left, collapsible, toggled by `settings.showPrototypeBanner`)
- Persona switcher: Visitor, Candidate 1 to 6, Admin, HR, Ops. Switching logs in as that demo user.
- Buttons: Reset demo data, Export JSON, Import JSON.
- Shows demo credentials.
- Not shown in print.

**Prototype banner** at the top of every page: "Prototype. Use sample data only."

## Acceptance checklist

- [ ] Site loads from a subpath with relative URLs only.
- [ ] Every route works after a hard refresh.
- [ ] `DataService` create, read, update, remove and file functions work; data survives reload.
- [ ] Registering and logging in with seeded users works; five failed attempts lock the account.
- [ ] `Mail.send` adds a message that `Mail.list` returns; `.ics` output opens in a calendar app.
- [ ] Reset, Export and Import round-trip all data including files.
- [ ] Admin pages are inaccessible to candidates and visitors.
- [ ] No hex color outside `tokens.css` anywhere in the CSS.

## Handoff to later phases

`DataService`, `Auth`, `Mail`, `Audit`, `Router`, `renderQuestions`, `readAnswers`, `modal()`, `toast()`, `watermark()`, status chip component, admin shell, seed data loaded.

## Prompt to paste

> Read `.github/copilot-instructions.md`, `docs/phase-0-foundation.md`, `docs/ref-data-model.md` and `docs/ref-seed-data.md`. Implement Phase 0 only. First inspect the repository and tell me what already exists. Then create or update only the files listed in the phase. Follow the API contracts exactly. When finished, list every file you changed and confirm each acceptance item.
