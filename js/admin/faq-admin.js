import { DataService } from "../data/service.js";
import { Audit } from "../audit.js";
import { modal, toast } from "../app.js";
import { AdminShell } from "./shell.js";
import { match } from "../chatbot.js";

export async function renderFaqAdmin() {
  setTimeout(bindFaq, 0);
  return AdminShell._layout("FAQ and Chatbot", `
    <section><h1 id="page-heading" tabindex="-1">FAQ and Chatbot</h1><div id="faq-admin-content"></div>
    <section class="card"><h2>Test matcher</h2><div class="field"><label for="faq-test-query">Query</label><input id="faq-test-query"></div><button type="button" id="faq-test" class="secondary">Test</button><div id="faq-test-results"></div></section></section>
  `);
}

async function bindFaq() {
  document.getElementById("faq-test")?.addEventListener("click", testMatcher);
  await renderTable();
  async function renderTable() {
    const items = await DataService.all("faq");
    const content = document.getElementById("faq-admin-content");
    content.innerHTML = `<button type="button" id="add-faq">Add FAQ</button><div class="table-wrap"><table><thead><tr><th>Question</th><th>Active</th><th>Last edited</th><th>Actions</th></tr></thead><tbody>${items.map((item) => `<tr><td>${escapeHtml(item.question)}</td><td>${item.active ? "Yes" : "No"}</td><td>${escapeHtml(item.updatedAt || "")}</td><td><button type="button" class="secondary" data-edit-faq="${item.id}">Edit</button><button type="button" class="secondary" data-delete-faq="${item.id}">Delete</button></td></tr>`).join("")}</tbody></table></div>`;
    document.getElementById("add-faq").addEventListener("click", () => openForm());
    content.querySelectorAll("[data-edit-faq]").forEach((button) => button.addEventListener("click", () => openForm(button.dataset.editFaq)));
    content.querySelectorAll("[data-delete-faq]").forEach((button) => button.addEventListener("click", () => deleteFaq(button.dataset.deleteFaq)));
  }
  async function openForm(id) {
    const item = id ? await DataService.get("faq", id) : null;
    await modal({
      title: item ? "Edit FAQ" : "Add FAQ",
      body: `<div class="field"><label>Question</label><input id="faq-question" value="${escapeHtml(item?.question || "")}"></div><div class="field"><label>Answer</label><textarea id="faq-answer">${escapeHtml(item?.answer || "")}</textarea></div><div class="field"><label>Keywords (comma list)</label><input id="faq-keywords" value="${escapeHtml(item?.keywords?.join(", ") || "")}"></div><div class="field"><label>Related route</label><input id="faq-link" value="${escapeHtml(item?.link || "")}"></div><label><input type="checkbox" id="faq-active" ${item?.active !== false ? "checked" : ""}> Active</label>`,
      confirmLabel: "Save",
      onConfirm: async () => {
        const question = document.getElementById("faq-question").value.trim();
        const answer = document.getElementById("faq-answer").value.trim();
        if (!question || !answer) { toast("Question and answer are required."); return false; }
        const record = { question, answer, keywords: document.getElementById("faq-keywords").value.split(",").map((keyword) => keyword.trim()).filter(Boolean), link: document.getElementById("faq-link").value.trim(), active: document.getElementById("faq-active").checked, updatedAt: new Date().toISOString() };
        if (item) await DataService.update("faq", item.id, record);
        else await DataService.create("faq", record);
        await Audit.log({ action: item ? "update_faq" : "create_faq", target: item?.id || question, note: question });
        await renderTable();
        toast("FAQ saved.");
        return true;
      }
    });
  }
  async function deleteFaq(id) {
    const confirmed = await modal({ title: "Delete FAQ", body: "<p>Delete this FAQ entry?</p>", confirmLabel: "Delete" });
    if (!confirmed) return;
    await DataService.remove("faq", id);
    await Audit.log({ action: "delete_faq", target: id, note: "FAQ deleted" });
    await renderTable();
  }
  async function testMatcher() {
    const query = document.getElementById("faq-test-query").value.trim();
    const matches = await match(query);
    if (matches.length && matches[0].guarded) {
      document.getElementById("faq-test-results").innerHTML = `<div class="empty-state">Restricted query refused.</div>`;
      return;
    }
    document.getElementById("faq-test-results").innerHTML = matches.length ? `<ul>${matches.map((entry) => `<li><strong>${escapeHtml(entry.item.question)}</strong> · score ${entry.score}<br>${escapeHtml(entry.item.answer)}</li>`).join("")}</ul>` : '<div class="empty-state">No matches yet.</div>';
  }
}
