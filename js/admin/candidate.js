import { DataService } from "../data/service.js";
import { Auth } from "../auth.js";
import { AdminShell } from "./shell.js";
import { canMove, move } from "../pipeline.js";
import { Mail } from "../mail.js";
import { Audit } from "../audit.js";
import { modal, toast } from "../app.js";
import { renderAdminDocuments } from "./documents.js";
import { renderAdminChecks } from "./checks.js";
import { renderAdminOffer } from "./offer.js";

const labels = {
  applied: "Application received", screening: "Under review", shortlisted: "Shortlisted",
  not_selected: "Application closed", interview_invited: "Interview invitation",
  interview_scheduled: "Interview confirmed", interview_completed: "Interview completed",
  documents_requested: "Submit your documents"
};

export async function renderAdminCandidate({ params }) {
  const application = await DataService.get("applications", params.applicationId);
  if (!application) return AdminShell._layout("Recruitment", '<section class="card"><h1 id="page-heading" tabindex="-1">Application not found</h1></section>');
  const candidate = await DataService.get("users", application.userId);
  const profile = await DataService.find("profiles", (item) => item.userId === candidate.id);
  const position = await DataService.get("positions", application.positionId);
  setTimeout(() => bindCandidate(application.id), 0);
  const allowed = Object.keys(labels).filter((stage) =>
    !canMove(application, stage) &&
    (stage !== "documents_requested" || application.scorecard?.recommendation === "advance")
  );
  return AdminShell._layout("Recruitment", `
    <section>
      <a href="#/admin/recruitment">Back to recruitment</a>
      <h1 id="page-heading" tabindex="-1">${escapeHtml(candidate?.name || candidate?.email)}</h1>
      <p>${escapeHtml(position?.title || "Position")} · ${stageChip(application.stage)}</p>
      <div class="row">
        ${allowed.map((stage) => `<button type="button" data-stage="${stage}">${labels[stage]}</button>`).join("")}
      </div>
      <section class="card">
        <h2>Profile</h2>
        <p><strong>Name:</strong> ${escapeHtml(profile?.personal?.name || candidate?.name || "")}</p>
        <p><strong>Mobile:</strong> ${escapeHtml(profile?.personal?.mobile || "")}</p>
        ${profile?.resumeFileId ? `<button type="button" class="secondary" data-download-resume="${escapeHtml(profile.resumeFileId)}">Download resume</button>` : "<p>No resume uploaded.</p>"}
      </section>
      <section class="card"><h2>Application answers</h2>${Object.entries(application.answers || {}).length ? `<dl>${Object.entries(application.answers).map(([key, value]) => `<dt>${escapeHtml(key)}</dt><dd>${escapeHtml(typeof value === "object" ? JSON.stringify(value, null, 2) : value)}</dd>`).join("")}</dl>` : "<p>No items yet.</p>"}</section>
      ${renderInterviewPanel(application)}
      <section class="card"><h2>Internal notes</h2><div id="candidate-notes">${application.history?.filter((entry) => entry.note).map((entry) => `<p>${escapeHtml(entry.at)} · ${escapeHtml(entry.by)}: ${escapeHtml(entry.note)}</p>`).join("") || "<p>No items yet.</p>"}</div><label for="candidate-note">Add internal note</label><textarea id="candidate-note"></textarea><button type="button" id="add-candidate-note" class="secondary">Add note</button></section>
      <section class="card"><h2>Messages</h2>${await renderMessages(candidate.id)}<button type="button" id="candidate-custom-message" class="secondary">Send custom message</button></section>
      <section class="card"><h2>Audit trail</h2><ul>${(await Audit.list({ target: application.id })).map((entry) => `<li>${escapeHtml(entry.at)} · ${escapeHtml(entry.actor)} · ${escapeHtml(entry.action)} · ${escapeHtml(entry.note)}</li>`).join("") || "<li>No items yet.</li>"}</ul></section>
      ${await renderAdminDocuments(application.id)}
      ${await renderAdminChecks(application.id)}
      ${await renderAdminOffer(application.id)}
    </section>
  `);
}

function renderInterviewPanel(application) {
  if (application.stage !== "interview_invited" && application.stage !== "interview_scheduled" && application.stage !== "interview_completed") {
    return '<section class="card"><h2>Interview</h2><p>No interview has been scheduled.</p></section>';
  }
  if (application.stage === "interview_scheduled" || application.stage === "interview_completed") {
    const selected = application.interview?.selectedSlot;
    return `<section class="card"><h2>Interview</h2>
      <p><strong>Confirmed:</strong> ${escapeHtml(selected?.date)} ${escapeHtml(selected?.time)} · ${escapeHtml(application.interview.mode)} · ${escapeHtml(application.interview.location)}</p>
      ${selected ? '<button type="button" id="admin-download-ics" class="secondary">Download .ics</button>' : ""}
      ${application.stage === "interview_scheduled" ? '<button type="button" id="mark-interview-complete">Mark completed</button>' : ""}
      ${application.stage === "interview_completed" ? renderScorecard(application.scorecard) : ""}
    </section>`;
  }
  return `<section class="card"><h2>Interview</h2>
    <div class="field"><label for="interview-mode">Mode</label><select id="interview-mode"><option>on-site</option><option>video</option><option>phone</option></select></div>
    <div class="field"><label for="interviewers">Interviewers</label><input id="interviewers"></div>
    <div class="field"><label for="interview-location">Location or meeting link</label><input id="interview-location"></div>
    ${[1, 2, 3].map((number) => `<div class="field"><label for="slot-${number}-date">Slot ${number} date</label><input id="slot-${number}-date" type="date"><label for="slot-${number}-time">Time</label><input id="slot-${number}-time" type="time"></div>`).join("")}
    <button type="button" id="send-interview-invite">Send invitation</button>
  </section>`;
}

function renderScorecard(scorecard = {}) {
  return `<h3>Interview scorecard</h3>
    <div class="field"><label for="attendance">Attendance</label><select id="attendance"><option value="attended" ${scorecard.attendance === "attended" ? "selected" : ""}>Attended</option><option value="no-show" ${scorecard.attendance === "no-show" ? "selected" : ""}>No-show</option></select></div>
    ${["communication", "roleFit", "integrity", "conduct"].map((rating) => `<div class="field"><label for="${rating}">${rating === "roleFit" ? "Role fit" : rating[0].toUpperCase() + rating.slice(1)} rating 1–5</label><input id="${rating}" type="number" min="1" max="5" value="${scorecard[rating] || ""}"></div>`).join("")}
    <div class="field"><label for="recommendation">Recommendation</label><select id="recommendation"><option value="advance" ${scorecard.recommendation === "advance" ? "selected" : ""}>Advance</option><option value="hold" ${scorecard.recommendation === "hold" ? "selected" : ""}>Hold</option><option value="do-not-advance" ${scorecard.recommendation === "do-not-advance" ? "selected" : ""}>Do not advance</option></select></div>
    <div class="field"><label for="scorecard-notes">Internal notes</label><textarea id="scorecard-notes">${escapeHtml(scorecard.notes || "")}</textarea></div>
    <button type="button" id="save-scorecard" class="secondary">Save scorecard</button>`;
}

async function renderMessages(userId) {
  const messages = await Mail.list(userId);
  return messages.length ? `<ul>${messages.map((message) => `<li><strong>${escapeHtml(message.subject)}</strong><br>${escapeHtml(message.body).replace(/\n/g, "<br>")}</li>`).join("")}</ul>` : "<p>No items yet.</p>";
}

function bindCandidate(applicationId) {
  document.querySelectorAll("[data-stage]").forEach((button) => {
    button.addEventListener("click", () => changeStage(applicationId, button.dataset.stage));
  });
  document.querySelector("[data-download-resume]")?.addEventListener("click", async (event) => downloadFile(event.currentTarget.dataset.downloadResume));
  document.getElementById("send-interview-invite")?.addEventListener("click", () => sendInterview(applicationId));
  document.getElementById("admin-download-ics")?.addEventListener("click", async () => {
    const application = await DataService.get("applications", applicationId);
    const slot = application.interview?.selectedSlot;
    if (!slot) return;
    const ics = Mail.icsFor({ id: application.id, startsAt: `${slot.date}T${slot.time || "09:00"}`, location: application.interview.location, description: application.interview.mode, summary: "Soliman interview" });
    downloadText(ics, "soliman-interview.ics", "text/calendar");
  });
  document.getElementById("mark-interview-complete")?.addEventListener("click", () => changeStage(applicationId, "interview_completed"));
  document.getElementById("save-scorecard")?.addEventListener("click", () => saveScorecard(applicationId));
  document.getElementById("add-candidate-note")?.addEventListener("click", async () => {
    const input = document.getElementById("candidate-note");
    if (!input.value.trim()) return;
    const application = await DataService.get("applications", applicationId);
    const actor = await Auth.current();
    await DataService.update("applications", applicationId, {
      history: [...(application.history || []), { stage: application.stage, at: new Date().toISOString(), by: actor?.id || "system", note: input.value.trim() }]
    });
    await Audit.log({ action: "add_application_internal_note", target: applicationId, note: "Internal note added" });
    toast("Internal note added.");
    location.reload();
  });
  document.getElementById("candidate-custom-message")?.addEventListener("click", () => sendCustomMessage(applicationId));
}

async function changeStage(applicationId, stage) {
  const application = await DataService.get("applications", applicationId);
  const allowedError = canMove(application, stage);
  if (allowedError) { toast(allowedError); return; }
  let note = "";
  if (stage === "not_selected" || stage === "interview_invited" || ["screening", "shortlisted"].includes(stage)) {
    let capturedNote = "";
    const confirmed = await modal({
      title: `Move to ${labels[stage]}`,
      body: `<label for="stage-control-note">${stage === "not_selected" ? "Rejection reason (required)" : "Note"}</label><textarea id="stage-control-note"${stage === "not_selected" ? " required" : ""}></textarea>`,
      confirmLabel: "Move",
      onConfirm: () => {
        capturedNote = document.querySelector("#stage-control-note")?.value?.trim() || "";
        if (stage === "not_selected" && !capturedNote) {
          toast("A rejection reason is required.");
          return false;
        }
        return true;
      }
    });
    if (!confirmed) return;
    note = capturedNote;
  }
  try {
    const actor = await Auth.current();
    await move(applicationId, stage, { note, by: actor?.id || "system" });
    toast(`Application moved to ${labels[stage]}.`);
    location.reload();
  } catch (error) {
    toast(error.message);
  }
}

async function sendInterview(applicationId) {
  const mode = document.getElementById("interview-mode").value;
  const interviewers = document.getElementById("interviewers").value.trim();
  const location = document.getElementById("interview-location").value.trim();
  const slots = [1, 2, 3].map((number) => ({
    date: document.getElementById(`slot-${number}-date`).value,
    time: document.getElementById(`slot-${number}-time`).value
  })).filter((slot) => slot.date && slot.time);
  if (!interviewers || !location || slots.length === 0) { toast("Add interviewers, location or meeting link, and at least one proposed slot."); return; }
  const application = await DataService.get("applications", applicationId);
  await DataService.update("applications", applicationId, {
    interview: { mode, interviewers, location, slots, rescheduleCount: 0, rescheduleRequests: 0, selectedSlot: null }
  });
  const actor = await Auth.current();
  await move(applicationId, "interview_invited", { note: "Interview invitation sent", by: actor?.id || "system" });
  toast("Interview invitation sent.");
  location.reload();
}

async function saveScorecard(applicationId) {
  const attendance = document.getElementById("attendance").value;
  const recommendation = document.getElementById("recommendation").value;
  const scorecard = {
    attendance,
    communication: Number(document.getElementById("communication").value),
    roleFit: Number(document.getElementById("roleFit").value),
    integrity: Number(document.getElementById("integrity").value),
    conduct: Number(document.getElementById("conduct").value),
    recommendation,
    notes: document.getElementById("scorecard-notes").value
  };
  if (!attendance || !recommendation || [scorecard.communication, scorecard.roleFit, scorecard.integrity, scorecard.conduct].some((rating) => rating < 1 || rating > 5)) {
    toast("Complete attendance and all ratings from 1 to 5.");
    return;
  }
  await DataService.update("applications", applicationId, { scorecard });
  await Audit.log({ action: "save_interview_scorecard", target: applicationId, note: `Recommendation: ${recommendation}` });
  toast("Scorecard saved.");
  location.reload();
}

async function sendCustomMessage(applicationId) {
  const application = await DataService.get("applications", applicationId);
  let subject = "";
  let body = "";
  const confirmed = await modal({
    title: "Send custom message",
    body: '<label for="custom-subject">Subject</label><input id="custom-subject" required><label for="custom-body">Message</label><textarea id="custom-body" required>',
    confirmLabel: "Send",
    onConfirm: () => {
      subject = document.querySelector("#custom-subject")?.value.trim();
      body = document.querySelector("#custom-body")?.value.trim();
      if (!subject || !body) { toast("Subject and message are required."); return false; }
      return true;
    }
  });
  if (!confirmed) return;
  await Mail.sendCustom({ toUserId: application.userId, subject, body });
  await Audit.log({ action: "send_candidate_message", target: applicationId, note: subject });
  toast("Custom message sent.");
  location.reload();
}

async function downloadFile(fileId) {
  const record = await DataService.getFile(fileId);
  if (!record?.blob) { toast("Resume is not available."); return; }
  downloadUrl(record.blob, record.meta?.name || "resume");
}

function downloadUrl(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a"); link.href = url; link.download = name; link.click(); URL.revokeObjectURL(url);
}

function downloadText(text, name, type) {
  downloadUrl(new Blob([text], { type }), name);
}

function stageChip(stage) {
  const rejected = stage === "not_selected";
  return `<span class="status-chip ${rejected ? "rejected" : "in-progress"}">${rejected ? "!" : "◷"} ${labels[stage] || stage}</span>`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
