import { DataService } from "../data/service.js";
import { Audit } from "../audit.js";
import { modal, toast } from "../app.js";
import { AdminShell } from "./shell.js";
import { renderQuestionBuilder } from "./question-builder.js";

const standardDocuments = [
  "resume","two government-issued IDs","PSA birth certificate","SSS, PhilHealth, Pag-IBIG and TIN proof",
  "diploma or transcript","certificates of employment or references","NBI clearance","police clearance",
  "barangay clearance","medical and drug test results","security license or training certificates",
  "professional license","driver's license"
];
const checkTypes = ["identity","clearances","employment","references","education","licensing","medical_drug","conduct"];

export async function renderPositionsAdmin() {
  setTimeout(bindPositions, 0);
  return AdminShell._layout("Positions", '<section><h1 id="page-heading" tabindex="-1">Positions</h1><div id="positions-admin-content"></div></section>');
}

async function bindPositions() {
  await renderTable();
  async function renderTable() {
    const positions = await DataService.all("positions");
    const applications = await DataService.all("applications");
    const content = document.getElementById("positions-admin-content");
    content.innerHTML = `<button type="button" id="add-position">Add position</button><div class="table-wrap"><table><thead><tr><th>Title</th><th>Group</th><th>Location</th><th>Status</th><th>Openings</th><th>Applicants</th><th>Actions</th></tr></thead><tbody>${positions.map((position) => `
      <tr><td>${escapeHtml(position.title)}</td><td>${escapeHtml(position.group)}</td><td>${escapeHtml(position.location)}</td><td>${escapeHtml(position.status)}</td><td>${position.openings}</td><td>${applications.filter((item) => item.positionId === position.id).length}</td>
      <td><button type="button" class="secondary" data-edit-position="${position.id}">Edit</button><button type="button" class="secondary" data-duplicate-position="${position.id}">Duplicate</button><button type="button" class="secondary" data-position-status="${position.id}" data-status="open">Open</button><button type="button" class="secondary" data-position-status="${position.id}" data-status="closed">Close</button><button type="button" class="secondary" data-position-status="${position.id}" data-status="draft">Archive</button></td></tr>
    `).join("")}</tbody></table></div>`;
    document.getElementById("add-position").addEventListener("click", () => openForm());
    content.querySelectorAll("[data-edit-position]").forEach((button) => button.addEventListener("click", () => openForm(button.dataset.editPosition)));
    content.querySelectorAll("[data-duplicate-position]").forEach((button) => button.addEventListener("click", () => duplicatePosition(button.dataset.duplicatePosition)));
    content.querySelectorAll("[data-position-status]").forEach((button) => button.addEventListener("click", () => changeStatus(button.dataset.positionStatus, button.dataset.status)));
  }

  async function openForm(id) {
    const position = id ? await DataService.get("positions", id) : null;
    const applications = id ? (await DataService.all("applications")).filter((item) => item.positionId === id) : [];
    setTimeout(() => {
      const container = document.getElementById("position-question-builder");
      if (container) renderQuestionBuilder(container, position?.questions || []);
    }, 0);
    await modal({
      title: position ? "Edit position" : "Add position",
      body: `
        ${applications.length ? '<p><strong>Warning:</strong> editing required documents applies only to new applications.</p>' : ""}
        <div class="field"><label>Title</label><input id="position-title" value="${escapeHtml(position?.title || "")}"></div>
        <div class="field"><label>Group</label><select id="position-group"><option ${position?.group === "Security and Emergency Management Operations" ? "selected" : ""}>Security and Emergency Management Operations</option><option ${position?.group === "Support Operation Specialists" ? "selected" : ""}>Support Operation Specialists</option></select></div>
        <div class="field"><label>Location</label><input id="position-location" value="${escapeHtml(position?.location || "To be confirmed")}"></div>
        <div class="field"><label>Employment type</label><input id="position-type" value="${escapeHtml(position?.type || "Full-time")}"></div>
        <div class="field"><label>Openings</label><input id="position-openings" type="number" min="1" value="${position?.openings || 1}"></div>
        <div class="field"><label>Summary</label><textarea id="position-summary">${escapeHtml(position?.summary || "Details to be provided by HR.")}</textarea></div>
        <div class="field"><label>Responsibilities (one per line)</label><textarea id="position-responsibilities">${escapeHtml(position?.responsibilities?.join("\n") || "")}</textarea></div>
        <div class="field"><label>Qualifications (one per line)</label><textarea id="position-qualifications">${escapeHtml(position?.qualifications?.join("\n") || "")}</textarea></div>
        <fieldset><legend>Required documents</legend>${standardDocuments.map((document) => `<label><input type="checkbox" data-required-document ${position?.requiredDocs?.includes(document) ? "checked" : ""} value="${escapeHtml(document)}"> ${escapeHtml(document)}</label>`).join("")}</fieldset>
        <fieldset><legend>Required background checks</legend>${checkTypes.map((type) => `<label><input type="checkbox" data-required-check ${position?.requiredChecks?.includes(type) ? "checked" : ""} value="${type}"> ${escapeHtml(type.replaceAll("_", " "))}</label>`).join("")}</fieldset>
        <h3>Screening questions</h3><div id="position-question-builder"></div>
        <div class="field"><label>Opens date</label><input id="position-opens" type="date" value="${escapeHtml(position?.opens || "")}"></div>
        <div class="field"><label>Closes date</label><input id="position-closes" type="date" value="${escapeHtml(position?.closes || "")}"></div>
        <div class="field"><label>Status</label><select id="position-status"><option ${position?.status === "draft" ? "selected" : ""}>draft</option><option ${position?.status === "open" ? "selected" : ""}>open</option><option ${position?.status === "closed" ? "selected" : ""}>closed</option></select></div>
      `,
      confirmLabel: "Save",
      onConfirm: async () => {
        const title = document.getElementById("position-title").value.trim();
        const builder = document.getElementById("position-question-builder");
        const questionError = builder?.validateQuestions();
        if (!title) { toast("Position title is required."); return false; }
        if (questionError) { toast(questionError); return false; }
        const record = {
          title,
          group: document.getElementById("position-group").value,
          location: document.getElementById("position-location").value.trim(),
          type: document.getElementById("position-type").value.trim(),
          openings: Number(document.getElementById("position-openings").value),
          summary: document.getElementById("position-summary").value.trim(),
          responsibilities: document.getElementById("position-responsibilities").value.split("\n").map((item) => item.trim()).filter(Boolean),
          qualifications: document.getElementById("position-qualifications").value.split("\n").map((item) => item.trim()).filter(Boolean),
          requiredDocs: [...document.querySelectorAll("[data-required-document]:checked")].map((input) => input.value),
          requiredChecks: [...document.querySelectorAll("[data-required-check]:checked")].map((input) => input.value),
          questions: builder.readQuestions(),
          opens: document.getElementById("position-opens").value || null,
          closes: document.getElementById("position-closes").value || null,
          status: document.getElementById("position-status").value
        };
        if (position) await DataService.update("positions", position.id, record);
        else await DataService.create("positions", record);
        await Audit.log({ action: position ? "update_position" : "create_position", target: position?.id || title, note: title });
        await renderTable();
        toast("Position saved.");
        return true;
      }
    });
  }

  async function duplicatePosition(id) {
    const position = await DataService.get("positions", id);
    await DataService.create("positions", { ...position, id: undefined, title: `${position.title} Copy`, status: "draft" });
    await Audit.log({ action: "duplicate_position", target: id, note: "Position duplicated as draft" });
    await renderTable();
  }

  async function changeStatus(id, status) {
    await DataService.update("positions", id, { status });
    await Audit.log({ action: "change_position_status", target: id, note: `Status changed to ${status}` });
    toast(`Position ${status === "open" ? "opened" : status === "closed" ? "closed" : "archived"}.`);
    await renderTable();
  }
}
