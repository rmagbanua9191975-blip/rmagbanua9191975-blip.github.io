import { DataService } from "./data/service.js";

const STOP_WORDS = new Set([
  "a", "an", "the", "is", "are", "do", "does", "did", "i", "you", "my", "me",
  "we", "our", "can", "could", "would", "should", "to", "of", "for", "and", "or",
  "at", "in", "on", "with", "what", "which", "how", "where", "why", "please"
]);

const quickReplies = [
  "How do I request services?",
  "How do I apply for a job?",
  "What services do you provide?",
  "What is your response standard?"
];

const greeting = "I am the Soliman virtual assistant. I answer questions about our services and careers. To request services or apply for a position, please use the forms on this site.";
const fallback = "I do not have an answer for that. You may contact our team through the Contact page.";
const restrictedResponse = "I cannot access individual records. Use the tracking page or your portal.";

export async function match(query) {
  const guarded = guardQuery(query);
  if (guarded) return [{ guarded: true, score: 100, item: null }];
  const normalized = normalize(query);
  if (!normalized.tokens.length) return [];
  const entries = (await DataService.all("faq")).filter((item) => item.active);
  const queryPhrases = normalized.phrases;
  const scored = entries.map((entry) => {
    const entryQuestion = normalize(entry.question);
    const entryAnswer = normalize(entry.answer);
    const entryKeywords = normalize((entry.keywords || []).join(" "));
    let score = 0;
    for (const keyword of entryKeywords.tokens) {
      if (normalized.tokens.includes(keyword)) score += 3;
    }
    for (const token of normalized.tokens) {
      if (entryQuestion.tokens.includes(token)) score += 2;
      if (entryAnswer.tokens.includes(token)) score += 1;
    }
    for (const phrase of queryPhrases) {
      if (phrase.length >= 2) {
        if (` ${entryQuestion.raw} `.includes(` ${phrase.join(" ")} `)) score += 4;
        if (` ${entryAnswer.raw} `.includes(` ${phrase.join(" ")} `)) score += 3;
        if (` ${entryKeywords.raw} `.includes(` ${phrase.join(" ")} `)) score += 5;
      }
    }
    return { item: entry, score };
  });
  return scored.filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
}

export function guardQuery(query) {
  const text = normalize(query).raw;
  const excluded = [
    "client name", "client names", "headcount", "staffing",
    "leadership title", "partnership", "personal email"
  ];
  if (excluded.some((term) => text.includes(term))) return restrictedResponse;

  const individual = /\b(specific|individual|candidate|employee|request|case|client)\b/.test(text);
  const recordRequest = /\b(name|email|phone|address|number|details|record|status|where is|what about)\b/.test(text);
  if (individual && recordRequest) return restrictedResponse;

  const legalMedicalPersonal = /\b(sue|lawsuit|legal advice|diagnosis|medical advice|prescription|personal data|private data|home address|contact number)\b/.test(text);
  if (legalMedicalPersonal) return restrictedResponse;
  return null;
}

function normalize(value) {
  let raw = String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\bguard(s)?\b/g, "security force member")
    .replace(/\bapply\b|\bjob\b/g, "careers")
    .replace(/\s+/g, " ")
    .trim();

  if (raw.includes("staff") || raw.includes("position")) raw = raw.replace(/\bhire\b/g, "careers");
  if (raw.includes("site") || raw.includes("coverage")) raw = raw.replace(/\bhire\b/g, "services");

  const tokens = raw.split(" ").filter((token) => token && !STOP_WORDS.has(token)).map(stem);
  const words = raw.split(" ").filter(Boolean);
  const phrases = [];
  for (let index = 0; index < words.length - 1; index++) phrases.push(words.slice(index, index + 2));
  return { raw, tokens, phrases };
}

function stem(word) {
  if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

export async function mountChatbot() {
  if (document.getElementById("chatbot-launcher")) return;
  const launcher = document.createElement("button");
  launcher.id = "chatbot-launcher";
  launcher.className = "chatbot-launcher";
  launcher.type = "button";
  launcher.setAttribute("aria-label", "Open Soliman Virtual Assistant");
  launcher.setAttribute("aria-expanded", "false");
  launcher.setAttribute("aria-controls", "chatbot-window");
  launcher.textContent = "Chat";
  document.body.append(launcher);

  const windowElement = document.createElement("section");
  windowElement.id = "chatbot-window";
  windowElement.className = "chatbot-window";
  windowElement.hidden = true;
  windowElement.setAttribute("role", "dialog");
  windowElement.setAttribute("aria-modal", "false");
  windowElement.setAttribute("aria-labelledby", "chatbot-title");
  windowElement.innerHTML = `
    <header class="chatbot-header">
      <h2 id="chatbot-title">Soliman Virtual Assistant</h2>
      <button type="button" class="chatbot-clear" data-chatbot-clear>Clear conversation</button>
      <button type="button" class="secondary" data-chatbot-close aria-label="Close chat">Close</button>
    </header>
    <div class="chatbot-messages" role="log" aria-live="polite" aria-relevant="additions"></div>
    <div class="chatbot-chips" aria-label="Suggested questions"></div>
    <form class="chatbot-input">
      <label class="visually-hidden" for="chatbot-question">Ask a question</label>
      <input id="chatbot-question" autocomplete="off" placeholder="Ask a question">
      <button type="submit">Send</button>
    </form>
  `;
  document.body.append(windowElement);

  const messages = windowElement.querySelector(".chatbot-messages");
  const chips = windowElement.querySelector(".chatbot-chips");
  const input = windowElement.querySelector("#chatbot-question");
  const closeButton = windowElement.querySelector("[data-chatbot-close]");
  let conversationStarted = false;

  launcher.addEventListener("click", openChat);
  closeButton.addEventListener("click", closeChat);
  windowElement.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeChat();
    }
  });
  windowElement.querySelector("[data-chatbot-clear]").addEventListener("click", clearConversation);
  windowElement.querySelector(".chatbot-input").addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage(input.value);
  });

  function openChat() {
    windowElement.hidden = false;
    launcher.setAttribute("aria-expanded", "true");
    if (!conversationStarted) {
      conversationStarted = true;
      addMessage("bot", greeting);
      renderChips(quickReplies);
    }
    input.focus();
  }

  function closeChat() {
    windowElement.hidden = true;
    launcher.setAttribute("aria-expanded", "false");
    launcher.focus();
  }

  function clearConversation() {
    messages.innerHTML = "";
    conversationStarted = false;
    addMessage("bot", greeting);
    renderChips(quickReplies);
    input.focus();
  }

  function renderChips(values) {
    chips.innerHTML = values.map((value) => `<button type="button" data-chip="${escapeAttribute(value)}">${escapeHtml(value)}</button>`).join("");
    chips.querySelectorAll("[data-chip]").forEach((button) => {
      button.addEventListener("click", () => sendMessage(button.dataset.chip));
    });
  }

  async function sendMessage(value) {
    const text = value.trim();
    if (!text) return;
    input.value = "";
    addMessage("user", text);

    const guarded = guardQuery(text);
    if (guarded) {
      addMessage("bot", guarded);
      renderChips(["How do I request services?", "How do I apply for a job?", "How do I contact Soliman?"]);
      return;
    }

    const matches = await match(text);
    if (!matches.length || matches[0].guarded || matches[0].score < 4) {
      addMessage("bot", fallback);
      renderChips(["How do I request services?", "How do I apply for a job?", "What services do you provide?"]);
      return;
    }
    const best = matches[0].item;
    const container = addMessage("bot", best.answer);
    if (best.link) {
      const link = document.createElement("a");
      link.className = "chatbot-answer-link";
      link.href = `#${best.link}`;
      link.textContent = "Open related page";
      container.append(link);
    }
  }

  function addMessage(role, text) {
    const element = document.createElement("div");
    element.className = `chatbot-message ${role}`;
    element.textContent = text;
    messages.append(element);
    messages.scrollTop = messages.scrollHeight;
    return element;
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}

function escapeAttribute(value) {
  return escapeHtml(value);
}
