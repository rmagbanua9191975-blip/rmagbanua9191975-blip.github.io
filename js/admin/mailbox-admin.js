import { DataService } from "../data/service.js";
import { AdminShell } from "./shell.js";

export async function renderMailboxAdmin() {
  setTimeout(bindMailbox, 0);
  return AdminShell._layout("Mailbox", '<section><h1 id="page-heading" tabindex="-1">Mailbox</h1><div class="row"><div class="field"><label for="mailbox-search-recipient">Recipient</label><input id="mailbox-search-recipient" type="search"></div><div class="field"><label for="mailbox-search-subject">Subject</label><input id="mailbox-search-subject" type="search"></div></div><div id="mailbox-admin-content"></div></section>');
}

async function bindMailbox() {
  await renderTable();
  document.getElementById("mailbox-search-recipient").addEventListener("input", renderTable);
  document.getElementById("mailbox-search-subject").addEventListener("input", renderTable);
  async function renderTable() {
    const recipient = document.getElementById("mailbox-search-recipient").value.toLowerCase();
    const subject = document.getElementById("mailbox-search-subject").value.toLowerCase();
    const users = await DataService.all("users");
    const messages = (await DataService.all("mailbox")).filter((message) => {
      const user = users.find((item) => item.id === message.toUserId);
      const recipientText = `${message.toEmail || ""} ${user?.name || ""}`.toLowerCase();
      return recipientText.includes(recipient) && (message.subject || "").toLowerCase().includes(subject);
    }).sort((a, b) => (b.sentAt || "").localeCompare(a.sentAt || ""));
    document.getElementById("mailbox-admin-content").innerHTML = messages.length ? `<div class="table-wrap"><table><thead><tr><th>Recipient</th><th>Subject</th><th>Sent</th><th>Read</th></tr></thead><tbody>${messages.map((message) => `<tr><td>${escapeHtml(message.toEmail || message.toUserId || "")}</td><td>${escapeHtml(message.subject)}</td><td>${escapeHtml(message.sentAt)}</td><td>${message.read ? "Yes" : "No"}</td></tr>`).join("")}</tbody></table></div>` : '<div class="empty-state">No items yet.</div>';
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
