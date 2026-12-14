import { DataService } from "../data/service.js";
import { Auth } from "../auth.js";
import { Audit } from "../audit.js";
import { move } from "../pipeline.js";
import { toast } from "../app.js";

export async function renderAdminOffer(applicationId) {
  const application = await DataService.get("applications", applicationId);
  const position = await DataService.get("positions", application.positionId);
  setTimeout(() => bindOfferBuilder(applicationId), 0);
  return `
    <section class="card"><h2>Offer and onboarding</h2>
      ${application.stage === "final_review" ? `
        <div class="field"><label>Position</label><input value="${escapeHtml(position.title)}" readonly></div>
        <div class="field"><label for="offer-start">Start date</label><input id="offer-start" type="date" required></div>
        <div class="field"><label for="offer-compensation">Compensation</label><input id="offer-compensation" required></div>
        <div class="field"><label for="offer-terms">Terms summary</label><textarea id="offer-terms" required></textarea></div>
        <div class="field"><label for="offer-deadline">Response deadline</label><input id="offer-deadline" type="date" required></div>
        <button type="button" id="issue-offer">Issue offer</button>
      ` : application.stage === "offer_issued" ? "<p>Offer issued. Awaiting the candidate response.</p>" : application.stage === "offer_accepted" || application.stage === "onboarding" || application.stage === "hired" ? renderOnboarding(application) : "<p>Offer is not available at this stage.</p>"}
    </section>
  `;
}

function renderOnboarding(application) {
  const items = ["Uniform and equipment issue", "Orientation", "Training schedule", "Contract signing", "Payroll set-up"];
  return `
    <h3>Onboarding checklist</h3>
    ${items.map((item) => `<label><input type="checkbox" data-onboarding-item="${escapeHtml(item)}" ${application.onboarding?.includes(item) ? "checked" : ""} ${application.stage === "hired" ? "disabled" : ""}> ${escapeHtml(item)}</label>`).join("")}
    ${application.stage !== "hired" ? '<button type="button" id="save-onboarding" class="secondary">Save checklist</button><button type="button" id="start-onboarding">Start onboarding</button><button type="button" id="mark-hired">Mark as hired</button>' : '<p><strong>Welcome to Soliman.</strong></p>'}
  `;
}

function bindOfferBuilder(applicationId) {
  document.getElementById("issue-offer")?.addEventListener("click", async () => {
    const startDate = document.getElementById("offer-start").value;
    const compensation = document.getElementById("offer-compensation").value.trim();
    const terms = document.getElementById("offer-terms").value.trim();
    const deadline = document.getElementById("offer-deadline").value;
    if (!startDate || !compensation || !terms || !deadline) { toast("Complete all offer fields."); return; }
    const application = await DataService.get("applications", applicationId);
    await DataService.update("applications", applicationId, {
      offer: { startDate, compensation, terms, deadline }
    });
    const updated = await DataService.get("applications", applicationId);
    const actor = await Auth.current();
    await move(applicationId, "offer_issued", { note: "Offer issued", by: actor?.id || "system" });
    await Audit.log({ action: "issue_job_offer", target: applicationId, note: `Start date ${startDate}` });
    toast("Offer issued.");
    location.reload();
  });
  document.getElementById("save-onboarding")?.addEventListener("click", () => saveOnboarding(applicationId));
  document.getElementById("start-onboarding")?.addEventListener("click", () => startOnboarding(applicationId));
  document.getElementById("mark-hired")?.addEventListener("click", () => markHired(applicationId));
}

async function saveOnboarding(applicationId) {
  const onboarding = [...document.querySelectorAll("[data-onboarding-item]:checked")].map((input) => input.dataset.onboardingItem);
  await DataService.update("applications", applicationId, { onboarding });
  await Audit.log({ action: "update_onboarding_checklist", target: applicationId, note: `${onboarding.length} items complete` });
  toast("Onboarding checklist saved.");
}

async function startOnboarding(applicationId) {
  await saveOnboarding(applicationId);
  const application = await DataService.get("applications", applicationId);
  if (application.stage !== "offer_accepted") { toast("Onboarding can start only after offer acceptance."); return; }
  const actor = await Auth.current();
  await move(applicationId, "onboarding", { note: "Onboarding started", by: actor?.id || "system" });
  toast("Onboarding started.");
  location.reload();
}

async function markHired(applicationId) {
  const onboarding = [...document.querySelectorAll("[data-onboarding-item]:checked")].map((input) => input.dataset.onboardingItem);
  const total = 5;
  if (onboarding.length !== total) { toast("Complete every onboarding checklist item before hiring."); return; }
  await DataService.update("applications", applicationId, { onboarding });
  const actor = await Auth.current();
  await move(applicationId, "hired", { note: "Onboarding complete", by: actor?.id || "system" });
  await Audit.log({ action: "hire_candidate", target: applicationId, note: "All onboarding items complete" });
  toast("Candidate hired.");
  location.reload();
}
