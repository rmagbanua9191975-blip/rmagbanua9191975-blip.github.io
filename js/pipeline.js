import { DataService } from "./data/service.js";
import { Mail } from "./mail.js";
import { Audit } from "./audit.js";

export const NEXT = {
  applied: ["screening", "not_selected"],
  screening: ["shortlisted", "not_selected"],
  shortlisted: ["interview_invited", "not_selected"],
  interview_invited: ["interview_scheduled", "not_selected"],
  interview_scheduled: ["interview_completed", "interview_invited"],
  interview_completed: ["documents_requested", "not_selected"],
  documents_requested: ["documents_review", "not_selected"],
  documents_review: ["background_checks", "documents_requested", "not_selected"],
  background_checks: ["final_review", "not_selected"],
  final_review: ["offer_issued", "not_selected"],
  offer_issued: ["offer_accepted", "offer_declined"],
  offer_accepted: ["onboarding"],
  onboarding: ["hired"]
};

const stageRank = ["applied", "screening", "shortlisted", "interview_invited", "interview_scheduled", "interview_completed", "documents_requested", "documents_review", "background_checks", "final_review", "offer_issued", "offer_accepted", "onboarding", "hired"];

export function canMove(application, toStage) {
  if (!NEXT[application.stage]) return "This stage cannot be changed.";
  if (!NEXT[application.stage].includes(toStage)) return `Illegal transition from ${application.stage} to ${toStage}.`;
  return null;
}

export async function move(applicationId, toStage, { note = "", by = "system" } = {}) {
  const application = await DataService.get("applications", applicationId);
  if (!application) throw new Error("Application not found.");
  const error = canMove(application, toStage);
  if (error) throw new Error(error);
  if (toStage === "not_selected" && !note.trim()) throw new Error("A rejection reason is required.");
  if (toStage === "documents_requested" && application.scorecard?.recommendation !== "advance") {
    throw new Error("The interview recommendation must be Advance before documents can be requested.");
  }
  if (toStage === "documents_review") {
    const documents = (await DataService.all("documents")).filter((item) => item.applicationId === applicationId);
    if (!documents.length || documents.some((item) => !item.fileId)) throw new Error("All required documents must be uploaded before submission.");
  }
  if (toStage === "background_checks") {
    if (!application.consentSignedAt) throw new Error("The candidate must sign consent before background checks.");
    const documents = (await DataService.all("documents")).filter((item) => item.applicationId === applicationId);
    if (!documents.length || documents.some((item) => item.status !== "verified")) throw new Error("All documents must be verified before background checks.");
  }
  if (toStage === "final_review") {
    const checks = (await DataService.all("checks")).filter((item) => item.applicationId === applicationId);
    if (toStage === "final_review" && checks.length && checks.some((item) => item.status !== "clear") && !note.trim()) {
      throw new Error("A manager override reason is required when required checks are not clear.");
    }
  }
  if (stageRank.indexOf(toStage) < stageRank.indexOf(application.stage) && !note.trim()) {
    throw new Error("A note is required when moving an application backward.");
  }

  const position = await DataService.get("positions", application.positionId);
  const candidate = await DataService.get("users", application.userId);
  const history = [...(application.history || []), {
    stage: toStage,
    at: new Date().toISOString(),
    by,
    note: note.trim()
  }];
  const updated = await DataService.update("applications", applicationId, { stage: toStage, history });
  const vars = { position: position?.title || "the position" };
  if (toStage === "shortlisted") await Mail.send("shortlisted", { toUserId: candidate.id, vars });
  if (toStage === "interview_invited") await Mail.send("interview_invitation", { toUserId: candidate.id, vars: { ...vars, days: 5 } });
  if (toStage === "interview_scheduled") {
    const slot = application.interview?.selectedSlot;
    await Mail.send("interview_confirmed", {
      toUserId: candidate.id,
      vars: {
        date: slot?.date || "To be confirmed",
        time: slot?.time || "To be confirmed",
        modeAndLocation: `${application.interview?.mode || "Interview"}, ${application.interview?.location || "location to be confirmed"}`
      }
    });
  }
  if (toStage === "not_selected") await Mail.send("application_update", { toUserId: candidate.id, vars });
  if (toStage === "documents_requested") await Mail.send("document_request", { toUserId: candidate.id, vars: { position: position?.title || "the position", date: "To be confirmed" } });
  if (toStage === "background_checks") await Mail.send("background_notice", { toUserId: candidate.id, vars: {} });
  if (toStage === "offer_issued") await Mail.send("job_offer", { toUserId: candidate.id, vars: { position: position?.title || "the position", date: application.offer?.deadline || "To be confirmed" } });
  if (toStage === "offer_accepted") await Mail.send("offer_confirmed", { toUserId: candidate.id, vars: { position: position?.title || "the position" } });
  if (toStage === "onboarding") await Mail.send("onboarding", { toUserId: candidate.id, vars: {} });
  if (toStage === "hired") await Mail.send("welcome", { toUserId: candidate.id, vars: {} });
  await Audit.log({ action: `application_stage_${toStage}`, target: applicationId, note: note.trim() || `Moved to ${toStage}` });
  return updated;
}
