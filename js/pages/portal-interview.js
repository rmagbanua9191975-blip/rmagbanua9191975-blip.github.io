import { Auth } from "../auth.js";
import { DataService } from "../data/service.js";
import { Mail } from "../mail.js";
import { move } from "../pipeline.js";
import { toast } from "../app.js";

export function renderPortalInterview(application) {
  if (!application) return "";
  if (application.stage === "interview_invited") {
    setTimeout(bindInvitation, 0);
    const slots = application.interview?.slots || [];
    const requests = application.interview?.rescheduleRequests || 0;
    return `
      <section class="card" aria-labelledby="interview-action-heading">
        <h2 id="interview-action-heading">Interview invitation</h2>
        ${requests >= 2 ? '<p><strong>Final notice:</strong> You have requested the maximum two alternative times.</p>' : ""}
        ${slots.length ? `<fieldset id="interview-slots"><legend>Select a proposed time</legend>${slots.map((slot, index) => `<label><input type="radio" name="interview-slot" value="${index}"> ${escapeHtml(slot.date)} at ${escapeHtml(slot.time)} · ${escapeHtml(slot.mode || application.interview.mode)}</label>`).join("")}</fieldset>` : '<p>No proposed times are available.</p>'}
        <div class="row">
          <button type="button" id="confirm-interview">Confirm</button>
          <button type="button" class="secondary" id="request-another-time" ${requests >= 2 ? "disabled" : ""}>Request another time</button>
        </div>
      </section>
    `;
  }
  if (application.stage === "interview_scheduled") {
    const slot = application.interview.selectedSlot;
    return `
      <section class="card">
        <h2>Interview confirmed</h2>
        <p>${escapeHtml(slot?.date)} at ${escapeHtml(slot?.time)}</p>
        <p>${escapeHtml(application.interview.mode)} · ${escapeHtml(application.interview.location)}</p>
        <button type="button" id="candidate-download-ics">Add to calendar</button>
      </section>
    `;
  }
  if (application.stage === "interview_completed") return '<section class="card"><h2>Interview completed</h2><p>The interview is complete. The Recruitment Team will continue the review.</p></section>';
  return "";

  function bindInvitation() {
    document.getElementById("confirm-interview")?.addEventListener("click", async () => {
      const selected = document.querySelector('input[name="interview-slot"]:checked');
      if (!selected) { toast("Select a proposed time."); return; }
      const slot = application.interview.slots[Number(selected.value)];
      const interview = { ...application.interview, selectedSlot: slot, rescheduleCount: application.interview.rescheduleCount || 0 };
      await DataService.update("applications", application.id, { interview });
      const actor = await Auth.current();
      await move(application.id, "interview_scheduled", { note: "Candidate selected an interview slot", by: actor?.id || "candidate" });
      toast("Interview confirmed.");
      location.reload();
    });
    document.getElementById("request-another-time")?.addEventListener("click", async () => {
      const reason = window.prompt("Reason for requesting another time:");
      if (!reason?.trim()) return;
      const requests = (application.interview.rescheduleRequests || 0) + 1;
      if (requests > 2) { toast("The maximum two alternative-time requests has been reached."); return; }
      await DataService.update("applications", application.id, {
        interview: { ...application.interview, rescheduleRequests: requests, rescheduleReason: reason.trim() }
      });
      await Mail.sendCustom({
        toUserId: application.userId,
        subject: "Alternative interview time requested",
        body: `The candidate requested another interview time. Reason: ${reason.trim()}`
      });
      toast(requests === 2 ? "Alternative time requested. Final notice: one request remains or the maximum has been reached." : "Alternative time request added.");
      location.reload();
    });
  }
}

export function downloadInterviewIcs(application) {
  const slot = application.interview?.selectedSlot;
  if (!slot) return;
  const interview = {
    id: application.id,
    startsAt: `${slot.date}T${slot.time || "09:00"}`,
    durationMinutes: 60,
    summary: "Soliman interview",
    location: application.interview.location || "",
    description: application.interview.mode || "Interview"
  };
  const ics = Mail.icsFor(interview);
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "soliman-interview.ics";
  link.click();
  URL.revokeObjectURL(url);
}
