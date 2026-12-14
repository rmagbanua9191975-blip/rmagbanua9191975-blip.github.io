import { DataService } from "../data/service.js";
import { Audit } from "../audit.js";
import { AdminShell } from "./shell.js";

export async function renderAuditView() {
  setTimeout(bindAudit, 0);
  return AdminShell._layout("Audit Log", '<section><h1 id="page-heading" tabindex="-1">Audit Log</h1><div class="row"><div class="field"><label>Actor</label><input id="audit-actor"></div><div class="field"><label>Action</label><input id="audit-action"></div><div class="field"><label>Target</label><input id="audit-target"></div><div class="field"><label>From</label><input id="audit-from" type="date"></div><div class="field"><label>To</label><input id="audit-to" type="date"></div><button type="button" id="export-audit" class="secondary">Export CSV</button></div><div id="audit-view-content"></div></section>');
}

async function bindAudit() {
  for (const id of ["audit-actor", "audit-action", "audit-target", "audit-from", "audit-to"]) document.getElementById(id).addEventListener("input", renderTable);
  document.getElementById("export-audit").addEventListener("click", exportCsv);
  await renderTable();
  async function filtered() {
    const filters = {
      actor: document.getElementById("audit-actor").value.trim().toLowerCase(),
      action: document.getElementById("audit-action").value.trim().toLowerCase(),
      target: document.getElementById("audit-target").value.trim().toLowerCase(),
      from: document.getElementById("audit-from").value,
      to: document.getElementById("audit-to").value
    };
    return (await Audit.list({})).filter((entry) =>
      (!filters.actor || String(entry.actor).toLowerCase().includes(filters.actor)) &&
      (!filters.action || String(entry.action).toLowerCase().includes(filters.action)) &&
      (!filters.target || String(entry.target).toLowerCase().includes(filters.target)) &&
      (!filters.from || entry.at.slice(0, 10) >= filters.from) &&
      (!filters.to || entry.at.slice(0, 10) <= filters.to)
    );
  }
  async function renderTable() {
    const entries = await filtered();
    document.getElementById("audit-view-content").innerHTML = entries.length ? `<div class="table-wrap"><table><thead><tr><th>Time</th><th>Actor</th><th>Role</th><th>Action</th><th>Target</th><th>Note</th></tr></thead><tbody>${entries.map((entry) => `<tr><td>${escapeHtml(entry.at)}</td><td>${escapeHtml(entry.actor)}</td><td>${escapeHtml(entry.role)}</td><td>${escapeHtml(entry.action)}</td><td>${escapeHtml(entry.target)}</td><td>${escapeHtml(entry.note)}</td></tr>`).join("")}</tbody></table></div>` : '<div class="empty-state">No items yet.</div>';
  }
  async function exportCsv() {
    const entries = await filtered();
    const rows = [["Time","Actor","Role","Action","Target","Note"], ...entries.map((entry) => [entry.at, entry.actor, entry.role, entry.action, entry.target, entry.note])];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a"); link.href = url; link.download = "audit-log.csv"; link.click(); URL.revokeObjectURL(url);
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
