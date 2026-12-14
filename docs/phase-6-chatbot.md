# Phase 6: Chatbot

**Goal:** A rule-based assistant at the bottom right that answers from the FAQ and routes visitors to the right page. No external API.

**Prerequisite:** Phases 0 to 5 complete.
**Read first:** `ref-content.md`, `ref-data-model.md` (faq collection).

## Create

`js/chatbot.js` (UI and matcher, exports `match(query)`) · `css/chatbot.css` · seed entries in `js/data/seed.js`.

## Behavior

- A floating button at bottom right opens a chat window. The window has a title ("Soliman Virtual Assistant"), a message list, a text input with Send, quick-reply chips, **Clear conversation** and a close button.
- Opens only on user action. Never auto-opens.
- Keyboard: Enter sends, Escape closes, focus returns to the launcher button. The message list is an `aria-live="polite"` region. Touch targets at least 44 px. On narrow screens the window fills the width above the launcher.
- Colors follow the tokens. User messages in `--gray-3`, bot messages in `--gray-2`, border `--gray-4`, black text. Accent stroke on the launcher focus ring and the window's top edge.
- On pages with the Demo Control Bar (bottom-left), keep both usable.

**Greeting (first open)**

> I am the Soliman virtual assistant. I answer questions about our services and careers. To request services or apply for a position, please use the forms on this site.

**Chips:** How do I request services? · How do I apply for a job? · What services do you provide? · What is your response standard?

**Fallback (no match above threshold)**

> I do not have an answer for that. You may contact our team through the Contact page.
> Then show three suggested questions.

## Matcher (`match(query)`)

1. Lowercase, strip punctuation, remove stop words, light stemming (plural and "-ing").
2. Score each active FAQ entry: keyword hit = 3, question-word overlap = 2, answer-word overlap = 1; add a bonus for matching a phrase of two or more words.
3. Return the top three with scores. Answer with the best match when its score passes a threshold (tune so that off-topic questions fall through); otherwise use the fallback.
4. Each answer ends with a link button to the related route (`link` field).
5. Normalize synonyms: "guard" → "security force member", "apply" and "job" → careers, "hire" → services or careers depending on context words ("staff", "position" → careers; "site", "coverage" → services).
6. Export `match` for the admin Test box in Phase 5.

## Knowledge base (seed 20 entries from the FAQ; write in the approved voice)

Include entries for: who Soliman is · services offered · tailored programs · People, Process and Technology · how an engagement starts · emergency and business continuity support · incident handling · what Security Force Members will not do (cite the PNP-SOSIA advisory dated December 14, 2023) · service targets (always "targets") · industries served · ISO roadmap (in progress or planned) · how to request services · how to apply · documents required for hiring · how long hiring takes ("Timelines vary by position. Your portal shows your current stage.") · how to track a request · how to track an application · password and account help · contact · privacy and prototype notice.

**Never include:** client names or headcounts, internal staff names, leadership titles, 2027 staffing or priorities, partnership feedback or actions, personal contact details, any claim of "oldest" or "longest-serving."

**Also refuse:** requests for legal, medical or personal data, and questions about a specific candidate or request. Reply: "I cannot access individual records. Use the tracking page or your portal."

## Acceptance checklist

- [ ] Launcher opens and closes by mouse and keyboard; focus is managed correctly.
- [ ] Each chip returns the right answer with a working link.
- [ ] Unknown or off-topic questions give the fallback and three suggestions.
- [ ] Editing or disabling an FAQ entry in admin changes the bot's answers immediately.
- [ ] The bot never outputs content from the excluded list, even when asked directly.
- [ ] The Admin Test box uses the same `match` function.
- [ ] Conversation clears on request and is not persisted beyond the session.
- [ ] Works at 360 px width and does not cover the cookie, banner or Demo Control Bar controls.

## Handoff

`match(query)` exported. 20 FAQ entries seeded. Chatbot loaded on every public and portal page.

## Prompt to paste

> Read `.github/copilot-instructions.md`, `docs/phase-6-chatbot.md`, `docs/ref-content.md` and `docs/ref-data-model.md`. Implement Phase 6 only. Do not call any external API. Write the 20 FAQ entries in the approved voice and respect the exclusion list. List files changed and confirm each acceptance item.
