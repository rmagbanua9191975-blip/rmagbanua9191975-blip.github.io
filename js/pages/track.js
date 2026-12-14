import { DataService } from "../data/service.js";
import { toast } from "../app.js";

const statuses = ["submitted", "under_review", "info_requested", "assessment_scheduled", "proposal_issued", "accepted", "declined", "mobilization"];
const labels = {
  submitted: "Submitted",
  under_review: "Under review",
  info_requested: "Information requested",
  assessment_scheduled: "Assessment scheduled",
  proposal_issued: "Proposal issued",
  accepted: "Accepted",
  declined: "Declined",
  mobilization: "Mobilization"
};

export async function renderTrack({ query }) {
  setTimeout(bindTracking, 0);
  return `
    <section class="container public-section">
      <h1 id="page-heading" tabindex="-1">Track a service request</h1>
      <form id="track-form" class="card" novalidate>
        <div class="field">
          <label for="track-ref">Reference number</label>
          <input id="track-ref" name="ref" value="${escapeHtml(query.ref || "")}" required>
          <div class="error-text" id="track-ref-error" hidden></div>
        </div>
        <div class="field">
          <label for="track-email">Email</label>
          <input id="track-email" name="email" type="email" required>
          <div class="error-text" id="track-email-error" hidden></div>
        </div>
        <button type="submit">Track request</button>
      </form>
      <div id="track-result"></div>
    </section>
  `;

  function bindTracking() {
    const form = document.getElementById("track-form");
    if (!form) return;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const ref = form.elements.ref.value.trim();
      const email = form.elements.email.value.trim().toLowerCase();
      let valid = true;
      for (const input of [form.elements.ref, form.elements.email]) {
        const error = document.getElementById(`${input.name}-error`);
        if (!input.value.trim()) {
          valid = false;
          input.setAttribute("aria-invalid", "true");
          error.textContent = "This field is required.";
          error.hidden = false;
        } else {
          input.removeAttribute("aria-invalid");
          error.hidden = true;
        }
      }
      if (!valid) return;
      const request = await DataService.find("requests", (item) => item.ref === ref && item.organization?.email?.toLowerCase() === email);
      const result = document.getElementById("track-result");
      if (!request) {
        result.innerHTML = '<div class="empty-state">No request matches those details. Check the reference number and email.</div>';
        return;
      }
      const services = await Promise.all(request.serviceIds.map((id) => DataService.get("services", id)));
      const clientMessages = (await DataService.all("mailbox")).filter((message) => message.toEmail?.toLowerCase() === email);
      result.innerHTML = `
        <article class="card" aria-label="Request details">
          <h2>${escapeHtml(request.ref)}</h2>
          <p><strong>Organization:</strong> ${escapeHtml(request.organization?.company || "")}</p>
          <p><strong>Services:</strong> ${services.filter(Boolean).map((service) => escapeHtml(service.name)).join(", ")}</p>
          <h3>Status timeline</h3>
          <ol class="status-timeline">${statuses.map((status) => {
            const reached = statusIndex(request.status) >= statusIndex(status) && request.status !== "declined";
            const declinedOrStopped = request.status === "declined" && status === "declined";
            const active = status === request.status;
            return `<li><span class="status-chip ${active ? "in-progress" : reached || declinedOrStopped ? "achieved" : "planned"}"><span aria-hidden="true">${active ? "◷" : reached || declinedOrStopped ? "✓" : "○"}</span>${labels[status]}</span></li>`;
          }).join("")}</ol>
          <h3>Updates</h3>
          ${request.history?.length ? `<ul>${request.history.map((entry) => `<li>${escapeHtml(labels[entry.status] || entry.status)} — ${escapeHtml(entry.at)}${entry.note && entry.status !== "declined" ? `: ${escapeHtml(entry.note)}` : ""}</li>`).join("")}</ul>` : '<div class="empty-state">No items yet.</div>'}
          <h3>Messages</h3>
          ${clientMessages.length ? `<ul>${clientMessages.filter((message) => message.subject.toLowerCase().includes(request.ref.toLowerCase()) || ["Request received", "Information needed", "Site assessment scheduled", "Proposal issued", "Request accepted", "Request update"].some((text) => message.subject.includes(text))).map((message) => `<li><strong>${escapeHtml(message.subject)}</strong><br>${escapeHtml(message.body).replace(/\n/g, "<br>")}</li>`).join("")}</ul>` : '<div class="empty-state">No items yet.</div>'}
        </article>
      `;
    });
  }
}

function statusIndex(status) {
  return ["submitted", "under_review", "info_requested", "assessment_scheduled", "proposal_issued", "accepted", "mobilization"].indexOf(status);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
