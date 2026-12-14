import { DataService } from "../data/service.js";
import { Auth } from "../auth.js";
import { Audit } from "../audit.js";
import { move } from "../pipeline.js";
import { modal, toast } from "../app.js";

const checkTypes = ["identity", "clearances", "employment", "references", "education", "licensing", "medical_drug", "conduct"];

export async function renderAdminChecks(applicationId) {
  const application = await DataService.get("applications", applicationId);
  const position = await DataService.get("positions", application.positionId);
  const checks = (await DataService.all("checks")).filter((item) => item.applicationId === applicationId);
  setTimeout(() => bindAdminChecks(applicationId), 0);
  return `
    <section class="card"><h2>Background checks</h2>
      <div class="recruitment-board">${checkTypes.map((type) => {
        const check = checks.find((item) => item.type === type);
        return `<section class="board-column"><h3>${escapeHtml(type.replaceAll("_", " "))}</h3>${check ? `
          <div class="field"><label>Status</label><select data-check-status="${check.id}">${["pending","in_progress","clear","requires_review","unable_to_verify"].map((status) => `<option ${check.status === status ? "selected" : ""}>${status}</option>`).join("")}</select></div>
          <div class="field"><label>Date</label><input data-check-date="${check.id}" type="date" value="${escapeHtml(check.date || "")}"></div>
          <div class="field"><label>Reviewer</label><input data-check-reviewer="${check.id}" value="${escapeHtml(check.reviewer || "")}"></div>
          <div class="field"><label>Notes</label><textarea data-check-notes="${check.id}">${escapeHtml(check.notes || "")}</textarea></div>
          <button type="button" class="secondary" data-save-check="${check.id}">Save</button>
        ` : `<p>${position?.requiredChecks?.includes(type) ? "Not started" : "Not required"}</p>`}</section>`;
      }).join("")}</div>
      <button type="button" id="move-final-review">Move to final review</button>
    </section>
  `;
}

function bindAdminChecks(applicationId) {
  document.querySelectorAll("[data-save-check]").forEach((button) => {
    button.addEventListener("click", () => saveCheck(button.dataset.saveCheck));
  });
  document.getElementById("move-final-review")?.addEventListener("click", () => moveFinalReview(applicationId));
}

async function saveCheck(checkId) {
  const actor = await Auth.current();
  const status = document.querySelector(`[data-check-status="${checkId}"]`).value;
  const date = document.querySelector(`[data-check-date="${checkId}"]`).value;
  const reviewer = document.querySelector(`[data-check-reviewer="${checkId}"]`).value.trim() || actor?.name || actor?.email || actor?.id;
  const notes = document.querySelector(`[data-check-notes="${checkId}"]`).value;
  await DataService.update("checks", checkId, { status, date, reviewer, notes });
  await Audit.log({ action: "update_background_check", target: checkId, note: `${status}${date ? ` on ${date}` : ""}` });
  toast("Background check updated.");
}

async function moveFinalReview(applicationId) {
  const application = await DataService.get("applications", applicationId);
  const position = await DataService.get("positions", application.positionId);
  const checks = (await DataService.all("checks")).filter((item) => item.applicationId === applicationId);
  const required = checks.filter((item) => position.requiredChecks.includes(item.type));
  if (required.length && required.every((item) => item.status === "clear")) {
    await move(applicationId, "final_review", { note: "All required checks are clear", by: (await Auth.current())?.id || "system" });
    toast("Application moved to final review.");
    location.reload();
    return;
  }
  const actor = await Auth.current();
  if (actor.role !== "admin") { toast("Manager override is available only to an admin."); return; }
  let reason = "";
  const confirmed = await modal({
    title: "Manager override",
    body: '<label for="override-reason">Written override reason (required)</label><textarea id="override-reason" required></textarea>',
    confirmLabel: "Override",
    onConfirm: () => {
      reason = document.querySelector("#override-reason")?.value.trim();
      if (!reason) { toast("A manager override reason is required."); return false; }
      return true;
    }
  });
  if (!confirmed) return;
  await move(applicationId, "final_review", { note: `Manager override: ${reason}`, by: actor.id });
  await Audit.log({ action: "background_check_manager_override", target: applicationId, note: reason });
  toast("Manager override recorded.");
  location.reload();
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
