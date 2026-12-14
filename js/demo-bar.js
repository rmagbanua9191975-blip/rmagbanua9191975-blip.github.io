import { Auth } from "./auth.js";
import { DataService } from "./data/service.js";
import { Audit } from "./audit.js";

export class DemoBar {
  static async mount() {
    const settings = await DataService.get("settings", "settings");
    document.querySelector(".demo-bar")?.remove();
    if (!settings?.showPrototypeBanner) return;

    const bar = document.createElement("aside");
    bar.className = "demo-bar";
    bar.setAttribute("aria-label", "Demo control bar");
    bar.innerHTML = `
      <div class="demo-bar-header">
        <strong>Demo Controls</strong>
        <button type="button" class="secondary" data-demo-collapse aria-expanded="true">Collapse</button>
      </div>
      <div class="demo-bar-body">
        <label for="demo-persona">Persona</label>
        <select id="demo-persona">
          <option value="visitor">Visitor</option>
          <option value="candidate1@demo.local">Candidate 1</option>
          <option value="candidate2@demo.local">Candidate 2</option>
          <option value="candidate3@demo.local">Candidate 3</option>
          <option value="candidate4@demo.local">Candidate 4</option>
          <option value="candidate5@demo.local">Candidate 5</option>
          <option value="candidate6@demo.local">Candidate 6</option>
          <option value="admin@demo.local">Admin</option>
          <option value="hr@demo.local">HR</option>
          <option value="ops@demo.local">Ops</option>
        </select>
        <p><strong>Demo password:</strong> Password1!</p>
        <div class="demo-bar-actions">
          <button type="button" data-demo-reset>Reset</button>
          <button type="button" data-demo-export>Export</button>
          <button type="button" data-demo-import>Import</button>
        </div>
        <input class="visually-hidden" type="file" accept="application/json" data-demo-file>
      </div>
    `;
    document.body.append(bar);

    bar.querySelector("[data-demo-collapse]").addEventListener("click", (event) => {
      bar.classList.toggle("collapsed");
      const collapsed = bar.classList.contains("collapsed");
      event.currentTarget.textContent = collapsed ? "Expand" : "Collapse";
      event.currentTarget.setAttribute("aria-expanded", String(!collapsed));
    });

    bar.querySelector("#demo-persona").addEventListener("change", async (event) => {
      Auth.logout();
      if (event.target.value === "visitor") {
        await Audit.log({ action: "demo_switch_persona", target: "visitor", note: "Demo persona switch" });
        location.hash = "#/";
        return;
      }
      try {
        const user = await Auth.login(event.target.value, "Password1!");
        await Audit.log({ action: "demo_switch_persona", target: user.id, note: `Switched to ${user.role}` });
        location.hash = ["admin", "hr", "ops"].includes(user.role) ? "#/admin" : "#/me";
      } catch (error) {
        window.dispatchEvent(new CustomEvent("sssi:storage-error", { detail: error.message }));
      }
    });

    bar.querySelector("[data-demo-reset]").addEventListener("click", async () => {
      await DataService.reset();
      await Audit.log({ action: "reset_demo_data", target: "all", note: "Seed data restored" });
      location.hash = "#/";
      location.reload();
    });

    bar.querySelector("[data-demo-export]").addEventListener("click", async () => {
      const json = await DataService.exportAll();
      const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "soliman-demo-export.json";
      link.click();
      URL.revokeObjectURL(url);
      await Audit.log({ action: "export_demo_data", target: "all", note: "Demo export downloaded" });
    });

    const fileInput = bar.querySelector("[data-demo-file]");
    bar.querySelector("[data-demo-import]").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        await DataService.importAll(await file.text());
        await Audit.log({ action: "import_demo_data", target: "all", note: "Demo import completed" });
        location.reload();
      } catch (error) {
        window.dispatchEvent(new CustomEvent("sssi:storage-error", { detail: error.message }));
      }
    });
  }
}
