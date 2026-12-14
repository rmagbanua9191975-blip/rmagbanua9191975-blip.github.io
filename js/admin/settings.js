import { DataService } from "../data/service.js";
import { Audit } from "../audit.js";
import { Auth } from "../auth.js";
import { toast } from "../app.js";
import { AdminShell } from "./shell.js";

export async function renderSettings() {
  setTimeout(bindSettings, 0);
  const settings = (await DataService.all("settings"))[0] || {};
  return AdminShell._layout("Settings", `
    <section><h1 id="page-heading" tabindex="-1">Settings</h1><form id="settings-form" novalidate>
      <div class="field"><label for="review-period">Review period text</label><textarea id="review-period">${escapeHtml(settings.reviewPeriodText || "")}</textarea></div>
      <div class="field"><label for="contact-email">Contact email placeholder</label><input id="contact-email" value="${escapeHtml(settings.contactEmail || "info@")}"></div>
      <div class="field"><label for="contact-phone">Contact phone placeholder</label><input id="contact-phone" value="${escapeHtml(settings.contactPhone || "Phone number to be confirmed.")}"></div>
      <div class="field"><label for="upload-limit">Upload limit MB (maximum 5)</label><input id="upload-limit" type="number" min="1" max="5" value="${settings.uploadLimitMb || 5}"></div>
      <div class="field"><label for="session-timeout">Session timeout minutes</label><input id="session-timeout" type="number" min="1" value="${settings.sessionTimeoutMin || 30}"></div>
      <label><input id="prototype-banner" type="checkbox" ${settings.showPrototypeBanner ? "checked" : ""}> Prototype banner</label>
      <button type="submit">Save settings</button>
    </form></section>
  `);
}

async function bindSettings() {
  const form = document.getElementById("settings-form");
  if (!form) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const uploadLimit = Number(document.getElementById("upload-limit").value);
    const timeout = Number(document.getElementById("session-timeout").value);
    if (uploadLimit > 5) { toast("Upload limit cannot exceed 5 MB."); return; }
    if (timeout < 1) { toast("Session timeout must be at least 1 minute."); return; }
    const settings = (await DataService.all("settings"))[0];
    await DataService.update("settings", settings.id, {
      reviewPeriodText: document.getElementById("review-period").value.trim(),
      contactEmail: document.getElementById("contact-email").value.trim(),
      contactPhone: document.getElementById("contact-phone").value.trim(),
      uploadLimitMb: uploadLimit,
      sessionTimeoutMin: timeout,
      showPrototypeBanner: document.getElementById("prototype-banner").checked
    });
    const actor = await Auth.current();
    await Audit.log({ action: "update_settings", target: settings.id, note: "Settings updated" });
    toast("Settings saved.");
  });
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
