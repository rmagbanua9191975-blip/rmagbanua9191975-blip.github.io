import { Auth } from "../auth.js";
import { DataService } from "../data/service.js";
import { Mail } from "../mail.js";
import { toast } from "../app.js";

export async function renderVerify({ params }) {
  await Auth.verifyEmail(params.userId);
  setTimeout(() => { location.hash = "#/login"; }, 100);
  return `
    <section class="container card">
      <h1 id="page-heading" tabindex="-1">Email verified</h1>
      <p>Your candidate email has been verified. Continue to login.</p>
      <a class="button" href="#/login">Sign in</a>
    </section>
  `;
}

export async function renderVerifyPending({ query }) {
  const email = query.email || "";
  const user = email ? await DataService.find("users", (item) => item.email.toLowerCase() === email.toLowerCase()) : null;
  const messages = user ? await Mail.list(user.id) : [];
  setTimeout(bindVerifyPending, 0);
  return `
    <section class="container card">
      <h1 id="page-heading" tabindex="-1">Check your Mailbox</h1>
      <p>This simulated email viewer contains your verification message.</p>
      ${messages.length ? `<div class="mailbox-list">${messages.map((message) => `
        <article class="card">
          <strong>${escapeHtml(message.subject)}</strong>
          <p>${escapeHtml(message.body).replace(/\n/g, "<br>")}</p>
          ${message.actionRoute ? `<a class="button" href="#${escapeHtml(message.actionRoute.replace(":userId", user.id))}">${escapeHtml(message.actionLabel)}</a>` : ""}
        </article>
      `).join("")}</div>` : '<div class="empty-state">No items yet.</div>'}
    </section>
  `;

  function bindVerifyPending() {
    document.querySelectorAll(".mailbox-list a").forEach((link) => {
      link.addEventListener("click", () => toast("Verification message opened."));
    });
  }
}
