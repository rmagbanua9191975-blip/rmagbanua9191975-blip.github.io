import { DataService } from "../data/service.js";
import { Audit } from "../audit.js";
import { modal, toast } from "../app.js";
import { AdminShell } from "./shell.js";

export async function renderMilestonesAdmin() {
  setTimeout(bindMilestones, 0);
  return AdminShell._layout("Milestones", '<section><h1 id="page-heading" tabindex="-1">Milestones</h1><div id="milestones-admin-content"></div></section>');
}

async function bindMilestones() {
  await renderTable();
  async function renderTable() {
    const milestones = (await DataService.all("milestones")).sort((a, b) => (a.order || 0) - (b.order || 0));
    const content = document.getElementById("milestones-admin-content");
    content.innerHTML = `<button type="button" id="add-milestone">Add milestone</button><div class="table-wrap"><table><thead><tr><th>Year</th><th>Title</th><th>Status</th><th>Visible</th><th>Order</th><th>Actions</th></tr></thead><tbody>${milestones.map((item) => `
      <tr><td>${escapeHtml(item.year)}</td><td>${escapeHtml(item.title)}</td><td>${escapeHtml(item.status)}</td><td>${item.visible ? "Yes" : "No"}</td><td>${item.order}</td><td><button type="button" class="secondary" data-edit-milestone="${item.id}">Edit</button><button type="button" class="secondary" data-hide-milestone="${item.id}">${item.visible ? "Hide" : "Show"}</button><button type="button" class="secondary" data-delete-milestone="${item.id}">Delete</button></td></tr>
    `).join("")}</tbody></table></div>`;
    document.getElementById("add-milestone").addEventListener("click", () => openForm());
    content.querySelectorAll("[data-edit-milestone]").forEach((button) => button.addEventListener("click", () => openForm(button.dataset.editMilestone)));
    content.querySelectorAll("[data-hide-milestone]").forEach((button) => button.addEventListener("click", () => toggleVisible(button.dataset.hideMilestone)));
    content.querySelectorAll("[data-delete-milestone]").forEach((button) => button.addEventListener("click", () => deleteMilestone(button.dataset.deleteMilestone)));
  }

  async function openForm(id) {
    const item = id ? await DataService.get("milestones", id) : null;
    await modal({
      title: item ? "Edit milestone" : "Add milestone",
      body: `<div class="field"><label>Year or range</label><input id="milestone-year" value="${escapeHtml(item?.year || "")}"></div><div class="field"><label>Title</label><input id="milestone-title" value="${escapeHtml(item?.title || "")}"></div><div class="field"><label>One-sentence statement</label><textarea id="milestone-statement">${escapeHtml(item?.statement || "")}</textarea></div><div class="field"><label>Status</label><select id="milestone-status"><option ${item?.status === "achieved" ? "selected" : ""}>achieved</option><option ${item?.status === "inprogress" ? "selected" : ""}>inprogress</option><option ${item?.status === "planned" ? "selected" : ""}>planned</option></select></div><label><input type="checkbox" id="milestone-visible" ${item?.visible !== false ? "checked" : ""}> Visible</label><div class="field"><label>Order</label><input id="milestone-order" type="number" value="${item?.order || 1}"></div>`,
      confirmLabel: "Save",
      onConfirm: async () => {
        const year = document.getElementById("milestone-year").value.trim();
        const title = document.getElementById("milestone-title").value.trim();
        const statement = document.getElementById("milestone-statement").value.trim();
        const status = document.getElementById("milestone-status").value;
        if (!year || !title || !statement) { toast("Complete year, title and statement."); return false; }
        if (!statement.endsWith(".")) { toast("The milestone statement should be one sentence ending with a period."); return false; }
        if (["inprogress", "planned"].includes(status) && /certified|achieved|completed|delivered/.test(statement.toLowerCase())) {
          toast("In-progress and planned milestones must not read as achieved.");
          return false;
        }
        const record = { year, title, statement, status, visible: document.getElementById("milestone-visible").checked, order: Number(document.getElementById("milestone-order").value) };
        if (item) await DataService.update("milestones", item.id, record);
        else await DataService.create("milestones", record);
        await Audit.log({ action: item ? "update_milestone" : "create_milestone", target: item?.id || title, note: title });
        await renderTable();
        toast("Milestone saved.");
        return true;
      }
    });
  }

  async function toggleVisible(id) {
    const item = await DataService.get("milestones", id);
    await DataService.update("milestones", id, { visible: !item.visible });
    await Audit.log({ action: "toggle_milestone_visibility", target: id, note: item.visible ? "Milestone hidden" : "Milestone shown" });
    await renderTable();
  }

  async function deleteMilestone(id) {
    const confirmed = await modal({ title: "Delete milestone", body: "<p>Delete this milestone?</p>", confirmLabel: "Delete" });
    if (!confirmed) return;
    await DataService.remove("milestones", id);
    await Audit.log({ action: "delete_milestone", target: id, note: "Milestone deleted" });
    await renderTable();
  }
}
