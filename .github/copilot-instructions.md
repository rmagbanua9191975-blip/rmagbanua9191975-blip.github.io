# Project Rules (always apply)

**Project:** Soliman Security Services, Inc. website prototype. Static site hosted on GitHub Pages. **No backend.**

**Stack:** Inspect the repo first and follow the existing stack. If none exists, use vanilla HTML, CSS and ES modules. No build step required.

## Hard rules

1. No server code, no secrets, no calls to external APIs. CDN scripts only if pinned to an exact version.
2. Hash routing (`#/path`). Relative paths only. The site must work under `username.github.io/repo-name/`.
3. **All storage goes through `js/data/service.js`.** No other file calls `localStorage` or `IndexedDB`. Keys use the prefix `sssi.v1.`.
4. Emails are simulated by the in-app Mailbox (`js/mail.js`). Background checks are recorded by the admin. Nothing is automated.
5. Work only on the phase I name. Do not rewrite files from other phases. When done, list the files you created or changed.
6. Ask before adding a dependency.

## Design rules

- Colors come only from `css/tokens.css`: `--gray-1 #F4F4F4`, `--gray-2 #E6E6E6`, `--gray-3 #CFCFCF`, `--gray-4 #A8A8A8`, `--text #000000`, and `--accent` (logo color).
- Text and icons are black. `--accent` is used for **strokes only**, never for text or large fills.
- Never use color alone to show status. Use an icon plus a text label plus a border style.
- Logo watermark: inline SVG, 4 to 8% opacity, `aria-hidden`, `pointer-events: none`, empty areas only.
- WCAG 2.2 AA: keyboard access, visible focus, labels on all fields, 44 px touch targets.

## Language rules

- Tone: firm, professional, direct. Short sentences, active voice. No hype or superlatives.
- Use **Security Force Member**. Never write "security guard" except inside a direct regulatory citation.
- Performance numbers are **service targets**, never results.
- ISO items are **in progress** or **planned**, never "certified."

## Never publish

Client names or headcounts, internal staff names, personal email addresses, partnership meeting content, or the claims "oldest" or "longest-serving."

## Where details live

Read these only when the task needs them: `docs/ref-data-model.md`, `docs/ref-content.md`, `docs/ref-emails.md`, `docs/ref-seed-data.md`. Phase instructions are in `docs/phase-*.md`.

## Folder structure

```
index.html  404.html
assets/  css/(tokens, base, components)
js/ app.js  auth.js  mail.js  audit.js  chatbot.js
js/data/ service.js  seed.js
js/pages/ (one file per page or page group)
js/admin/ (admin pages)
```
