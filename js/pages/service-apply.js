import { DataService } from "../data/service.js";
import { Auth } from "../auth.js";
import { Mail } from "../mail.js";
import { Audit } from "../audit.js";
import { modal, toast } from "../app.js";
import { renderQuestions, readAnswers } from "./form-utils.js";

const DRAFT_KEY = "draft.service-request";

export async function renderServiceApply({ params }) {
  const services = (await DataService.all("services"))
    .filter((service) => service.active)
    .sort((a, b) => a.order - b.order);
  const preselected = params.serviceId;
  const saved = DataService.getDraft(DRAFT_KEY) || {};
  const state = {
    step: 1,
    serviceIds: saved.serviceIds?.length ? saved.serviceIds : [preselected],
    organization: saved.organization || {},
    site: saved.site || {},
    requirements: saved.requirements || {},
    consent: false
  };

  setTimeout(bindForm, 0);

  return `
    <section class="container public-section">
      <h1 id="page-heading" tabindex="-1">Request security services</h1>
      <ol class="step-indicator" aria-label="Application progress">
        ${["Select services", "Organization", "Site details", "Requirements", "Review"].map((label, index) =>
          `<li data-step-indicator="${index + 1}" class="${index === 0 ? "active" : ""}"><span class="visually-hidden">Step ${index + 1}: </span>${label}</li>`
        ).join("")}
      </ol>
      <form id="service-request-form" novalidate>
        <div data-request-step="1">
          <h2>Select services</h2>
          <div class="stack">${services.map((service) => `
            <label class="card">
              <input type="checkbox" name="serviceId" value="${service.id}" ${state.serviceIds.includes(service.id) ? "checked" : ""}>
              <strong>${service.name}</strong>
              <span>${service.description}</span>
            </label>
          `).join("")}</div>
          <div class="error-text" id="services-error" hidden></div>
        </div>
        <div data-request-step="2" hidden>
          ${fields([
            ["company", "Company name", "text", state.organization.company, true],
            ["industry", "Industry", "select", state.organization.industry, true, ["Diplomatic and international organizations", "Education", "Logistics and manufacturing", "Pharma and power", "BPO", "Other"]],
            ["contact", "Contact person", "text", state.organization.contact, true],
            ["position", "Position", "text", state.organization.position, false],
            ["email", "Email", "email", state.organization.email, true],
            ["phone", "Phone", "tel", state.organization.phone, true]
          ])}
        </div>
        <div data-request-step="3" hidden>
          ${fields([
            ["siteName", "Site name", "text", state.site.siteName, true],
            ["address", "Address", "text", state.site.address, true],
            ["numberOfSites", "Number of sites", "number", state.site.numberOfSites, true],
            ["siteType", "Site type", "text", state.site.siteType, true],
            ["operatingHours", "Operating hours", "select", state.site.operatingHours, true, ["Business hours", "Extended", "24/7"]],
            ["coverageStart", "Coverage start date", "date", state.site.coverageStart, true],
            ["memberRequirement", "Estimated Security Force Member requirement", "number", state.site.memberRequirement, true]
          ])}
        </div>
        <div data-request-step="4" hidden>
          <div id="dynamic-service-questions"></div>
          ${fields([
            ["knownRisks", "Known risks or incidents", "textarea", state.requirements.knownRisks, false],
            ["currentArrangements", "Current arrangements", "textarea", state.requirements.currentArrangements, false]
          ])}
          <div class="field">
            <label for="requirement-attachments">Optional attachments (PDF, JPG, PNG, up to 5 MB)</label>
            <input id="requirement-attachments" type="file" accept=".pdf,.jpg,.jpeg,.png" multiple>
          </div>
        </div>
        <div data-request-step="5" hidden>
          <div id="request-review"></div>
          <label class="field">
            <span>I authorize Soliman Security Services, Inc. to use the submitted information for this service request.</span>
            <input type="checkbox" id="privacy-consent" required>
          </label>
          <div class="error-text" id="consent-error" hidden></div>
        </div>
        <div class="row">
          <button type="button" class="secondary" id="request-back" hidden>Back</button>
          <button type="button" id="request-next">Next</button>
          <button type="submit" id="request-submit" hidden>Submit request</button>
        </div>
      </form>
    </section>
  `;

  function bindForm() {
    const form = document.getElementById("service-request-form");
    if (!form) return;
    const back = form.querySelector("#request-back");
    const next = form.querySelector("#request-next");
    const submit = form.querySelector("#request-submit");

    form.addEventListener("input", saveDraft);
    form.addEventListener("change", () => {
      saveDraft();
      if (state.step === 4) renderDynamicQuestions();
    });
    back.addEventListener("click", () => moveStep(state.step - 1));
    next.addEventListener("click", () => {
      if (validateStep(state.step)) moveStep(state.step + 1);
    });
    form.addEventListener("submit", submitRequest);
    renderDynamicQuestions();

    function saveDraft() {
      state.serviceIds = [...form.querySelectorAll('input[name="serviceId"]:checked')].map((input) => input.value);
      for (const name of ["company", "industry", "contact", "position", "email", "phone"]) {
        const input = form.elements[name];
        if (input) state.organization[name] = input.value;
      }
      for (const name of ["siteName", "address", "numberOfSites", "siteType", "operatingHours", "coverageStart", "memberRequirement"]) {
        const input = form.elements[name];
        if (input) state.site[name] = input.value;
      }
      for (const name of ["knownRisks", "currentArrangements"]) {
        const input = form.elements[name];
        if (input) state.requirements[name] = input.value;
      }
      DataService.setDraft(DRAFT_KEY, {
        serviceIds: state.serviceIds,
        organization: state.organization,
        site: state.site,
        requirements: state.requirements
      });
    }

    function moveStep(step) {
      state.step = Math.max(1, Math.min(5, step));
      form.querySelectorAll("[data-request-step]").forEach((panel) => {
        panel.hidden = Number(panel.dataset.requestStep) !== state.step;
      });
      form.querySelectorAll("[data-step-indicator]").forEach((item) => {
        item.classList.toggle("active", Number(item.dataset.stepIndicator) === state.step);
      });
      back.hidden = state.step === 1;
      next.hidden = state.step === 5;
      submit.hidden = state.step !== 5;
      if (state.step === 4) renderDynamicQuestions();
      if (state.step === 5) renderReview();
      form.querySelector(`[data-request-step="${state.step}"]`)?.querySelector("h2, input, select, textarea")?.focus();
      saveDraft();
    }

    function validateStep(step) {
      clearErrors(form);
      if (step === 1) {
        state.serviceIds = [...form.querySelectorAll('input[name="serviceId"]:checked')].map((input) => input.value);
        if (!state.serviceIds.length) {
          showError("services-error", "Select at least one service.");
          return false;
        }
      }
      if (step === 2 || step === 3) {
        const panel = form.querySelector(`[data-request-step="${step}"]`);
        let valid = true;
        panel.querySelectorAll("[required]").forEach((input) => {
          if (!input.value.trim()) {
            valid = false;
            showFieldError(input, "This field is required.");
          }
        });
        const email = form.elements.email;
        if (email?.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
          valid = false;
          showFieldError(email, "Enter a valid email, for example name@company.com.");
        }
        if (!valid) return false;
      }
      if (step === 4) {
        return true;
      }
      return true;
    }

    async function renderDynamicQuestions() {
      const container = document.getElementById("dynamic-service-questions");
      if (!container) return;
      const selected = await Promise.all(state.serviceIds.map((id) => DataService.get("services", id)));
      const questions = [];
      for (const service of selected.filter(Boolean)) {
        for (const question of service.questions || []) {
          questions.push({ ...question, id: `${service.id}-${question.id}`, label: `${service.name}: ${question.label}` });
        }
      }
      renderQuestions(container, questions, state.requirements.dynamicAnswers || {});
    }

    function renderReview() {
      const selectedNames = services.filter((service) => state.serviceIds.includes(service.id)).map((service) => service.name);
      document.getElementById("request-review").innerHTML = `
        <article class="card">
          <h2>Review</h2>
          <h3>Services</h3><p>${selectedNames.join(", ")}</p>
          <h3>Organization</h3><p>${escapeHtml(state.organization.company)} · ${escapeHtml(state.organization.industry)}<br>${escapeHtml(state.organization.contact)}${state.organization.position ? ` · ${escapeHtml(state.organization.position)}` : ""}<br>${escapeHtml(state.organization.email)} · ${escapeHtml(state.organization.phone)}</p>
          <h3>Site</h3><p>${escapeHtml(state.site.siteName)} · ${escapeHtml(state.site.address)}<br>${escapeHtml(state.site.numberOfSites)} sites · ${escapeHtml(state.site.operatingHours)} · ${escapeHtml(state.site.coverageStart)}</p>
          <button type="button" class="secondary" data-edit-step="1">Edit services</button>
          <button type="button" class="secondary" data-edit-step="2">Edit organization</button>
          <button type="button" class="secondary" data-edit-step="3">Edit site</button>
          <button type="button" class="secondary" data-edit-step="4">Edit requirements</button>
        </article>
      `;
      document.querySelectorAll("[data-edit-step]").forEach((button) => button.addEventListener("click", () => moveStep(Number(button.dataset.editStep))));
    }

    async function submitRequest(event) {
      event.preventDefault();
      saveDraft();
      const consent = document.getElementById("privacy-consent");
      if (!consent.checked) {
        showError("consent-error", "Please provide your consent before submitting.");
        consent.focus();
        return;
      }
      const attachmentInput = document.getElementById("requirement-attachments");
      const attachments = [];
      if (attachmentInput.files.length) {
        try {
          for (const file of attachmentInput.files) attachments.push(await DataService.putFile(file, { name: file.name }));
        } catch (error) {
          toast(error.message);
          return;
        }
      }
      const dynamicContainer = document.getElementById("dynamic-service-questions");
      let dynamicAnswers = {};
      if (dynamicContainer) {
        const result = await readAnswers(dynamicContainer);
        if (!result.valid) return;
        dynamicAnswers = result.answers;
      }
      const ref = await DataService.nextRef();
      const request = await DataService.create("requests", {
        ref,
        serviceIds: state.serviceIds,
        organization: state.organization,
        site: state.site,
        answers: { knownRisks: state.requirements.knownRisks, currentArrangements: state.requirements.currentArrangements, dynamicAnswers, attachments },
        status: "submitted",
        history: [{ status: "submitted", at: new Date().toISOString(), note: "Request submitted" }],
        notes: [],
        submittedAt: new Date().toISOString()
      });
      await Mail.send("request_received", { toEmail: state.organization.email, vars: { ref } });
      await Audit.log({ action: "submit_service_request", target: request.id, note: `Reference ${ref}` });
      DataService.removeDraft(DRAFT_KEY);
      const settings = (await DataService.all("settings"))[0] || {};
      form.closest("section").innerHTML = `
        <h1 id="page-heading" tabindex="-1">Request received</h1>
        <p>Request received. Your reference number is ${ref}. Use it to track your request.</p>
        <p>Review period: ${escapeHtml(settings.reviewPeriodText || "To be confirmed.")}</p>
        <a class="button" href="#/track?ref=${encodeURIComponent(ref)}">Track this request</a>
      `;
      document.querySelector("#page-heading")?.focus();
    }
  }
}

function fields(definitions) {
  return definitions.map(([name, label, type, value = "", required, options]) => `
    <div class="field">
      <label for="${name}">${label}${required ? " (required)" : ""}</label>
      ${type === "textarea"
        ? `<textarea id="${name}" name="${name}" ${required ? "required" : ""}>${escapeHtml(value)}</textarea>`
        : type === "select"
          ? `<select id="${name}" name="${name}" ${required ? "required" : ""}><option value="">Select...</option>${options.map((option) => `<option ${value === option ? "selected" : ""}>${escapeHtml(option)}</option>`).join("")}</select>`
          : `<input id="${name}" name="${name}" type="${type}" value="${escapeHtml(value)}" ${required ? "required" : ""}>`}
      <div class="error-text" id="${name}-error" hidden></div>
    </div>
  `).join("");
}

function clearErrors(form) {
  form.querySelectorAll(".error-text").forEach((error) => { error.hidden = true; });
  form.querySelectorAll("[aria-invalid]").forEach((input) => input.removeAttribute("aria-invalid"));
}

function showError(id, message) {
  const error = document.getElementById(id);
  if (error) {
    error.textContent = message;
    error.hidden = false;
  }
}

function showFieldError(input, message) {
  input.setAttribute("aria-invalid", "true");
  const error = document.getElementById(`${input.name}-error`);
  if (error) {
    error.textContent = message;
    error.hidden = false;
  }
  input.focus();
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
