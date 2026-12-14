import { Auth } from "./auth.js";
import { DataService } from "./data/service.js";

export class Audit {
  static async log({ action, target, note = "" }) {
    const actor = await Auth.current();
    return DataService.create("audit", {
      actor: actor?.id || "system",
      role: actor?.role || "system",
      action,
      target,
      at: new Date().toISOString(),
      note
    });
  }

  static async list(filters = {}) {
    let entries = await DataService.all("audit");
    if (filters.action) entries = entries.filter((entry) => entry.action === filters.action);
    if (filters.role) entries = entries.filter((entry) => entry.role === filters.role);
    if (filters.actor) entries = entries.filter((entry) => entry.actor === filters.actor);
    if (filters.target) entries = entries.filter((entry) => entry.target === filters.target);
    return entries.sort((a, b) => b.at.localeCompare(a.at));
  }
}
