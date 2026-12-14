import { Auth } from "../auth.js";
import { DataService } from "../data/service.js";
import { watermark } from "../app.js";

export async function openConcierge(force = false) {
  if (!force && DataService.getChoice()) return;

  const previous = document.activeElement;
  const backdrop = document.createElement("div");
  backdrop.className = "concierge-panel";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-labelledby", "concierge-title");
  backdrop.innerHTML = `
    ${watermark("bottom-right", "320px")}
    <div class="concierge-inner">
      <p class="concierge-company">Soliman Security Services, Inc. · Cross Industry Business Protection Services</p>
      <h1 id="concierge-title" tabindex="-1">How can we help you today?</h1>
      <div class="concierge-options">
        <button type="button" data-choice="/services">
          <strong>I need security services</strong>
          <span>Request a service for your site or operation.</span>
        </button>
        <button type="button" data-choice="/careers">
          <strong>I want to work with Soliman</strong>
          <span>Explore roles and follow your application.</span>
        </button>
        <button type="button" data-choice="/">
          <strong>I will explore the website</strong>
          <span>Continue to the public site.</span>
        </button>
      </div>
      <button type="button" class="secondary concierge-skip" data-choice="/" data-skip>Skip to site</button>
    </div>
  `;
  document.body.append(backdrop);
  document.body.classList.add("modal-open");

  const close = (path) => {
    DataService.setChoice({ path, selectedAt: new Date().toISOString() });
    backdrop.remove();
    document.body.classList.remove("modal-open");
    if (previous instanceof HTMLElement) previous.focus();
    if (path === "/careers") {
      Auth.current().then((user) => {
        location.hash = `#${user?.role === "candidate" ? "/me" : "/careers"}`;
      });
    } else {
      location.hash = `#${path}`;
    }
  };

  backdrop.querySelectorAll("[data-choice]").forEach((button) => {
    button.addEventListener("click", () => close(button.dataset.choice));
  });
  backdrop.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close("/");
    if (event.key !== "Tab") return;
    const controls = [...backdrop.querySelectorAll("button")];
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  backdrop.querySelector("#concierge-title").focus();
}
