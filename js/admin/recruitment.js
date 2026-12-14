import { DataService } from "../data/service.js";
import { canMove, move } from "../pipeline.js";
import { modal, toast } from "../app.js";
import { AdminShell } from "./shell.js";
import { Mail } from "../mail.js";
import { Audit } from "../audit.js";

const labels = {
  applied: "Application received", screening: "Under review", shortlisted: "Shortlisted",
  not_selected: "Application closed", interview_invited: "Interview invitation",
  interview_scheduled: "Interview confirmed", interview_completed: "Interview completed",
  documents_requested: "Submit your documents"
};
const boardStages = ["applied", "screening", "shortlisted", "interview_invited", "interview_scheduled", "interview_completed"];

export async function renderRecruitment() {
  setTimeout(bindRecruitment, 0);
  return AdminShell._layout("Recruitment", `
    <section>
      <h1 id="page-heading" tabindex="-1">Recruitment</h1>
      <div class="row">
        <button type="button" id="recruitment-table" class="secondary">Table</button>
        <button type="button" id="recruitment-board" class="secondary">Board</button>
        <button type="button" id="recruitment-export" class="secondary">Export CSV</button>
      </div>
      <div class="row">
        <div class="field"><label for="recruitment-search">Search candidate</label><input id="recruitment-search" type="search"></div>
        <div class="field"><label for="recruitment-position">Position</label><select id="recruitment-position"><option value="">All positions</option></select></div>
        <div class="field"><label for="recruitment-stage">Stage</label><select id="recruitment-stage"><option value="">All stages</option>${Object.keys(labels).map((stage) => `<option value="${stage}">${labels[stage]}</option>`).join("")}<option value="documents_awaiting">Documents awaiting verification</option></select></div>
        <div class="field"><label for="recruitment-from">From</label><input id="recruitment-from" type="date"></div>
        <div class="field"><label for="recruitment-to">To</label><input id="recruitment-to" type="date"></div>
      </div>
      <div id="recruitment-content"></div>
    </section>
  `);
}

async function bindRecruitment() {
  const positionSelect = document.getElementById("recruitment-position");
  const positions = await DataService.all("positions");
  positionSelect.innerHTML = '<option value="">All positions</option>' + positions.map((position) => `<option value="${position.id}">${escapeHtml(position.title)}</option>`).join("");
  let view = DataService.getDraft("recruitment-view")?.view || "table";
  for (const id of ["recruitment-search", "recruitment-position", "recruitment-stage", "recruitment-from", "recruitment-to"]) {
    document.getElementById(id)?.addEventListener("input", renderView);
    document.getElementById(id)?.addEventListener("change", renderView);
  }
  document.getElementById("recruitment-table").addEventListener("click", () => { view = "table"; DataService.setDraft("recruitment-view", { view }); renderView(); });
  document.getElementById("recruitment-board").addEventListener("click", () => { view = "board"; DataService.setDraft("recruitment-view", { view }); renderView(); });
  document.getElementById("recruitment-export").addEventListener("click", () => exportCsv());
  await renderView();

  async function filtered() {
    const users = await DataService.all("users");
    const documents = await DataService.all("documents");
    const search = document.getElementById("recruitment-search").value.trim().toLowerCase();
    const positionId = document.getElementById("recruitment-position").value;
    const stage = document.getElementById("recruitment-stage").value;
    const from = document.getElementById("recruitment-from").value;
    const to = document.getElementById("recruitment-to").value;
    return (await DataService.all("applications")).filter((application) => {
      const user = users.find((item) => item.id === application.userId);
      const position = positions.find((item) => item.id === application.positionId);
      const applied = application.history?.[0]?.at?.slice(0, 10);
      return (!search || user?.name?.toLowerCase().includes(search) || user?.email?.toLowerCase().includes(search)) &&
        (!positionId || application.positionId === positionId) &&
        (!stage || (stage === "documents_awaiting"
          ? documents.some((document) => document.applicationId === application.id && ["pending", "reupload"].includes(document.status))
          : application.stage === stage)) &&
        (!from || applied >= from) &&
        (!to || applied <= to);
    });
  }

  async function renderView() {
    const applications = await filtered();
    const users = await DataService.all("users");
    if (view === "board") {
      document.getElementById("recruitment-content").innerHTML = `<div class="recruitment-board">${boardStages.map((stage) => `
        <section class="board-column" data-board-stage="${stage}">
          <h2>${labels[stage]}</h2>
          ${applications.filter((application) => application.stage === stage).map((application) => card(application, users)).join("")}
        </section>
      `).join("")}</div>`;
      bindBoard(applications, users);
    } else {
      document.getElementById("recruitment-content").innerHTML = applications.length
        ? `<div class="table-wrap"><table><thead><tr><th><input type="checkbox" aria-label="Select all"></th><th>Candidate</th><th>Position</th><th>Stage</th><th>Applied</th><th>Days in stage</th><th>Last update</th><th>Actions</th></tr></thead><tbody>${applications.map((application) => tableRow(application, users)).join("")}</tbody></table></div>
          <div class="row"><button type="button" id="bulk-shortlist" class="secondary">Shortlist selected</button><button type="button" id="bulk-reject" class="secondary">Reject selected</button><button type="button" id="bulk-message" class="secondary">Send custom message</button></div>`
        : '<div class="empty-state">No items yet.</div>';
      bindTable(applications);
    }
  }

  function card(application, users) {
    const user = users.find((item) => item.id === application.userId);
    const position = positions.find((item) => item.id === application.positionId);
    const allowed = Object.keys(labels).filter((stage) => !canMove(application, stage));
    return `<article class="card recruitment-card" draggable="true" data-application="${application.id}">
      <strong>${escapeHtml(user?.name || user?.email || "Candidate")}</strong>
      <p>${escapeHtml(position?.title || "Position")}</p>
      <p>${daysInStage(application)} days in stage</p>
      <label>Move to...
        <select aria-label="Move ${escapeHtml(user?.name || "candidate")} to stage" data-keyboard-stage>
          <option value="">Select stage</option>${allowed.map((stage) => `<option value="${stage}">${labels[stage]}</option>`).join("")}
        </select>
      </label>
      <a href="#/admin/recruitment/${application.id}">Open candidate</a>
    </article>`;
  }

  function tableRow(application, users) {
    const user = users.find((item) => item.id === application.userId);
    const position = positions.find((item) => item.id === application.positionId);
    const applied = application.history?.[0]?.at || "";
    const last = application.history?.at(-1)?.at || "";
    return `<tr>
      <td><input type="checkbox" data-bulk-id="${application.id}" aria-label="Select ${escapeHtml(user?.name || user?.email)}"></td>
      <td><a href="#/admin/recruitment/${application.id}">${escapeHtml(user?.name || user?.email || "Candidate")}</a></td>
      <td>${escapeHtml(position?.title || "Position")}</td>
      <td>${stageChip(application.stage)}</td><td>${escapeHtml(applied.slice(0, 10))}</td>
      <td>${daysInStage(application)}</td><td>${escapeHtml(last.slice(0, 10))}</td>
      <td><select data-row-stage="${application.id}" aria-label="Move candidate to stage"><option value="">Move to...</option>${Object.keys(labels).map((stage) => `<option value="${stage}">${labels[stage]}</option>`).join("")}</select></td>
    </tr>`;
  }

  function bindBoard(applications, users) {
    document.querySelectorAll(".recruitment-card").forEach((cardElement) => {
      cardElement.addEventListener("dragstart", (event) => event.dataTransfer.setData("text/plain", cardElement.dataset.application));
      cardElement.addEventListener("dragend", () => cardElement.classList.remove("dragging"));
    });
    document.querySelectorAll("[data-board-stage]").forEach((column) => {
      column.addEventListener("dragover", (event) => event.preventDefault());
      column.addEventListener("drop", async (event) => {
        event.preventDefault();
        await attemptMove(event.dataTransfer.getData("text/plain"), column.dataset.boardStage);
      });
    });
    document.querySelectorAll("[data-keyboard-stage]").forEach((select) => {
      select.addEventListener("change", () => attemptMove(select.closest("[data-application]").dataset.application, select.value));
    });
  }

  function bindTable(applications) {
    document.querySelectorAll("[data-row-stage]").forEach((select) => {
      select.addEventListener("change", () => attemptMove(select.dataset.rowStage, select.value));
    });
    document.getElementById("bulk-shortlist")?.addEventListener("click", async () => {
      for (const id of selectedIds()) {
        const application = await DataService.get("applications", id);
        if (application.stage === "applied") await attemptMove(id, "screening", "Bulk shortlist");
        if ((await DataService.get("applications", id)).stage === "screening") await attemptMove(id, "shortlisted", "Bulk shortlist");
        if (application.stage === "shortlisted") toast("Application is already shortlisted.");
      }
    });
    document.getElementById("bulk-reject")?.addEventListener("click", async () => bulkMessage("not_selected"));
    document.getElementById("bulk-message")?.addEventListener("click", async () => bulkMessage("message"));
  }

  async function attemptMove(applicationId, stage, defaultNote = "") {
    if (!applicationId || !stage) return;
    const application = await DataService.get("applications", applicationId);
    let note = defaultNote;
    const illegal = canMove(application, stage);
    if (illegal) { toast(illegal); await renderView(); return; }
    if (stage === "not_selected" || stageRankedBackward(application, stage) || stage !== application.stage) {
      if (!note) {
        let capturedNote = "";
        const confirmed = await modal({
          title: stage === "not_selected" ? "Reject application" : "Add stage note",
          body: `<label for="stage-note">${stage === "not_selected" ? "Rejection reason (required)" : "Note (required for backward moves)"}</label><textarea id="stage-note" required></textarea>`,
          confirmLabel: "Move",
          onConfirm: () => {
            capturedNote = document.querySelector("#stage-note")?.value?.trim() || "";
            if (stage === "not_selected" && !capturedNote) {
              toast("A rejection reason is required.");
              return false;
            }
            if (stageRankedBackward(application, stage) && !capturedNote) {
              toast("A note is required when moving backward.");
              return false;
            }
            return true;
          }
        });
        if (!confirmed) { await renderView(); return; }
        note = capturedNote;
      }
    }
    try {
      const actor = await (await import("../auth.js")).Auth.current();
      await move(applicationId, stage, { note, by: actor?.id || "system" });
      toast(`Application moved to ${labels[stage]}.`);
      await renderView();
    } catch (error) {
      toast(error.message);
      await renderView();
    }
  }

  async function bulkMessage(mode) {
    const ids = selectedIds();
    if (!ids.length) { toast("Select at least one application."); return; }
    const confirmed = await modal({
      title: mode === "not_selected" ? "Reject selected applications" : "Send custom message",
      body: mode === "not_selected" ? '<label for="bulk-text">Standard rejection reason</label><textarea id="bulk-text" required>Application requirements were not met.</textarea>' : '<label for="bulk-subject">Subject</label><input id="bulk-subject" required><label for="bulk-text">Message</label><textarea id="bulk-text" required></textarea>',
      confirmLabel: "Send"
    });
    if (!confirmed) return;
    const text = document.getElementById("bulk-text")?.value?.trim();
    if (!text) { toast("Message or reason is required."); return; }
    for (const id of ids) {
      if (mode === "not_selected") await attemptMove(id, "not_selected", text);
      else {
        const application = await DataService.get("applications", id);
        const subject = document.getElementById("bulk-subject")?.value?.trim();
        if (subject) await Mail.sendCustom({ toUserId: application.userId, subject, body: text });
        await Audit.log({ action: "send_candidate_message", target: id, note: subject || "Custom message" });
      }
    }
    toast(mode === "not_selected" ? "Selected applications rejected." : "Custom messages sent.");
  }

  function selectedIds() {
    return [...document.querySelectorAll("[data-bulk-id]:checked")].map((input) => input.dataset.bulkId);
  }

  async function exportCsv() {
    const applications = await filtered();
    const users = await DataService.all("users");
    const rows = [["Candidate", "Email", "Position", "Stage", "Applied", "Days in stage"]];
    applications.forEach((application) => {
      const user = users.find((item) => item.id === application.userId);
      const position = positions.find((item) => item.id === application.positionId);
      rows.push([user?.name || "", user?.email || "", position?.title || "", labels[application.stage], application.history?.[0]?.at?.slice(0, 10) || "", String(daysInStage(application))]);
    });
    const csv = rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a"); link.href = url; link.download = "recruitment.csv"; link.click(); URL.revokeObjectURL(url);
  }
}

function stageRankedBackward(application, stage) {
  const rank = ["applied", "screening", "shortlisted", "interview_invited", "interview_scheduled", "interview_completed", "documents_requested"];
  return rank.indexOf(stage) < rank.indexOf(application.stage);
}

function daysInStage(application) {
  const last = application.history?.at(-1)?.at;
  if (!last) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(last).getTime()) / 86400000));
}

function stageChip(stage) {
  const rejected = stage === "not_selected";
  const achieved = stage === "documents_requested";
  const pending = ["applied", "screening", "shortlisted", "interview_invited", "interview_scheduled", "interview_completed"].includes(stage);
  return `<span class="status-chip ${rejected ? "rejected" : achieved ? "achieved" : pending ? "in-progress" : "planned"}"><span aria-hidden="true">${rejected ? "!" : achieved ? "✓" : pending ? "◷" : "○"}</span>${labels[stage] || stage}</span>`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
