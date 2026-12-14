import { DataService } from "../data/service.js";
import { Auth } from "../auth.js";
import { Audit } from "../audit.js";
import { move } from "../pipeline.js";
import { modal, toast } from "../app.js";

export async function ensureApplicationDocuments(application) {
  if (!["documents_requested", "documents_review", "background_checks", "final_review", "offer_issued", "offer_accepted", "onboarding", "hired"].includes(application.stage)) return;
  const position = await DataService.get("positions", application.positionId);
  const existing = (await DataService.all("documents")).filter((item) => item.applicationId === application.id);
  for (const type of position?.requiredDocs || []) {
    if (!existing.some((item) => item.type === type)) {
      await DataService.create("documents", {
        applicationId: application.id,
        type,
        fileId: null,
        reference: "",
        expiry: null,
        status: "pending",
        reason: "",
        versions: []
      });
    }
  }
}

export async function renderPortalDocuments(application) {
  await ensureApplicationDocuments(application);
  setTimeout(bindDocuments, 0);
  const documents = (await DataService.all("documents")).filter((item) => item.applicationId === application.id);
  const expiryRequired = /NBI|police|barangay|medical and drug/i;
  return `
    <section class="card">
      <h2>Required documents</h2>
      ${documents.length ? `<div class="table-wrap"><table>
        <thead><tr><th>Document</th><th>Status</th><th>Reference</th><th>Expiry</th><th>Upload</th></tr></thead>
        <tbody>${documents.map((document) => `
          <tr data-document="${document.id}">
            <td>${escapeHtml(document.type)}${document.reason ? `<br><small>${escapeHtml(document.reason)}</small>` : ""}</td>
            <td>${documentStatusChip(document.status)}</td>
            <td><input data-reference="${document.id}" value="${escapeHtml(document.reference || "")}" aria-label="Reference for ${escapeHtml(document.type)}"></td>
            <td>${expiryRequired.test(document.type) ? `<input data-expiry="${document.id}" type="date" value="${escapeHtml(document.expiry || "")}" aria-label="Expiry for ${escapeHtml(document.type)}">` : "Not required"}</td>
            <td><input type="file" data-upload="${document.id}" accept=".pdf,.jpg,.jpeg,.png" aria-label="Upload ${escapeHtml(document.type)}"></td>
          </tr>
        `).join("")}</tbody>
      </table></div>` : '<div class="empty-state">No items yet.</div>'}
      ${documents.length ? '<button type="button" id="save-document-checklist" class="secondary">Save documents</button><button type="button" id="submit-document-checklist">Submit documents</button>' : ""}
    </section>
  `;

  function bindDocuments() {
    document.getElementById("save-document-checklist")?.addEventListener("click", () => saveDocuments(false));
    document.getElementById("submit-document-checklist")?.addEventListener("click", () => saveDocuments(true));
  }

  async function saveDocuments(submit) {
    const rows = document.querySelectorAll("[data-document]");
    for (const row of rows) {
      const id = row.dataset.document;
      const referenceInput = row.querySelector("[data-reference]");
      const expiryInput = row.querySelector("[data-expiry]");
      const uploadInput = row.querySelector("[data-upload]");
      const current = await DataService.get("documents", id);
      let fileId = current.fileId;
      if (expiryInput?.value) {
        const expiry = new Date(`${expiryInput.value}T23:59:59`);
        if (expiry.getTime() < Date.now()) {
          toast("Expiry date cannot be in the past.");
          expiryInput.focus();
          return;
        }
      }
      if (uploadInput.files?.[0]) {
        const file = uploadInput.files[0];
        if (file.size > 5 * 1024 * 1024) { toast("Files must be 5 MB or smaller."); return; }
        if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) { toast("Upload a PDF, JPG or PNG file."); return; }
        const preview = await previewFile(file);
        if (!preview) return;
        const newFileId = await DataService.putFile(file, { name: file.name });
        const versions = [...(current.versions || [])];
        if (current.fileId) versions.push({ fileId: current.fileId, at: new Date().toISOString() });
        fileId = newFileId;
        await DataService.update("documents", id, {
          fileId,
          reference: referenceInput?.value.trim() || "",
          expiry: expiryInput?.value || null,
          status: current.status === "rejected" || current.status === "reupload" ? "pending" : current.status,
          reason: "",
          versions
        });
        await Audit.log({ action: "upload_application_document", target: id, note: `${current.type}: ${file.name}` });
      } else {
        await DataService.update("documents", id, {
          reference: referenceInput?.value.trim() || "",
          expiry: expiryInput?.value || null
        });
      }
    }
    if (submit) {
      const updated = (await DataService.all("documents")).filter((item) => item.applicationId === application.id);
      if (updated.some((item) => !item.fileId)) {
        toast("Every required document needs a file.");
        return;
      }
      const actor = await Auth.current();
      await move(application.id, "documents_review", { note: "Candidate submitted the full document checklist", by: actor.id });
      toast("Documents submitted.");
      location.reload();
    } else {
      toast("Documents saved.");
    }
  }
}

async function previewFile(file) {
  const url = URL.createObjectURL(file);
  const body = file.type === "application/pdf"
    ? `<iframe title="Document preview" src="${url}" class="document-preview"></iframe>`
    : `<img src="${url}" alt="Document preview" class="document-preview">`;
  const confirmed = await modal({ title: "Preview document", body, confirmLabel: "Save document" });
  URL.revokeObjectURL(url);
  return confirmed;
}

function documentStatusChip(status) {
  const map = {
    pending: ["planned", "○", "Pending"],
    verified: ["achieved", "✓", "Verified"],
    rejected: ["rejected", "!", "Rejected"],
    reupload: ["attention", "!", "Re-upload"]
  };
  const [className, icon, label] = map[status] || map.pending;
  return `<span class="status-chip ${className}"><span aria-hidden="true">${icon}</span>${label}</span>`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
