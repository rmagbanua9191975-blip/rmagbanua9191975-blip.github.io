import { DataService } from "../data/service.js";
import { Audit } from "../audit.js";
import { Auth } from "../auth.js";
import { AdminShell } from "./shell.js";

export async function renderDashboard() {
  const user = await Auth.current();
  const [requests, positions, applications, interviews, documents, checks, audit] = await Promise.all([
    DataService.all("requests"), DataService.all("positions"), DataService.all("applications"),
    DataService.all("applications"), DataService.all("documents"), DataService.all("checks"), Audit.list({})
  ]);
  const now = Date.now();
  const weekAgo = now - 7 * 86400000;
  const fiveDays = now - 5 * 86400000;
  const counters = [
    ["New service requests", requests.filter((item) => item.status === "submitted").length, "#/admin/requests"],
    ["Requests awaiting action", requests.filter((item) => !["accepted", "declined", "mobilization"].includes(item.status)).length, "#/admin/requests"],
    ["Open positions", positions.filter((item) => item.status === "open").length, "#/admin/positions"],
    ["New applications", applications.filter((item) => item.stage === "applied").length, "#/admin/recruitment"],
    ["Interviews this week", applications.filter((item) => item.interview?.selectedSlot && new Date(`${item.interview.selectedSlot.date}T${item.interview.selectedSlot.time || "00:00"}`).getTime() >= weekAgo).length, "#/admin/recruitment"],
    ["Documents awaiting verification", documents.filter((item) => ["pending", "reupload"].includes(item.status)).length, "#/admin/recruitment"],
    ["Checks in progress", checks.filter((item) => ["pending", "in_progress", "requires_review", "unable_to_verify"].includes(item.status)).length, "#/admin/recruitment"]
  ];
  const stages = ["applied","screening","shortlisted","interview_invited","interview_scheduled","interview_completed","documents_requested","documents_review","background_checks","final_review","offer_issued","offer_accepted","onboarding","hired"];
  const funnel = stages.map((stage) => {
    const items = applications.filter((item) => item.stage === stage);
    const average = items.length ? Math.round(items.reduce((sum, item) => sum + daysInStage(item), 0) / items.length) : 0;
    return { stage, count: items.length, average };
  });
  const max = Math.max(1, ...funnel.map((item) => item.count));
  const agingApplications = applications.filter((item) => item.history?.at(-1) && new Date(item.history.at(-1).at).getTime() < fiveDays);
  const agingRequests = requests.filter((item) => item.history?.at(-1) && new Date(item.history.at(-1).at).getTime() < fiveDays);
  return AdminShell._layout("Dashboard", `
    <section>
      <h1 id="page-heading" tabindex="-1">Dashboard</h1>
      <div class="public-grid four">${counters.filter((item) => user.role !== "hr" || !["Requests awaiting action","Documents awaiting verification","Checks in progress"].includes(item[0])).map(([label, count, route]) => `
        <a class="card" href="${route}"><strong>${count}</strong><span>${label}</span></a>
      `).join("")}</div>
      <section class="card"><h2>Recruitment funnel</h2>${funnel.map((item) => `
        <div class="funnel-row"><strong>${stageLabel(item.stage)}</strong><div class="funnel-bar" style="width:${item.count ? Math.max(8, item.count / max * 100) : 0}%">${item.count}</div><span>${item.average} avg. days</span></div>
      `).join("")}</section>
      <section class="card"><h2>Needs attention</h2>
        ${agingApplications.length || agingRequests.length ? `<ul>${agingApplications.map((item) => `<li><a href="#/admin/recruitment/${item.id}">Application in ${stageLabel(item.stage)} for more than 5 days</a></li>`).join("")}${agingRequests.map((item) => `<li><a href="#/admin/requests/${item.id}">Service request ${item.ref} aging more than 5 days</a></li>`).join("")}</ul>` : '<div class="empty-state">No items need attention.</div>'}
      </section>
      <section class="card"><h2>Recent activity</h2>${audit.length ? `<ul>${audit.slice(0, 10).map((entry) => `<li>${escapeHtml(entry.at)} · ${escapeHtml(entry.actor)} · ${escapeHtml(entry.action)}</li>`).join("")}</ul>` : '<div class="empty-state">No items yet.</div>'}
    </section>
  `);
}

function daysInStage(application) {
  const at = application.history?.at(-1)?.at;
  return at ? Math.max(0, Math.floor((Date.now() - new Date(at).getTime()) / 86400000)) : 0;
}

function stageLabel(stage) {
  return stage.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpper);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
