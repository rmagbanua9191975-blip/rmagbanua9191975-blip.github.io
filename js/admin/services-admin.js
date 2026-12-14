import { DataService } from "../data/service.js";
import { Auth } from "../auth.js";
import { Audit } from "../audit.js";
import { modal, toast } from "../app.js";
import { AdminShell } from "./shell.js";
import { renderQuestionBuilder } from "./question-builder.js";

export async function renderServicesAdmin() {
  setTimeout(bindServicesAdmin, 0);
  return AdminShell._layout("Services", '<section><h1 id="page-heading" tabindex="-1">Services</h1><div id="services-admin-content"></div></section>');
}

async function bindServicesAdmin() {
  await renderTable();
  async function renderTable() {
    const services = (await DataService.all("services")).sort((a, b) => (a.order || 0) - (b.order || 0));
    const requests = await DataService.all("requests");
    const content = document.getElementById("services-admin-content");
    content.innerHTML = `<button type="button" id="add-service">Add service</button><div class="table-wrap"><table><thead><tr><th>Name</th><th>Group</th><th>Active</th><th>Order</th><th>Requests</th><th>Actions</th></tr></thead><tbody>${services.map((service) => `
      <tr><td>${escapeHtml(service.name)}</td><td>${escapeHtml(service.group)}</td><td>${service.active ? "Yes" : "No"}</td><td>${service.order}</td><td>${requests.filter((request) => request.serviceIds?.includes(service.id)).length}</td>
      <td><button type="button" class="secondary" data-edit-service="${service.id}">Edit</button><button type="button" class="secondary" data-toggle-service="${service.id}">${service.active ? "Deactivate" : "Activate"}</button><button type="button" class="secondary" data-up-service="${service.id}" ${service === services[0] ? "disabled" : ""}>Up</button><button type="button" class="secondary" data-down-service="${service.id}" ${service === services.at(-1) ? "disabled" : ""}>Down</button><button type="button" class="secondary" data-delete-service="${service.id}">Delete</button></td></tr>
    `).join("")}</tbody></table></div>`;
    document.getElementById("add-service").addEventListener("click", () => openForm());
    content.querySelectorAll("[data-edit-service]").forEach((button) => button.addEventListener("click", () => openForm(button.dataset.editService)));
    content.querySelectorAll("[data-toggle-service]").forEach((button) => button.addEventListener("click", () => toggleService(button.dataset.toggleService)));
    content.querySelectorAll("[data-up-service]").forEach((button) => button.addEventListener("click", () => reorder(button.dataset.upService, -1)));
    content.querySelectorAll("[data-down-service]").forEach((button) => button.addEventListener("click", () => reorder(button.dataset.downService, 1)));
    content.querySelectorAll("[data-delete-service]").forEach((button) => button.addEventListener("click", () => deleteService(button.dataset.deleteService)));
  }

  async function openForm(id) {
    const service = id ? await DataService.get("services", id) : null;
    const services = await DataService.all("services");
    const groups = [...new Set(services.map((item) => item.group))];
    const originalQuestions = service?.questions || [];
    setTimeout(() => {
      const questionContainer = document.getElementById("service-question-builder");
      if (questionContainer) renderQuestionBuilder(questionContainer, originalQuestions);
    }, 0);
    const confirmed = await modal({
      title: service ? "Edit service" : "Add service",
      body: `<div class="field"><label for="service-name">Name</label><input id="service-name" value="${escapeHtml(service?.name || "")}" required></div>
        <div class="field"><label for="service-group">Group</label><input id="service-group" list="service-groups" value="${escapeHtml(service?.group || "")}" required><datalist id="service-groups">${groups.map((group) => `<option>${escapeHtml(group)}</option>`).join("")}</datalist></div>
        <div class="field"><label for="service-description">Description</label><textarea id="service-description" required>${escapeHtml(service?.description || "")}</textarea></div>
        <label><input type="checkbox" id="service-active" ${service?.active !== false ? "checked" : ""}> Active</label>
        <div class="field"><label for="service-order">Display order</label><input id="service-order" type="number" min="1" value="${service?.order || services.length + 1}"></div>
        <h3>Intake questions</h3><div id="service-question-builder"></div>`,
      confirmLabel: "Save",
      onConfirm: async () => {
        const name = document.getElementById("service-name")?.value.trim();
        const group = document.getElementById("service-group")?.value.trim();
        const description = document.getElementById("service-description")?.value.trim();
        const questionContainer = document.getElementById("service-question-builder");
        const questionsError = questionContainer?.validateQuestions();
        if (!name || !group || !description) { toast("Complete the service name, group and description."); return false; }
        if (questionsError) { toast(questionsError); return false; }
        const record = {
          name,
          group,
          description,
          active: document.getElementById("service-active").checked,
          order: Number(document.getElementById("service-order").value),
          questions: questionContainer.readQuestions(),
          attachments: service?.attachments || []
        };
        if (service) await DataService.update("services", service.id, record);
        else await DataService.create("services", record);
        await Audit.log({ action: service ? "update_service" : "create_service", target: service?.id || name, note: name });
        await renderTable();
        toast("Service saved.");
        return true;
      }
    });
  }

  async function toggleService(id) {
    const service = await DataService.get("services", id);
    await DataService.update("services", id, { active: !service.active });
    await Audit.log({ action: "toggle_service", target: id, note: service.active ? "Service deactivated" : "Service activated" });
    toast("Service updated.");
    await renderTable();
  }

  async function reorder(id, direction) {
    const services = (await DataService.all("services")).sort((a, b) => (a.order || 0) - (b.order || 0));
    const index = services.findIndex((item) => item.id === id);
    const target = index + direction;
    if (target < 0 || target >= services.length) return;
    [services[index].order, services[target].order] = [services[target].order, services[index].order];
    await DataService.update("services", services[index].id, { order: services[index].order });
    await DataService.update("services", services[target].id, { order: services[target].order });
    await Audit.log({ action: "reorder_services", target: id, note: `Moved ${direction > 0 ? "down" : "up"}` });
    await renderTable();
  }

  async function deleteService(id) {
    const requests = await DataService.all("requests");
    if (requests.some((request) => request.serviceIds?.includes(id))) {
      await toggleService(id);
      toast("Service referenced by requests. It was deactivated instead.");
      return;
    }
    const confirmed = await modal({ title: "Delete service", body: "<p>Delete this service?</p>", confirmLabel: "Delete" });
    if (!confirmed) return;
    await DataService.remove("services", id);
    await Audit.log({ action: "delete_service", target: id, note: "Service deleted" });
    await renderTable();
  }
}
