import { Auth } from "../auth.js";
import { DataService } from "../data/service.js";
import { Mail } from "../mail.js";
import { Audit } from "../audit.js";
import { modal, toast } from "../app.js";
import { profileCompleteness } from "./apply.js";
import { renderPortalInterview, downloadInterviewIcs } from "./portal-interview.js";
import { renderPortalDocuments } from "./portal-documents.js";
import { renderCandidateOffer } from "./portal-offer.js";

const stageLabels = {
  applied: "Application received",
  screening: "Under review",
  shortlisted: "Shortlisted",
  not_selected: "Application closed",
  interview_invited: "Interview invitation",
  interview_scheduled: "Interview confirmed",
  interview_completed: "Interview completed",
  documents_requested: "Submit your documents",
  documents_review: "Documents under review",
  background_checks: "Pre-employment checks",
  final_review: "Final review",
  offer_issued: "Job offer",
  offer_accepted: "Offer accepted",
  onboarding: "Onboarding",
  hired: "Welcome to Soliman",
  withdrawn: "Withdrawn",
  offer_declined: "Offer declined"
};

const trackerStages = ["applied", "screening", "shortlisted", "interview_scheduled", "documents_requested", "background_checks", "final_review", "offer_issued", "onboarding", "hired"];

export async function renderPortal() {
  const user = await Auth.current();
  const applications = (await DataService.all("applications")).filter((application) => application.userId === user.id);
  const positions = await DataService.all("positions");
  const messages = await Mail.list(user.id);
  setTimeout(bindPortal, 0);

  return `
    <section class="container public-section portal-shell">
      <h1 id="page-heading" tabindex="-1">Candidate dashboard</h1>
      <nav class="row" aria-label="Candidate navigation">
        <a class="button secondary" href="#/careers">Browse careers</a>
        <a class="button secondary" href="#/me/profile">Profile</a>
        <a class="button secondary" href="#/me/documents">Documents</a>
        <a class="button secondary" href="#/me/mailbox">Mailbox (${messages.filter((message) => !message.read).length})</a>
        <button type="button" class="secondary" id="candidate-logout">Log out</button>
      </nav>
      <h2>Hiring tracker</h2>
      ${applications.length ? applications.map((application) => {
        const position = positions.find((item) => item.id === application.positionId);
        const currentIndex = trackerStages.indexOf(application.stage);
        return `
          <article class="card">
            <h3>${escapeHtml(position?.title || "Position")}</h3>
            <ol class="hiring-tracker">${trackerStages.map((stage, index) => `
              <li class="${stage === application.stage ? "active" : index < currentIndex ? "complete" : ""}">
                <span>${index < currentIndex ? "✓" : stage === application.stage ? "◷" : "○"}</span>
                ${stageLabels[stage]}
              </li>
            `).join("")}</ol>
            <p><strong>What happens next:</strong> ${nextStep(application.stage)}</p>
            ${renderPortalInterview(application)}
            ${renderCandidateOffer(application)}
          </article>
        `;
      }).join("") : '<div class="empty-state">No items yet.</div>'}
      <h2>Action required</h2>
      ${actionRequired(applications)}
      <h2>Applications</h2>
      ${applications.length ? `<div class="table-wrap"><table>
        <thead><tr><th>Position</th><th>Stage</th><th>Last update</th><th></th></tr></thead>
        <tbody>${applications.map((application) => {
          const position = positions.find((item) => item.id === application.positionId);
          const last = application.history?.at(-1);
          return `<tr>
            <td>${escapeHtml(position?.title || "Position")}</td>
            <td>${statusChip(application.stage)}</td>
            <td>${escapeHtml(last?.at || "")}</td>
            <td>${application.stage !== "withdrawn" ? `<button type="button" class="secondary" data-withdraw="${application.id}">Withdraw</button>` : ""}</td>
          </tr>`;
        }).join("")}</tbody>
      </table></div>` : '<div class="empty-state">No items yet.</div>'}
      <h2>Mailbox preview</h2>
      ${messages.length ? `<div class="public-grid three">${messages.slice(0, 3).map((message) => `
        <article class="card"><strong>${escapeHtml(message.subject)}</strong><p>${message.read ? "Read" : "Unread"}</p>${message.actionLabel ? `<a class="button secondary" href="#${escapeHtml(message.actionRoute)}">${escapeHtml(message.actionLabel)}</a>` : ""}</article>
      `).join("")}</div>` : '<div class="empty-state">No items yet.</div>'}
    </section>
  `;

  function bindPortal() {
    document.getElementById("candidate-logout")?.addEventListener("click", async () => {
      await Auth.logout();
      location.hash = "#/login";
    });
    document.querySelectorAll("#candidate-download-ics").forEach((button) => {
      button.addEventListener("click", () => {
        const application = applications.find((item) => item.stage === "interview_scheduled");
        if (application) downloadInterviewIcs(application);
      });
    });
    document.querySelectorAll("[data-withdraw]").forEach((button) => {
      button.addEventListener("click", async () => {
        const confirmed = await modal({ title: "Withdraw application", body: "<p>Withdraw this application?</p>", confirmLabel: "Withdraw" });
        if (!confirmed) return;
        const application = await DataService.get("applications", button.dataset.withdraw);
        await DataService.update("applications", button.dataset.withdraw, {
          stage: "withdrawn",
          history: [...(application.history || []), { stage: "withdrawn", at: new Date().toISOString(), by: user.id, note: "Candidate withdrew application" }]
        });
        await Mail.sendCustom({ toUserId: user.id, subject: "Application withdrawn", body: "You withdrew this application. The Recruitment Team can no longer proceed with this submission." });
        await Audit.log({ action: "withdraw_application", target: application.id, note: "Candidate withdrew application" });
        toast("Application withdrawn.");
        location.reload();
      });
    });
  }
}

export async function renderProfile() {
  const user = await Auth.current();
  const profile = await DataService.find("profiles", (item) => item.userId === user.id);
  setTimeout(bindProfile, 0);
  return `
    <section class="container public-section">
      <h1 id="page-heading" tabindex="-1">Candidate profile</h1>
      <p>Profile completeness: ${profileCompleteness(profile)}%</p>
      <div class="profile-grid">
        ${profileSection("personal", "Personal information", personalFields(profile))}
        ${profileSection("education", "Education", repeatableFields("education", profile?.education))}
        ${profileSection("experience", "Work experience", repeatableFields("experience", profile?.experience))}
        ${profileSection("licenses", "Skills and licenses", repeatableFields("licenses", profile?.licenses))}
        ${profileSection("resume", "Resume", `<div class="field"><label for="resume-file">Resume (PDF, DOC, DOCX, 5 MB)</label><input id="resume-file" type="file" accept=".pdf,.doc,.docx"></div>`)}
        ${profileSection("account", "Account", `
          <div class="field"><label for="account-password">Change password</label><input id="account-password" type="password" autocomplete="new-password"></div>
          <button type="button" id="delete-account" class="secondary">Delete account</button>
        `)}
      </div>
    </section>
  `;

  function bindProfile() {
    document.querySelectorAll("[data-profile-section]").forEach((section) => {
      section.querySelector("button[data-save-profile]")?.addEventListener("click", async () => saveSection(section.dataset.profileSection));
    });
    document.getElementId?.("delete-account");
    document.getElementById("delete-account")?.addEventListener("click", async () => {
      const confirmed = await modal({ title: "Delete account", body: "<p>Delete this candidate account and profile?</p>", confirmLabel: "Delete" });
      if (!confirmed) return;
      await DataService.remove("profiles", profile.id);
      await DataService.remove("users", user.id);
      await Auth.logout();
      await Audit.log({ action: "delete_candidate_account", target: user.id, note: "Candidate deleted account" });
      location.hash = "#/";
    });
  }

  async function saveSection(sectionName) {
    const current = await DataService.find("profiles", (item) => item.userId === user.id);
    const patch = {};
    if (sectionName === "personal") {
      patch.personal = {
        name: document.getElementById("personal-name").value,
        mobile: document.getElementById("personal-mobile").value
      };
    } else if (sectionName === "education") {
      patch.education = readRepeatable("education");
    } else if (sectionName === "experience") {
      patch.experience = readRepeatable("experience");
    } else if (sectionName === "licenses") {
      patch.licenses = readRepeatable("licenses");
    } else if (sectionName === "resume") {
      const file = document.getElementById("resume-file").files?.[0];
      if (!file) {
        toast("Select a resume file.");
        return;
      }
      try {
        patch.resumeFileId = await DataService.putFile(file, { name: file.name });
      } catch (error) {
        toast(error.message);
        return;
      }
    } else if (sectionName === "account") {
      const password = document.getElementById("account-password").value;
      if (password) {
        if (password.length < 10 || !/\d/.test(password)) {
          toast("Use at least 10 characters and at least one number.");
          return;
        }
        await Auth.resetPassword(user.id, password);
      }
      patch.accountComplete = true;
    }
    await DataService.update("profiles", current.id, patch);
    await Audit.log({ action: "update_candidate_profile", target: current.id, note: `Updated ${sectionName}` });
    toast("Profile section saved.");
  }
}

export async function renderDocuments() {
  const user = await Auth.current();
  const applications = (await DataService.all("applications")).filter((item) => item.userId === user.id);
  const application = applications.find((item) => ["documents_requested", "documents_review", "background_checks", "final_review", "offer_issued", "offer_accepted", "onboarding", "hired"].includes(item.stage));
  const documents = application ? await renderPortalDocuments(application) : '<div class="empty-state">No items yet.</div>';
  return `
    <section class="container public-section">
      <h1 id="page-heading" tabindex="-1">Documents</h1>
      ${documents}
    </section>
  `;
}

export async function renderMailbox() {
  const user = await Auth.current();
  const messages = await Mail.list(user.id);
  setTimeout(bindMailbox, 0);
  return `
    <section class="container public-section">
      <h1 id="page-heading" tabindex="-1">Mailbox</h1>
      ${messages.length ? `<div class="mailbox-list">${messages.map((message) => `
        <article class="card" data-message="${message.id}">
          <strong>${escapeHtml(message.subject)}</strong>
          <p>${message.read ? "Read" : "Unread"}</p>
          <p>${escapeHtml(message.body).replace(/\n/g, "<br>")}</p>
          ${message.actionLabel ? `<a class="button secondary" href="#${escapeHtml(message.actionRoute)}">${escapeHtml(message.actionLabel)}</a>` : ""}
        </article>
      `).join("")}</div>` : '<div class="empty-state">No items yet.</div>'}
    </section>
  `;

  function bindMailbox() {
    document.querySelectorAll("[data-message]").forEach((article) => {
      article.addEventListener("click", async () => {
        await Mail.markRead(article.dataset.message);
      });
    });
  }
}

function profileSection(name, title, body) {
  return `<section class="card" data-profile-section="${name}">
    <h2>${title}</h2>${body}<button type="button" data-save-profile>Save ${title}</button>
  </section>`;
}

function personalFields(profile) {
  return `<div class="field"><label for="personal-name">Full name (required)</label><input id="personal-name" value="${escapeHtml(profile?.personal?.name || "")}"></div>
  <div class="field"><label for="personal-mobile">Mobile (required)</label><input id="personal-mobile" value="${escapeHtml(profile?.personal?.mobile || "")}"></div>`;
}

function repeatableFields(name, items = []) {
  const value = items.length ? items : [{}];
  return value.map((item, index) => {
    const fields = name === "education"
      ? [["school", "School"], ["degree", "Degree"], ["year", "Year"]]
      : name === "experience"
        ? [["employer", "Employer"], ["role", "Role"], ["years", "Years"]]
        : [["name", "Skill or license"], ["expiry", "Expiry"]];
    return `<fieldset data-repeatable="${name}" data-index="${index}"><legend>Entry ${index + 1}</legend>${fields.map(([key, label]) => `<div class="field"><label>${label}</label><input data-field="${key}" value="${escapeHtml(item[key] || "")}"></div>`).join("")}</fieldset>`;
  }).join("");
}

function readRepeatable(name) {
  return [...document.querySelectorAll(`[data-repeatable="${name}"]`)].map((fieldset) =>
    Object.fromEntries([...fieldset.querySelectorAll("[data-field]")].map((input) => [input.dataset.field, input.value]))
  ).filter((item) => Object.values(item).some((value) => value.trim()));
}

function nextStep(stage) {
  return ({
    applied: "The Recruitment Team will review your application.",
    screening: "Wait while the Recruitment Team completes the initial review.",
    shortlisted: "You may be invited to an interview.",
    interview_invited: "Select a proposed interview time or request another time.",
    interview_scheduled: "Prepare a valid ID and attend the confirmed interview.",
    interview_completed: "Wait for the Recruitment Team to review the interview.",
    documents_requested: "Upload the documents requested in the portal.",
    documents_review: "Wait while your documents are reviewed.",
    background_checks: "Complete the consent and pre-employment checks.",
    final_review: "Wait for the final hiring review.",
    offer_issued: "Review and respond to the job offer.",
    offer_accepted: "Follow the onboarding instructions.",
    onboarding: "Complete the onboarding steps.",
    hired: "Welcome to Soliman.",
    withdrawn: "No further action is required.",
    offer_declined: "No further action is required.",
    not_selected: "No further action is required."
  })[stage] || "Wait for the next application update.";
}

function actionRequired(applications) {
  const tasks = applications.flatMap((application) => {
    if (application.stage === "interview_invited") return [{ stage: application.stage, text: "Select interview time", href: "#/me" }];
    if (application.stage === "documents_requested") return [{ stage: application.stage, text: "Upload documents", href: "#/me/documents" }];
    if (application.stage === "background_checks") return [{ stage: application.stage, text: "Sign consent", href: "#/me" }];
    if (application.stage === "offer_issued") return [{ stage: application.stage, text: "Respond to offer", href: "#/me" }];
    return [];
  });
  return tasks.length ? `<ul>${tasks.map((task) => `<li>${escapeHtml(task.text)} — <a href="${task.href}">Phase 4 placeholder</a></li>`).join("")}</ul>` : '<div class="empty-state">No items yet.</div>';
}

function statusChip(stage) {
  const achieved = ["hired", "offer_accepted", "onboarding"].includes(stage);
  const rejected = ["withdrawn", "not_selected", "offer_declined"].includes(stage);
  const pending = ["applied", "screening", "shortlisted", "interview_invited", "interview_scheduled", "interview_completed", "documents_requested", "documents_review", "background_checks", "final_review", "offer_issued"].includes(stage);
  const className = rejected ? "rejected" : achieved ? "achieved" : pending ? "in-progress" : "planned";
  const icon = rejected ? "!" : achieved ? "✓" : pending ? "◷" : "○";
  return `<span class="status-chip ${className}"><span aria-hidden="true">${icon}</span>${escapeHtml(stageLabels[stage] || stage)}</span>`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
