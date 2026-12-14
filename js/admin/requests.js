import { DataService } from "../data/service.js";
import { Auth } from "../auth.js";
import { Mail } from "../mail.js";
import { Audit } from "../audit.js";
import { modal, toast } from "../app.js";
import { AdminShell } from "./shell.js";

export async function renderAdminRequests() {
  setTimeout(bindQueue, 0);
  return AdminShell._layout("Service Requests", `
    <section>
      <h1 id="page-heading" tabindex="-1">Service Requests</h1>
      <div class="row">
        <div class="field">
          <label for="request-search">Search</label>
          <input id="request-search" type="search" placeholder="Reference or organization">
        </div>
        <div class="field">
          <label for="request-status-filter">Status</label>
          <select id="request-status-filter">
            <option value="">All statuses</option>
            ${["submitted","under_review","info_requested","assessment_scheduled","proposal_issued","accepted","declined","mobilization"].map((status) => `<option value="${status}">${formatStatus(status)}</option>`).join("")}
          </select>
        </div>
      </div>
      <div id="request-queue"></div>
    </section>
  `);
}

async function bindQueue() {
  const queue = document.getElementById("request-queue");
  const search = document.getElementById("request-search");
  const filter = document.getElementById("request-status-filter");
  if (!queue) return;
  await renderQueue();
  search?.addEventListener("input", renderQueue);
  filter?.addEventListener("change", renderQueue);

  async function renderQueue() {
    let requests = await DataService.all("requests");
    const searchTerm = search?.value.trim().toLowerCase() || "";
    const status = filter?.value || "";
    requests = requests.filter((request) =>
      (!status || request.status === status) &&
      (!searchTerm || request.ref.toLowerCase().includes(searchTerm) || request.organization?.company?.toLowerCase().includes(searchTerm))
    ).sort((a, b) => (b.submittedAt || b.history?.[0]?.at || "").localeCompare(a.submittedAt || a.history?.[0]?.at || ""));

    const users = await DataService.all("users");
    if (!requests.length) {
      queue.innerHTML = '<div class="empty-state">No items yet.</div>';
      return;
    }
    const rows = await Promise.all(requests.map(async (request) => {
      const services = await Promise.all(request.serviceIds.map((id) => DataService.get("services", id)));
      const assignee = users.find((user) => user.id === request.assigneeId);
      return `<tr>
        <td><a href="#/admin/requests/${encodeURIComponent(request.id)}">${escapeHtml(request.ref)}</a></td>
        <td>${escapeHtml(request.organization?.company || "")}</td>
        <td>${services.filter(Boolean).map((service) => escapeHtml(service.name)).join(", ")}</td>
        <td>${escapeHtml(request.submittedAt || request.history?.[0]?.at || "")}</td>
        <td>${statusChip(request.status)}</td>
        <td>${escapeHtml(assignee?.name || assignee?.email || "Unassigned")}</td>
      </tr>`;
    }));
    queue.innerHTML = `<div class="table-wrap"><table>
      <thead><tr><th>Reference</th><th>Organization</th><th>Services</th><th>Submitted</th><th>Status</th><th>Assignee</th></tr></thead>
      <tbody>${rows.join("")}</tbody>
    </table></div>`;
  }
}

export async function renderAdminRequestDetail({ params }) {
  const request = await DataService.get("requests", params.id);
  if (!request) {
    return AdminShell._layout("Service Requests", '<section class="card"><h1 id="page-heading" tabindex="-1">Request not found</h1></section>');
  }
  setTimeout(() => bindDetail(request.id), 0);
  const services = await Promise.all(request.serviceIds.map((id) => DataService.get("services", id)));
  const users = (await DataService.all("users")).filter((user) => ["admin", "ops"].includes(user.role));
  const assignee = users.find((user) => user.id === request.assigneeId);

  const answerRows = Object.entries(request.answers || {}).filter(([key]) => key !== "attachments").map(([key, value]) =>
    `<tr><th>${escapeHtml(formatStatus(key))}</th><td>${escapeHtml(typeof value === "object" ? JSON.stringify(value, null, 2) : value)}</td></tr>`
  ).join("");
  const attachments = request.answers?.attachments || [];

  return AdminShell._layout("Service Requests", `
    <section>
      <a href="#/admin/requests">Back to requests</a>
      <h1 id="page-heading" tabindex="-1">${escapeHtml(request.ref)}</h1>
      ${statusChip(request.status)}
      <div class="public-grid three">
        <article class="card"><h2>Organization</h2><p>${escapeHtml(request.organization?.company)}<br>${escapeHtml(request.organization?.industry)}<br>${escapeHtml(request.organization?.contact)}<br>${escapeHtml(request.organization?.email)} · ${escapeHtml(request.organization?.phone)}</p></article>
        <article class="card"><h2>Site</h2><p>${escapeHtml(request.site?.siteName)}<br>${escapeHtml(request.site?.address)}<br>${escapeHtml(request.site?.numberOfSites)} sites · ${escapeHtml(request.site?.operatingHours)}<br>${escapeHtml(request.site?.coverageStart)}</p></article>
        <article class="card"><h2>Services</h2><p>${services.filter(Boolean).map((service) => escapeHtml(service.name)).join(", ")}</p></article>
      </div>
      <div class="table-wrap"><table><tbody>${answerRows}</tbody></table></div>
      <h2>Attachments</h2>
      ${attachments.length ? `<div class="row">${attachments.map((fileId) => `<button type="button" class="secondary" data-download-file="${escapeHtml(fileId)}">Download attachment</button>`).join("")}</div>` : '<div class="empty-state">No items yet.</div>'}
      <h2>Status timeline</h2>
      <ul>${request.history?.map((entry) => `<li>${statusChip(entry.status)} ${escapeHtml(entry.at)} — ${escapeHtml(entry.note || "")}</li>`).join("") || '<li>No items yet.</li>'}</ul>
      <div class="field">
        <label for="assignee">Assign reviewer</label>
        <select id="assignee"><option value="">Unassigned</option>${users.map((user) => `<option value="${user.id}" ${assignee?.id === user.id ? "selected" : ""}>${escapeHtml(user.name || user.email)} (${user.role})</option>`).join("")}</select>
      </div>
      <h2>Internal notes</h2>
      ${request.notes?.length ? `<ul>${request.notes.map((note) => `<li>${escapeHtml(note.author)} — ${escapeHtml(note.at)}<br>${escapeHtml(note.text)}</li>`).join("")}</ul>` : '<div class="empty-state">No items yet.</div>'}
      <form id="internal-note-form" class="field">
        <label for="internal-note">Add internal note</label>
        <textarea id="internal-note" required></textarea>
        <button type="submit">Add note</button>
      </form>
      <h2>Actions</h2>
      <div class="row">
        <button type="button" data-action="info_requested">Request information</button>
        <button type="button" data-action="assessment_scheduled">Schedule site assessment</button>
        <button type="button" data-action="proposal_issued">Issue proposal</button>
        <button type="button" data-action="accepted">Accept</button>
        <button type="button" data-action="declined">Decline</button>
        <button type="button" data-action="mobilization">Start mobilization</button>
      </div>
    </section>
  `);
}

function bindDetail(requestId) {
  const assignee = document.getElementById("assignee");
  assignee?.addEventListener("change", async () => {
    await DataService.update("requests", requestId, { assigneeId: assignee.value || null });
    await Audit.log({ action: "assign_service_request", target: requestId, note: assignee.value ? `Assigned ${assignee.value}` : "Unassigned" });
    toast("Reviewer assignment updated.");
  });

  document.querySelectorAll("[data-download-file]").forEach((button) => {
    button.addEventListener("click", async () => {
      const record = await DataService.getFile(button.dataset.downloadFile);
      if (!record?.blob) {
        toast("The attachment is not available.");
        return;
      }
      const url = URL.createObjectURL(record.blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = record.meta?.name || "attachment";
      link.click();
      URL.revokeObjectURL(url);
    });
  });

  document.getElementById("internal-note-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = document.getElementById("internal-note");
    if (!input.value.trim()) return;
    const request = await DataService.get("requests", requestId);
    const actor = await Auth.current();
    await DataService.update("requests", requestId, {
      notes: [...(request.notes || []), { text: input.value.trim(), author: actor?.name || actor?.email || actor?.id || "Admin", at: new Date().toISOString() }]
    });
    await Audit.log({ action: "add_request_note", target: requestId, note: "Internal note added" });
    toast("Internal note added.");
    location.reload();
  });

  document.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", () => runAction(requestId, button.dataset.action));
  });
}

async function runAction(requestId, action) {
  const request = await DataService.get("requests", requestId);
  if (!request) return;

  if (action === "mobilization" && request.status !== "accepted") {
    toast("Mobilization can start only after the request is accepted.");
    return;
  }
  if (["declined", "mobilization"].includes(request.status) && action !== request.status) {
    toast("This request is closed and cannot move to another status.");
    return;
  }
  if (["declined", "accepted"].includes(request.status) && action === "info_requested") {
    toast("Information cannot be requested after the request was closed.");
    return;
  }

  let fields = "";
  let templateKey = "";
  let vars = {};
  let note = "";
  let internalReason = "";
  let proposalFileId = null;

  if (action === "info_requested") {
    templateKey = "request_info";
    fields = '<label for="action-message">Information needed (required)</label><textarea id="action-message" required></textarea>';
  } else if (action === "assessment_scheduled") {
    templateKey = "request_assessment";
    fields = '<label for="action-date">Date (required)</label><input id="action-date" type="date" required><label for="action-time">Time (required)</label><input id="action-time" type="time" required>';
  } else if (action === "proposal_issued") {
    templateKey = "request_proposal";
    fields = '<label for="action-summary">Proposal summary (required)</label><textarea id="action-summary" required></textarea><label for="action-proposal-file">Optional proposal file</label><input id="action-proposal-file" type="file" accept=".pdf,.jpg,.jpeg,.png">';
  } else if (action === "accepted") {
    templateKey = "request_accepted";
  } else if (action === "declined") {
    templateKey = "request_declined";
    fields = '<label for="action-reason">Internal reason (required)</label><textarea id="action-reason" required></textarea><label for="action-message">Client message (optional)</label><textarea id="action-message"></textarea>';
  } else if (action === "mobilization") {
    fields = '<p>Start mobilization for this accepted request?</p>';
  }

  if (action === "accepted") {
    const confirmed = await modal({ title: "Accept request", body: "<p>Accept this service request?</p>", confirmLabel: "Accept" });
    if (!confirmed) return;
  } else if (action === "mobilization") {
    const confirmed = await modal({ title: "Start mobilization", body: fields, confirmLabel: "Start" });
    if (!confirmed) return;
  } else {
    const confirmed = await modal({
      title: formatStatus(action),
      body: fields,
      confirmLabel: "Apply",
      onConfirm: async () => {
        if (action === "info_requested") {
          const message = document.querySelector("#action-message")?.value.trim();
          if (!message) {
            toast("Information request message is required.");
            return false;
          }
          vars = { ref: request.ref, message };
        } else if (action === "assessment_scheduled") {
          const date = document.querySelector("#action-date")?.value;
          const time = document.querySelector("#action-time")?.value;
          if (!date || !time) {
            toast("Date and time are required.");
            return false;
          }
          vars = { ref: request.ref, date, time };
        } else if (action === "proposal_issued") {
          const summary = document.querySelector("#action-summary")?.value.trim();
          if (!summary) {
            toast("Proposal summary is required.");
            return false;
          }
          const proposalFile = document.querySelector("#action-proposal-file")?.files?.[0];
          if (proposalFile) {
            try {
              proposalFileId = await DataService.putFile(proposalFile, { name: proposalFile.name });
            } catch (error) {
              toast(error.message);
              return false;
            }
          }
          vars = { ref: request.ref, message: summary };
        } else if (action === "declined") {
          const reason = document.querySelector("#action-reason")?.value.trim();
          if (!reason) {
            toast("Internal decline reason is required.");
            return false;
          }
          internalReason = reason;
          vars = { ref: request.ref, message: document.querySelector("#action-message")?.value.trim() || "" };
        }
        return true;
      }
    });
    if (!confirmed) return;
  }

  if (action === "info_requested") {
    if (!vars.message) return;
  } else if (action === "assessment_scheduled") {
    if (!vars.date || !vars.time) return;
  } else if (action === "proposal_issued") {
    if (!vars.message) return;
  } else if (action === "accepted") {
    vars = { ref: request.ref };
  } else if (action === "declined") {
    if (!internalReason) return;
  } else if (action === "mobilization") {
    note = "Mobilization started";
  }

  const history = [...(request.history || [])];
  history.push({ status: action, at: new Date().toISOString(), note: internalReason || note || formatStatus(action) });
  const patch = { status: action, history };
  if (proposalFileId) {
    patch.answers = { ...(request.answers || {}), proposalFileId };
  }
  if (action === "declined") {
    patch.notes = [...(request.notes || []), { text: `Decline reason: ${internalReason}`, author: "Admin", at: new Date().toISOString() }];
  }
  await DataService.update("requests", requestId, patch);
  if (templateKey) await Mail.send(templateKey, { toEmail: request.organization.email, vars });
  await Audit.log({ action: `service_request_${action}`, target: requestId, note: internalReason || note || formatStatus(action) });
  toast(`Request updated: ${formatStatus(action)}.`);
  location.reload();
}

function statusChip(status) {
  if (["accepted", "mobilization", "assessment_scheduled", "proposal_issued"].includes(status)) return `<span class="status-chip in-progress"><span aria-hidden="true">◷</span>${escapeHtml(formatStatus(status))}</span>`;
  if (status === "declined") return `<span class="status-chip rejected"><span aria-hidden="true">!</span>${escapeHtml(formatStatus(status))}</span>`;
  if (status === "under_review") return `<span class="status-chip in-progress"><span aria-hidden="true">◷</span>${escapeHtml(formatStatus(status))}</span>`;
  return `<span class="status-chip planned"><span aria-hidden="true">○</span>${escapeHtml(formatStatus(status))}</span>`;
}

function formatStatus(status) {
  return ({
    submitted: "Submitted", under_review: "Under review", info_requested: "Information requested",
    assessment_scheduled: "Assessment scheduled", proposal_issued: "Proposal issued",
    accepted: "Accepted", declined: "Declined", mobilization: "Mobilization",
    knownRisks: "Known risks or incidents", currentArrangements: "Current arrangements",
    dynamicAnswers: "Requirements"
  })[status] || status;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
