import { Auth } from "../auth.js";
import { DataService } from "../data/service.js";
import { Mail } from "../mail.js";
import { Audit } from "../audit.js";
import { modal, toast } from "../app.js";
import { renderQuestions, readAnswers } from "./form-utils.js";

export async function renderApply({ params }) {
  const user = await Auth.current();
  if (!user) {
    location.hash = `#/login?next=/careers/${encodeURIComponent(params.positionId)}/apply`;
    return "";
  }
  if (user.role !== "candidate") {
    return '<section class="container card"><h1 id="page-heading" tabindex="-1">Candidate account required</h1></section>';
  }
  if (!user.verified) {
    return `<section class="container card"><h1 id="page-heading" tabindex="-1">Email verification required</h1><p>Verify your email before applying.</p><a class="button" href="#/verify-pending?email=${encodeURIComponent(user.email)}">Open Mailbox</a></section>`;
  }
  const position = await DataService.get("positions", params.positionId);
  if (!position || position.status !== "open") {
    return '<section class="container card"><h1 id="page-heading" tabindex="-1">Position unavailable</h1><p>This position is not accepting applications.</p></section>';
  }
  const profile = await DataService.find("profiles", (item) => item.userId === user.id);
  const completeness = profileCompleteness(profile);
  if (completeness < 60) {
    const missing = missingProfileFields(profile);
    return `<section class="container card"><h1 id="page-heading" tabindex="-1">Complete your profile</h1><p>Your profile is ${completeness}% complete. It must be at least 60% complete to apply.</p><ul>${missing.map((item) => `<li>${item}</li>`).join("")}</ul><a class="button" href="#/me/profile">Complete profile</a></section>`;
  }
  const existing = await DataService.find("applications", (item) => item.userId === user.id && item.positionId === position.id);
  if (existing) {
    return `<section class="container card"><h1 id="page-heading" tabindex="-1">Application already submitted</h1><p>You already have an active application for this position.</p><a class="button" href="#/me">View applications</a></section>`;
  }
  setTimeout(bindApplication, 0);
  return `
    <section class="container public-section">
      <h1 id="page-heading" tabindex="-1">Apply for ${escapeHtml(position.title)}</h1>
      <p>Profile information is pre-filled from your candidate profile.</p>
      <form id="application-form" novalidate>
        <div id="screening-questions"></div>
        <div class="field">
          <label for="cover-note">Cover note (optional)</label>
          <textarea id="cover-note" name="coverNote" rows="5"></textarea>
        </div>
        <label class="field">
          <span>Confirmation (required)</span>
          <input id="application-confirmation" type="checkbox" required>
        </label>
        <div class="error-text" id="application-confirmation-error" hidden></div>
        <button type="submit">Submit application</button>
      </form>
    </section>
  `;

  function bindApplication() {
    const form = document.getElementById("application-form");
    if (!form) return;
    const questions = position.questions || [];
    renderQuestions(document.getElementById("screening-questions"), questions, {});
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const confirmation = document.getElementById("application-confirmation");
      if (!confirmation.checked) {
        const error = document.getElementById("application-confirmation-error");
        error.textContent = "Confirm that the application details are complete.";
        error.hidden = false;
        confirmation.focus();
        return;
      }
      const answersResult = await readAnswers(document.getElementById("screening-questions"));
      if (!answersResult.valid) return;
      const application = await DataService.create("applications", {
        userId: user.id,
        positionId: position.id,
        stage: "applied",
        answers: { ...answersResult.answers, coverNote: form.elements.coverNote.value },
        history: [{ stage: "applied", at: new Date().toISOString(), by: user.id, note: "Application submitted" }],
        interview: {},
        scorecard: {},
        offer: {},
        consentSignedAt: null
      });
      await Mail.send("application_received", { toUserId: user.id, vars: { position: position.title } });
      await Audit.log({ action: "submit_application", target: application.id, note: `Applied for ${position.title}` });
      toast("Application submitted.");
      location.hash = "#/me";
    });
  }
}

export function profileCompleteness(profile) {
  if (!profile) return 0;
  let sections = 0;
  if (profile.personal?.name || profile.personal?.mobile) sections++;
  if (profile.education?.length) sections++;
  if (profile.experience?.length) sections++;
  if (profile.licenses?.length) sections++;
  if (profile.resumeFileId) sections++;
  if (profile.accountComplete) sections++;
  return Math.round(sections / 6 * 100);
}

export function missingProfileFields(profile) {
  const missing = [];
  if (!profile?.personal?.name || !profile?.personal?.mobile) missing.push("Personal information");
  if (!profile?.education?.length) missing.push("Education");
  if (!profile?.experience?.length) missing.push("Work experience");
  if (!profile?.licenses?.length) missing.push("Skills and licenses");
  if (!profile?.resumeFileId) missing.push("Resume");
  return missing;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
