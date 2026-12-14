import { DataService } from "./data/service.js";
import { Auth } from "./auth.js";
import { AdminShell } from "./admin/shell.js";
import { renderAdminLogin } from "./admin/login.js";
import { DemoBar } from "./demo-bar.js";
import { renderHome } from "./pages/home.js";
import { renderServices } from "./pages/services.js";
import { renderAbout } from "./pages/about.js";
import { renderMilestones } from "./pages/milestones.js";
import { renderFaq } from "./pages/faq.js";
import { renderContact } from "./pages/contact.js";
import { openConcierge } from "./pages/concierge.js";
import { renderServiceApply } from "./pages/service-apply.js";
import { renderTrack } from "./pages/track.js";
import { renderAdminRequests, renderAdminRequestDetail } from "./admin/requests.js";
import { renderRegister } from "./pages/register.js";
import { renderLogin } from "./pages/login.js";
import { renderVerify, renderVerifyPending } from "./pages/verify.js";
import { renderForgot, renderReset } from "./pages/reset.js";
import { renderCareers, renderPosition } from "./pages/careers.js";
import { renderApply } from "./pages/apply.js";
import { renderPortal, renderProfile, renderDocuments, renderMailbox } from "./pages/portal.js";
import { renderRecruitment } from "./admin/recruitment.js";
import { renderAdminCandidate } from "./admin/candidate.js";
import { renderPortalDocuments } from "./pages/portal-documents.js";
import { renderCandidateOffer } from "./pages/portal-offer.js";
import { renderDashboard } from "./admin/dashboard.js";
import { renderServicesAdmin } from "./admin/services-admin.js";
import { renderPositionsAdmin } from "./admin/positions-admin.js";
import { renderMilestonesAdmin } from "./admin/milestones-admin.js";
import { renderFaqAdmin } from "./admin/faq-admin.js";
import { renderMailboxAdmin } from "./admin/mailbox-admin.js";
import { renderAuditView } from "./admin/audit-view.js";
import { renderSettings } from "./admin/settings.js";
import { mountChatbot } from "./chatbot.js";

export class Router {
  static routes = [];

  static add(pattern, handler, options = {}) {
    this.routes.push({ pattern, handler, roles: options.roles || [] });
  }

  static go(path) {
    if (!path.startsWith("#")) path = `#${path.startsWith("/") ? path : `/${path}`}`;
    if (location.hash !== path) location.hash = path;
    else this.resolve();
  }

  static async resolve() {
    const raw = location.hash.slice(1) || "/";
    const queryIndex = raw.indexOf("?");
    const pathnamePart = queryIndex < 0 ? raw : raw.slice(0, queryIndex);
    const queryPart = queryIndex < 0 ? "" : raw.slice(queryIndex + 1);
    const pathname = pathnamePart || "/";
    const query = Object.fromEntries(new URLSearchParams(queryPart));
    let matched = null;
    for (const route of this.routes) {
      const patternParts = route.pattern.split("/").filter(Boolean);
      const pathParts = pathname.split("/").filter(Boolean);
      if (patternParts.length !== pathParts.length) continue;
      const params = {};
      let isMatch = true;
      for (let index = 0; index < patternParts.length; index++) {
        if (patternParts[index].startsWith(":")) {
          try {
            params[patternParts[index].slice(1)] = decodeURIComponent(pathParts[index]);
          } catch {
            isMatch = false;
            break;
          }
        } else if (patternParts[index] !== pathParts[index]) isMatch = false;
      }
      if (isMatch) {
        matched = { route, params };
        break;
      }
    }
    if (!matched) {
      await renderLayout(() => `
        <section class="container card">
          <h1 tabindex="-1" id="page-heading">Page not found</h1>
          <p>The requested page does not exist.</p>
          <a class="button" href="#/">Go home</a>
        </section>
      `);
      document.title = "Page not found | Soliman Security Services";
      return;
    }
    if (matched.route.roles.length) {
      const allowed = await Auth.requireRole(...matched.route.roles);
      if (!allowed) {
        const current = await Auth.current();
        Router.go(current?.role === "candidate" ? "/me" : "/admin/login");
        return;
      }
    }
    await renderLayout(() => matched.route.handler({ params: matched.params, query }));
    const heading = document.querySelector("#page-heading");
    document.title = heading?.textContent ? `${heading.textContent} | Soliman Security Services` : "Soliman Security Services";
  }
}

async function renderLayout(renderMain) {
  const settings = await DataService.get("settings", "settings");
  const banner = settings?.showPrototypeBanner
    ? '<div class="prototype-banner" role="status">Prototype. Use sample data only.</div>'
    : "";
  document.getElementById("app").innerHTML = `
    ${banner}
    <a class="skip-link" href="#main-content">Skip to content</a>
    <header class="site-header" role="banner">
      <div class="header-inner">
        <a href="#/" aria-label="Soliman prototype home" data-logo><strong>Soliman Security Services</strong></a>
        <nav aria-label="Primary navigation">
          <a href="#/services">Services</a>
          <a href="#/about">About</a>
          <a href="#/milestones">Milestones</a>
          <a href="#/faq">FAQ</a>
          <a href="#/contact">Contact</a>
        </nav>
      </div>
    </header>
    <main id="main-content" tabindex="-1">${await renderMain()}</main>
    <footer class="site-footer" role="contentinfo">
      <div class="footer-inner">
        <div>
          <strong>Soliman Security Services, Inc.</strong>
          <div>Cross Industry Business Protection Services.</div>
          <small>Prototype: not for production use.</small>
        </div>
        <nav aria-label="Footer navigation" class="row">
          <a href="#/contact">Contact</a>
          <a href="#/welcome" data-change-choice>Change my choice</a>
        </nav>
      </div>
    </footer>
  `;
  document.querySelector("[data-change-choice]").addEventListener("click", (event) => {
    event.preventDefault();
    openConcierge(true);
  });
  await DemoBar.mount();
  document.querySelector("[data-logo]").addEventListener("click", (event) => {
    event.preventDefault();
    openConcierge(true);
  });
  const heading = document.querySelector("#page-heading");
  if (heading) {
    heading.focus();
  }
}

export function toast(message) {
  let region = document.querySelector(".toast-region");
  if (!region) {
    region = document.createElement("div");
    region.className = "toast-region";
    region.setAttribute("aria-live", "polite");
    region.setAttribute("aria-label", "Notifications");
    document.body.append(region);
  }
  const item = document.createElement("div");
  item.className = "toast";
  item.textContent = message;
  region.append(item);
  setTimeout(() => item.remove(), 5000);
}

export function modal({ title, body, confirmLabel = "Close", onConfirm }) {
  return new Promise((resolve) => {
    const previous = document.activeElement;
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <h2 id="modal-title">${title}</h2>
        <div class="modal-body">${body}</div>
        <div class="row">
          <button type="button" data-modal-confirm>${confirmLabel}</button>
          <button type="button" class="secondary" data-modal-close>Cancel</button>
        </div>
      </div>
    `;
    document.body.append(backdrop);
    document.body.classList.add("modal-open");
    const close = (value) => {
      backdrop.remove();
      document.body.classList.remove("modal-open");
      if (previous instanceof HTMLElement) previous.focus();
      resolve(value);
    };
    backdrop.querySelector("[data-modal-confirm]").addEventListener("click", async () => {
      const confirmed = onConfirm ? await onConfirm() : true;
      if (confirmed !== false) close(true);
    });
    backdrop.querySelector("[data-modal-close]").addEventListener("click", () => close(false));
    backdrop.addEventListener("keydown", (event) => {
      if (event.key === "Escape") close(false);
      if (event.key !== "Tab") return;
      const focusable = [...backdrop.querySelectorAll("button, a, input, select, textarea")];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    backdrop.querySelector("[data-modal-confirm]").focus();
  });
}

export function watermark(position = "bottom-right", size = "240px") {
  return `<img class="watermark" src="./assets/logo.svg" alt="" aria-hidden="true" style="width:${size};${position === "bottom-right" ? "right:24px;bottom:24px;" : position === "top-right" ? "right:24px;top:24px;" : "left:24px;bottom:24px;"}">`;
}

window.addEventListener("sssi:storage-error", (event) => toast(event.detail));
window.addEventListener("sssi:session-warning", () => toast("Your session expires in one minute."));
window.addEventListener("sssi:session-expired", () => toast("Your session expired. Please sign in again."));

Router.add("/", renderHome);
Router.add("/welcome", async () => {
  await openConcierge(true);
  return '<section class="container"><h1 id="page-heading" class="visually-hidden" tabindex="-1">Welcome</h1></section>';
});
Router.add("/services", renderServices);
Router.add("/services/apply/:serviceId", renderServiceApply);
Router.add("/track", renderTrack);
Router.add("/about", renderAbout);
Router.add("/milestones", renderMilestones);
Router.add("/faq", renderFaq);
Router.add("/contact", renderContact);
Router.add("/careers", async () => {
  return renderCareers();
});
Router.add("/register", renderRegister);
Router.add("/login", renderLogin);
Router.add("/verify/:userId", renderVerify);
Router.add("/verify-pending", renderVerifyPending);
Router.add("/forgot", renderForgot);
Router.add("/reset/:userId", renderReset);
Router.add("/careers/:positionId/apply", renderApply);
Router.add("/careers/:positionId", renderPosition);
Router.add("/me/profile", renderProfile, { roles: ["candidate"] });
Router.add("/me/documents", renderDocuments, { roles: ["candidate"] });
Router.add("/me/mailbox", renderMailbox, { roles: ["candidate"] });

Router.add("/admin/login", renderAdminLogin);
Router.add("/admin/requests", renderAdminRequests, { roles: ["admin", "ops"] });
Router.add("/admin/requests/:id", renderAdminRequestDetail, { roles: ["admin", "ops"] });
Router.add("/admin/recruitment", renderRecruitment, { roles: ["admin", "hr"] });
Router.add("/admin/recruitment/:applicationId", renderAdminCandidate, { roles: ["admin", "hr"] });
Router.add("/admin", renderDashboard, { roles: ["admin", "hr", "ops"] });
Router.add("/admin/services", renderServicesAdmin, { roles: ["admin", "ops"] });
Router.add("/admin/positions", renderPositionsAdmin, { roles: ["admin", "hr"] });
Router.add("/admin/milestones", renderMilestonesAdmin, { roles: ["admin"] });
Router.add("/admin/faq", renderFaqAdmin, { roles: ["admin"] });
Router.add("/admin/mailbox", renderMailboxAdmin, { roles: ["admin", "hr"] });
Router.add("/admin/audit", renderAuditView, { roles: ["admin"] });
Router.add("/admin/settings", renderSettings, { roles: ["admin"] });
Router.add("/admin/:section", async ({ params }) => AdminShell.route(params.section), { roles: ["admin", "hr", "ops"] });
Router.add("/me", renderPortal, { roles: ["candidate"] });

window.addEventListener("hashchange", () => Router.resolve());
window.addEventListener("storage", (event) => {
  if (event.key === "sssi.v1.db") Router.resolve();
});

async function boot() {
  await DataService.init();
  await Router.resolve();
  await mountChatbot();
  if (!DataService.getChoice()) await openConcierge();
}

boot();
