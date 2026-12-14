import { DataService } from "../data/service.js";
import { Auth } from "../auth.js";
import { Mail } from "../mail.js";
import { Audit } from "../audit.js";
import { modal, toast } from "../app.js";

export async function renderAdminDocuments(applicationId) {
  const documents = (await DataService.all("documents")).filter((item) => item.applicationId === applicationId);
  setTimeout(() => bindAdminDocuments(applicationId), 0);
  return `
    <section class="card"><h2>Documents</h2>
      ${documents.length ? `<div class="table-wrap"><table><thead><tr><th>Document</th><th>File</th><th>Reference</th><th>Expiry</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>${documents.map((document) => `
        <tr>
          <td>${escapeHtml(document.type)}</td><td>${document.fileId ? "Uploaded" : "Pending"}</td>
          <td>${escapeHtml(document.reference || "")}</td><td>${escapeHtml(document.expiry || "")}</td>
          <td>${statusChip(document.status)}</td>
          <td class="row">${document.fileId ? `<button type="button" class="secondary" data-preview-document="${document.id}">Preview</button>` : ""}<button type="button" data-document-action="verified" data-document-id="${document.id}" ${document.fileId ? "" : "disabled"}>Verify</button><button type="button" class="secondary" data-document-action="rejected" data-document-id="${document.id}">Reject</button><button type="button" class="secondary" data-document-action="reupload" data-document-id="${document.id}">Request re-upload</button></td>
        </tr>
      `).join("")}</tbody></table></div>` : '<div class="empty-state">No items yet.</div>'}
      ${renderVersions(documents)}
    </section>
  `;
}

function renderVersions(documents) {
  const withVersions = documents.filter((document) => document.versions?.length);
  return withVersions.length ? `<h3>Version history</h3><ul>${withVersions.map((document) => document.versions.map((version) => `<li>${escapeHtml(document.type)} · ${escapeHtml(version.at || "Earlier version")} · ${escapeHtml(version.fileId)}</li>`).join("")).join("")}</ul>` : "";
}

function bindAdminDocuments(applicationId) {
  document.querySelectorAll("[data-preview-document]").forEach((button) => {
    button.addEventListener("click", () => previewDocument(button.dataset.previewDocument));
  });
  document.querySelectorAll("[data-document-action]").forEach((button) => {
    button.addEventListener("click", () => updateDocument(applicationId, button.dataset.documentId, button.dataset.documentAction));
  });
}

async function previewDocument(documentId) {
  const document = await DataService.get("documents", documentId);
  const record = await DataService.getFile(document.fileId);
  if (!record?.blob) { toast("Document file is not available."); return; }
  const url = URL.createObjectURL(record.blob);
  const body = record.blob.type === "application/pdf"
    ? `<iframe title="Document preview" src="${url}" class="document-preview"></iframe>`
    : `<img src="${url}" alt="Document preview" class="document-preview">`;
  await modal({ title: document.type, body, confirmLabel: "Close" });
  URL.revokeObjectURL(url);
}

async function updateDocument(applicationId, documentId, status) {
  const document = await DataService.get("documents", documentId);
  let reason = "";
  if (status === "rejected" || status === "reupload") {
    const confirmed = await modal({
      title: status === "rejected" ? "Reject document" : "Request re-upload",
      body: `<label for="document-reason">${status === "rejected" ? "Rejection reason" : "Re-upload instruction"} (required)</label><textarea id="document-reason" required></textarea>`,
      confirmLabel: "Apply",
      onConfirm: () => {
        reason = document.querySelector("#document-reason")?.value.trim();
        if (!reason) { toast("A reason or instruction is required."); return false; }
        return true;
      }
    });
    if (!confirmed) return;
  }
  await DataService.update("documents", documentId, { status, reason });
  await Mail.send("document_decision", {
    toUserId: (await DataService.get("applications", applicationId)).userId,
    vars: { document: document.type, decision: status === "verified" ? "verified" : status === "rejected" ? "rejected" : "requested for re-upload", reason: reason || "" }
  });
  await Audit.log({ action: `document_${status}`, target: documentId, note: reason || "Document verified" });
  const application = await DataService.get("applications", applicationId);
  const allDocuments = (await DataService.all("documents")).filter((item) => item.applicationId === applicationId);
  if (application.stage === "documents_review" && allDocuments.every((item) => item.status === "verified")) {
    const checks = (await DataService.all("checks")).filter((item) => item.applicationId === applicationId);
    if (!application.consentSignedAt) toast("All documents verified. Consent is still required.");
  }
  toast(status === "verified" ? "Document verified." : status === "rejected" ? "Document rejected." : "Re-upload requested.");
  location.reload();
}

function statusChip(status) {
  const map = { pending: ["planned", "○", "Pending"], verified: ["achieved", "✓", "Verified"], rejected: ["rejected", "!", "Rejected"], reupload: ["rejected", "!", "Re-upload"] };
  const [className, icon, label] = map[status] || map.pending;
  return `<span class="status-chip ${className}"><span aria-hidden="true">${icon}</span>${label}</span>`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
