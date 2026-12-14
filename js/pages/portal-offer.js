import { Auth } from "../auth.js";
import { DataService } from "../data/service.js";
import { Audit } from "../audit.js";
import { move } from "../pipeline.js";
import { toast } from "../app.js";

export function renderCandidateOffer(application) {
  if (!["documents_review", "background_checks", "final_review", "offer_issued", "offer_accepted", "offer_declined", "onboarding", "hired"].includes(application.stage)) return "";
  if (application.stage === "documents_review" || application.stage === "background_checks" || application.stage === "final_review") {
    if (!application.consentSignedAt && (application.stage === "documents_review" || application.stage === "background_checks")) {
      setTimeout(bindConsent, 0);
      return `
        <section class="card">
          <h2>Pre-employment consent</h2>
          <p>I authorize Soliman Security Services, Inc. to verify the information and documents I submitted for employment purposes.</p>
          <label for="consent-full-name">Type your full name</label>
          <input id="consent-full-name" value="">
          <label><input type="checkbox" id="consent-checkbox"> I give consent</label>
          <button type="button" id="sign-consent">Sign</button>
        </section>
      `;
    }
  }
  if (application.stage === "offer_issued") {
    setTimeout(bindOffer, 0);
    return `
      <section class="card">
        <h2>Job offer</h2>
        <p><strong>Start date:</strong> ${escapeHtml(application.offer.startDate)}</p>
        <p><strong>Terms:</strong> ${escapeHtml(application.offer.terms)}</p>
        <p><strong>Response deadline:</strong> ${escapeHtml(application.offer.deadline)}</p>
        <label for="offer-full-name">Type your full name</label><input id="offer-full-name">
        <label><input type="checkbox" id="offer-confirmation"> Confirm your response</label>
        <div class="row"><button type="button" id="accept-offer">Accept</button><button type="button" class="secondary" id="decline-offer">Decline</button></div>
        <label for="decline-offer-reason">Optional decline reason</label><textarea id="decline-offer-reason"></textarea>
      </section>
    `;
  }
  if (application.stage === "offer_accepted") return '<section class="card"><h2>Offer accepted</h2><p>Onboarding instructions will follow.</p></section>';
  if (application.stage === "offer_declined") return '<section class="card"><h2>Offer declined</h2><p>No further action is required.</p></section>';
  if (application.stage === "onboarding" || application.stage === "hired") return renderOnboarding(application);
  return "";
}

async function renderConsent(application) {
  return;
}

function bindConsent() {
  const button = document.getElementById("sign-consent");
  if (!button) return;
  button.addEventListener("click", async () => {
    const applications = await DataService.all("applications");
    const application = applications.find((item) => item.stage === "documents_review" || item.stage === "background_checks");
    if (!application) return;
    const profile = await DataService.find("profiles", (item) => item.userId === application.userId);
    const typed = document.getElementById("consent-full-name").value.trim();
    const expected = profile?.personal?.name || "";
    if (!document.getElementById("consent-checkbox").checked) {
      toast("Confirm your consent.");
      return;
    }
    if (!expected || typed.toLowerCase() !== expected.toLowerCase()) {
      toast("Type your full name exactly as shown in your profile.");
      return;
    }
    await DataService.update("applications", application.id, {
      consentSignedAt: new Date().toISOString(),
      consentFullName: typed
    });
    const updated = await DataService.get("applications", application.id);
    const position = await DataService.get("positions", updated.positionId);
    for (const type of position?.requiredChecks || []) {
      const existing = (await DataService.all("checks")).find((item) => item.applicationId === application.id && item.type === type);
      if (!existing) {
        await DataService.create("checks", { applicationId: application.id, type, status: "pending", date: null, reviewer: "", notes: "" });
      }
    }
    const actor = await Auth.current();
    if (application.stage === "documents_review") {
      const documents = (await DataService.all("documents")).filter((item) => item.applicationId === application.id);
      if (documents.length && documents.every((item) => item.status === "verified")) {
        await move(application.id, "background_checks", { note: "Candidate signed consent", by: actor.id });
      } else {
        toast("Consent saved. All documents must be verified before background checks begin.");
      }
    }
    await Audit.log({ action: "sign_background_consent", target: application.id, note: "Consent signed" });
    toast("Consent signed.");
    location.reload();
  });
}

function bindOffer() {
  const nameInput = document.getElementById("offer-full-name");
  const confirmation = document.getElementById("offer-confirmation");
  document.getElementById("accept-offer")?.addEventListener("click", () => respondOffer("accept"));
  document.getElementById("decline-offer")?.addEventListener("click", () => respondOffer("decline"));

  async function respondOffer(response) {
    const checkbox = confirmation.checked;
    const typed = nameInput.value.trim();
    const applications = await DataService.all("applications");
    const application = applications.find((item) => item.stage === "offer_issued");
    if (!application) return;
    const profile = await DataService.find("profiles", (item) => item.userId === application.userId);
    const expected = profile?.personal?.name || "";
    if (!checkbox || !typed) { toast("Type your full name and confirm your response."); return; }
    if (!expected || typed.toLowerCase() !== expected.toLowerCase()) { toast("Type your full name exactly as shown in your profile."); return; }
    const actor = await Auth.current();
    if (response === "accept") {
      await move(application.id, "offer_accepted", { note: "Candidate accepted the offer", by: actor.id });
      await Audit.log({ action: "accept_job_offer", target: application.id, note: "Offer accepted with typed-name confirmation" });
    } else {
      const reason = document.getElementById("decline-offer-reason").value.trim();
      await move(application.id, "offer_declined", { note: reason || "Candidate declined the offer", by: actor.id });
      await Audit.log({ action: "decline_job_offer", target: application.id, note: reason || "Offer declined" });
    }
    toast(response === "accept" ? "Offer accepted." : "Offer declined.");
    location.reload();
  }
}

function renderOnboarding(application) {
  const checklist = application.onboarding || [];
  const labels = ["Uniform and equipment issue", "Orientation", "Training schedule", "Contract signing", "Payroll set-up"];
  return `
    <section class="card">
      <h2>${application.stage === "hired" ? "Welcome to Soliman" : "Onboarding"}</h2>
      <ul>${labels.map((label) => `<li>${checklist.includes(label) ? "✓" : "○"} ${escapeHtml(label)}</li>`).join("")}</ul>
    </section>
  `;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
