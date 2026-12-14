import { Auth } from "../auth.js";
import { Audit } from "../audit.js";

const allItems = [
  ["dashboard", "Dashboard", ["admin", "hr", "ops"]],
  ["service-requests", "Service Requests", ["admin", "hr", "ops"]],
  ["recruitment", "Recruitment", ["admin", "hr"]],
  ["services", "Services", ["admin", "ops"]],
  ["positions", "Positions", ["admin", "hr"]],
  ["milestones", "Milestones", ["admin"]],
  ["faq", "FAQ and Chatbot", ["admin"]],
  ["mailbox", "Mailbox", ["admin", "hr"]],
  ["audit", "Audit Log", ["admin"]],
  ["settings", "Settings", ["admin"]]
];

export class AdminShell {
  static async route(section) {
    const user = await Auth.current();
    if (section === "recruitment") {
      const { renderRecruitment } = await import("./recruitment.js");
      return renderRecruitment();
    }
    if (section === "service-requests") {
      const { renderAdminRequests } = await import("./requests.js");
      return renderAdminRequests();
    }
    const title = allItems.find((item) => item[0] === section)?.[1] || "Admin";
    return this._layout(title, `<section class="card"><h1 id="page-heading" tabindex="-1">${title}</h1><p>No management view is configured for this section.</p></section>`);
  }

  static async dashboard() {
    const user = await Auth.current();
    await Audit.log({ action: "view_admin_dashboard", target: "admin-dashboard", note: "Foundation route" });
    return this._layout("Dashboard", `<section class="card"><h1 id="page-heading" tabindex="-1">Dashboard</h1><p>Signed in as ${user?.name || "demo user"}.</p></section>`);
  }

  static async _layout(title, content) {
    const user = await Auth.current();
    const items = allItems.filter((item) => item[2].includes(user?.role));
    return `
      <section class="container admin-shell">
        <aside class="admin-sidebar" aria-label="Admin sections">
          <strong>Admin</strong>
          <ul>${items.map((item) => `<li><a href="#/admin/${item[0]}">${item[1]}</a></li>`).join("")}</ul>
        </aside>
        <div class="admin-content">${content}</div>
      </section>
    `;
  }
}
