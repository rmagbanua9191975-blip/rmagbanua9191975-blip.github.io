# How to Use This Pack with GitHub Copilot

Copilot loses detail when it is given too much at once. This pack splits the full specification into small files. Each phase file is self-contained and short enough to stay in context.

## Setup

1. Copy the `.github/` and `docs/` folders into the root of your repository.
2. `.github/copilot-instructions.md` is loaded automatically by Copilot in VS Code and on GitHub. It holds the rules that never change. Keep it short.
3. Put your logo at `assets/logo.svg` and note its accent color before Phase 0.

## Order of work

| Order | File | Result |
|---|---|---|
| 1 | `phase-0-foundation.md` | Tokens, router, data service, auth, mail, audit, admin shell, Demo Control Bar |
| 2 | `phase-1-public-site.md` | Concierge, home, services, about, milestones, FAQ, contact |
| 3 | `phase-2-services-flow.md` | Services application, tracking, admin review |
| 4 | `phase-3-candidate-portal.md` | Register, login, profile, careers, apply, dashboard, mailbox |
| 5 | `phase-4a-pipeline-interviews.md` | Admin recruitment views, stages, interviews |
| 6 | `phase-4b-documents-checks-offer.md` | Documents, consent, background checks, offer, onboarding |
| 7 | `phase-5-admin-cms.md` | Dashboard, services, positions, milestones, FAQ, settings, audit log |
| 8 | `phase-6-chatbot.md` | Rule-based chatbot |
| 9 | `phase-7-qa-release.md` | Accessibility, hosting test, copy audit |

Reference files, read only when a phase says so: `ref-data-model.md`, `ref-content.md`, `ref-emails.md`, `ref-seed-data.md`.

## Working method for every phase

1. **Open a new Copilot Chat** for each phase. Do not continue an old thread.
2. Attach the phase file and any reference files it names. In VS Code Chat, type `#file:docs/phase-1-public-site.md`.
3. Paste the short prompt at the bottom of the phase file.
4. Run the site locally and check the phase's **Acceptance checklist** item by item.
5. Fix problems in the same chat with narrow requests ("The Skip button does not respond to Escape. Fix only that.").
6. Commit when the checklist passes. Then start the next phase in a new chat.

## Tips

- If Copilot starts rewriting earlier phases, stop it and say: "Change only the files listed in the phase."
- If it invents a storage call, say: "Use `DataService` only."
- If it uses a color outside the tokens, say: "Use only the tokens in `css/tokens.css`."
- Each phase file ends with a **Handoff** list. That is all the next phase needs to know about this one.
- If you change the stack or folder names, update `copilot-instructions.md` first.
