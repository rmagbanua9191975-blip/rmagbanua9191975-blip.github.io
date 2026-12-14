import { DataService } from "./data/service.js";

const templates = {
  verify_email: ["Verify your email address", "Confirm your email address to activate your Soliman candidate account.", "Verify email", "/verify/:userId"],
  reset_password: ["Reset your password", "Use the link below to set a new password.", "Reset password", "/reset/:userId"],
  application_received: ["Application received: {position}", "We received your application for {position}. Our team will review it and update you here.", "View application", "/me"],
  shortlisted: ["You are shortlisted: {position}", "Your application has been shortlisted. We will send an interview invitation shortly.", "View application", "/me"],
  interview_invitation: ["Interview invitation: {position}", "We invite you to interview for {position}. Select one of the proposed times in your portal within {days} days.", "Select a time", "/me"],
  interview_confirmed: ["Interview confirmed: {date}", "Your interview is confirmed for {date} at {time}, {modeAndLocation}. Please bring a valid ID.", "View details", "/me"],
  document_request: ["Documents required: {position}", "Submit the documents listed in your portal by {date}. Incomplete submissions delay your application.", "Upload documents", "/me/documents"],
  document_decision: ["Document update: {document}", "Your {document} was {decision}. {reason}", "View documents", "/me/documents"],
  background_notice: ["Pre-employment checks", "We are starting pre-employment checks. Review and sign the consent form in your portal.", "Sign consent", "/me"],
  application_update: ["Application update: {position}", "We reviewed your application for {position}. We will not proceed at this time. We thank you for your interest in Soliman.", null, null],
  job_offer: ["Job offer: {position}", "We are pleased to offer you the position of {position}. Review the terms and respond by {date}.", "View offer", "/me"],
  offer_confirmed: ["Offer accepted: {position}", "We confirm your acceptance. Onboarding instructions will follow.", null, null],
  onboarding: ["Onboarding instructions", "Follow the steps listed in your portal to complete onboarding.", "View steps", "/me"],
  welcome: ["Welcome to Soliman", "Your onboarding is complete. Report as instructed by your assigned supervisor.", null, null],
  request_received: ["Request received: {ref}", "We received your request for security services. Your reference number is {ref}. Track it using the link below.", "Track request", "/track?ref={ref}"],
  request_info: ["Information needed: {ref}", "We need the following to continue: {message}", "Track request", "/track?ref={ref}"],
  request_assessment: ["Site assessment scheduled: {ref}", "A site assessment is scheduled for {date} at {time}.", "Track request", "/track?ref={ref}"],
  request_proposal: ["Proposal issued: {ref}", "Our proposal is ready. Summary: {message}", "Track request", "/track?ref={ref}"],
  request_accepted: ["Request accepted: {ref}", "We accepted your request. Our team will contact you to begin mobilization.", "Track request", "/track?ref={ref}"],
  request_declined: ["Request update: {ref}", "We reviewed your request and cannot proceed at this time. {message}", null, null]
};

function replaceVars(text, vars) {
  return Object.entries(vars || {}).reduce((result, [key, value]) => result.replaceAll(`{${key}}`, String(value ?? "")), text);
}

export class Mail {
  static async send(templateKey, { toUserId, toEmail, vars = {} }) {
    const template = templates[templateKey];
    if (!template) throw new Error(`Unknown mail template: ${templateKey}`);
    const user = toUserId ? await DataService.get("users", toUserId) : null;
    const name = vars.name || user?.name || "Applicant";
    const subject = replaceVars(template[0], vars);
    const paragraph = replaceVars(template[1], vars);
    let body = `Dear ${name},\n\n${paragraph}\n\nRecruitment Team,\nSoliman Security Services, Inc.`;
    if (templateKey.startsWith("request_")) body = `Dear ${name},\n\n${paragraph}\n\nClient Services Team,\nSoliman Security Services, Inc.`;
    const actionRoute = template[3] ? replaceVars(template[3].replace(":userId", toUserId || ""), vars) : null;
    return DataService.create("mailbox", {
      toUserId: toUserId || null,
      toEmail: toEmail || user?.email || null,
      subject,
      body,
      actionLabel: template[2] || null,
      actionRoute,
      sentAt: new Date().toISOString(),
      read: false
    });
  }

  static async sendCustom({ toUserId, subject, body }) {
    const user = await DataService.get("users", toUserId);
    return DataService.create("mailbox", {
      toUserId,
      toEmail: user?.email || null,
      subject,
      body,
      actionLabel: null,
      actionRoute: null,
      sentAt: new Date().toISOString(),
      read: false
    });
  }

  static async list(userId) {
    return (await DataService.all("mailbox")).filter((message) => message.toUserId === userId).sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  }

  static async markRead(id) {
    return DataService.update("mailbox", id, { read: true });
  }

  static async unreadCount(userId) {
    return (await this.list(userId)).filter((message) => !message.read).length;
  }

  static icsFor(interview) {
    const start = new Date(interview.startsAt || interview.date);
    const duration = interview.durationMinutes || 60;
    const end = new Date(start.getTime() + duration * 60 * 1000);
    const stamp = (date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const escapeText = (text) => String(text || "").replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\n/g, "\\n");
    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Soliman Security Services//Interview//EN",
      "BEGIN:VEVENT",
      `UID:${interview.id || crypto.randomUUID()}@soliman.local`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${escapeText(interview.summary || "Soliman interview")}`,
      `LOCATION:${escapeText(interview.location || "")}`,
      `DESCRIPTION:${escapeText(interview.description || "")}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
  }
}
