import { DataService } from "./service.js";
import { securityPositions, supportPositions } from "./roles.js";

const defaultDocuments = [
  "resume",
  "two government-issued IDs",
  "PSA birth certificate",
  "SSS, PhilHealth, Pag-IBIG and TIN proof",
  "diploma or transcript",
  "certificates of employment or references",
  "NBI clearance",
  "police clearance",
  "barangay clearance",
  "medical and drug test results"
];

const checkTypes = ["identity", "clearances", "employment", "references", "education", "licensing", "medical_drug", "conduct"];

export class Seed {
  static async build() {
    const password = "Password1!";
    const users = [];
    const profiles = [];

    const addUser = async (role, email, name) => {
      const salt = Seed._random();
      const passwordHash = await Seed._hash(`${salt}:${password}`);
      const id = email.split("@")[0].replace(/[^a-z0-9]/gi, "-");
      users.push({
        id,
        role,
        email,
        passwordHash,
        salt,
        verified: true,
        failedAttempts: 0,
        lockedUntil: null,
        createdAt: new Date().toISOString(),
        name
      });
      if (role === "candidate") {
        profiles.push({
          id: `profile-${id}`,
          userId: id,
          personal: { name, mobile: "" },
          education: [],
          experience: [],
          licenses: [],
          resumeFileId: null
        });
      }
    };

    await addUser("admin", "admin@demo.local", "Demo Administrator");
    await addUser("hr", "hr@demo.local", "Demo HR Recruiter");
    await addUser("ops", "ops@demo.local", "Demo Operations Reviewer");
    for (let number = 1; number <= 6; number++) {
      await addUser("candidate", `candidate${number}@demo.local`, `Demo Candidate ${number}`);
    }

    const services = [
      ["Security Force Member Services", "Security Force Member deployment", "Supervision", "Emergency response", "Executive protection"],
      ["Monitoring and Alarms", "CCTV monitoring", "Security Operations Centre support", "Radio communications", "Video analytics", "Patrol-tour systems"],
      ["Risk and Compliance", "Security risk assessment", "Site review and security survey", "Crime-trend analysis", "Compliance support", "Investigations", "Sustainability support"],
      ["Emergency Readiness and Business Continuity", "Contingency planning", "Emergency exercises", "Evacuation coordination", "Police and fire liaison", "Weather and emerging-threat advisories"],
      ["Program and Account Support", "Digital dashboards", "Account management", "Relief staffing", "Training and competency development"]
    ];
    let serviceOrder = 0;
    const serviceRecords = services.flatMap(([group, ...names]) => names.map((name) => {
      const questions = [
        { id: "site-address", type: "text", label: "Site address", required: true },
        { id: "operating-hours", type: "select", label: "Operating hours", required: true, options: ["business hours", "extended", "24/7"] },
        { id: "coverage-start", type: "date", label: "Coverage start date", required: true },
        { id: "known-risks", type: "textarea", label: "Known risks or incidents", required: false }
      ];
      return {
        id: `service-${++serviceOrder}`,
        group,
        name,
        description: `Structured support for ${name.toLowerCase()} based on documented client requirements.`,
        active: true,
        order: serviceOrder,
        questions,
        attachments: []
      };
    }));

    const positions = [];
    let positionOrder = 0;
    for (const title of [...securityPositions, ...supportPositions]) {
      const isSecurity = securityPositions.includes(title);
      const requiredDocs = [...defaultDocuments];
      if (isSecurity) requiredDocs.push("security license or training certificates");
      if (title === "Nurses" || title === "Legal" || title === "Para Legal") requiredDocs.push("professional license");
      if (title === "Drivers" || title === "Motor Pool Mechanics") requiredDocs.push("driver's license");
      positions.push({
        id: `position-${++positionOrder}`,
        title,
        group: isSecurity ? "Security and Emergency Management Operations" : "Support Operation Specialists",
        location: "To be confirmed",
        type: "Full-time",
        openings: 1,
        summary: "Details to be provided by HR.",
        responsibilities: [],
        qualifications: [],
        requiredDocs,
        requiredChecks: isSecurity ? [...checkTypes] : checkTypes.filter((type) => type !== "licensing"),
        questions: [],
        status: "open",
        opens: null,
        closes: null
      });
    }

    const stages = ["applied", "shortlisted", "interview_scheduled", "documents_review", "background_checks", "offer_issued"];
    const applications = stages.map((stage, index) => {
      const userId = `candidate${index + 1}`;
      const position = positions[index];
      const consentSignedAt = index >= 4 ? new Date().toISOString() : null;
      return {
        id: `application-${index + 1}`,
        userId,
        positionId: positions[index].id,
        stage,
        answers: {},
        history: [{ stage, at: new Date().toISOString(), by: "demo@system.local", note: "Seeded application" }],
        interview: {},
        scorecard: {},
        offer: {},
        consentSignedAt,
        offer: index === 5 ? {
          startDate: "2027-01-15",
          compensation: "Terms to be confirmed",
          terms: "Employment terms to be confirmed.",
          deadline: "2026-12-15"
        } : {}
      };
    });

    const requests = ["submitted", "under_review", "proposal_issued"].map((status, index) => ({
      id: `request-${index + 1}`,
      ref: `SR-2026-${String(index + 1).padStart(4, "0")}`,
      serviceIds: [serviceRecords[index].id],
      organization: { name: "Sample Organization" },
      site: { address: "Sample site" },
      answers: {},
      status,
      history: [{ status, at: new Date().toISOString(), note: "Seeded request" }],
      notes: []
    }));

    const milestones = [
      [1957, "The supplied company FAQ reports 1957 as the year the business was established.", "achieved"]
    ].map(([year, statement, status], index) => ({
      id: `milestone-${index + 1}`,
      year,
      title: statement,
      statement,
      status,
      visible: true,
      order: index + 1
    }));

    const documents = [];
    for (let index = 4; index <= 6; index++) {
      const position = positions[index - 1];
      for (const [documentIndex, documentType] of (position.requiredDocs || []).entries()) {
        const pdf = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>
endobj
4 0 obj
<< /Length 44 >>
stream
BT /F1 12 Tf 72 720 Td (Sample document) Tj ET
endstream
endobj
trailer
<< /Root 1 0 R >>
%%EOF`;
        const fileId = await DataService.putFile(new Blob([pdf], { type: "application/pdf" }), {
          name: `candidate-${index}-${documentIndex + 1}-sample.pdf`
        });
        documents.push({
          id: `document-candidate-${index}-${documentIndex + 1}`,
          applicationId: `application-${index}`,
          type: documentType,
          fileId,
          reference: `SAMPLE-${index}-${documentIndex + 1}`,
          expiry: /NBI|police|barangay|medical and drug/i.test(documentType) ? "2027-12-31" : null,
          status: index >= 5 ? "verified" : "pending",
          reason: "",
          versions: []
        });
      }
    }

    const checks = [];
    for (let index = 5; index <= 6; index++) {
      const position = positions[index - 1];
      for (const type of position.requiredChecks || []) {
        checks.push({
          id: `check-candidate-${index}-${type}`,
          applicationId: `application-${index}`,
          type,
          status: index === 5 ? "pending" : "clear",
          date: null,
          reviewer: "",
          notes: ""
        });
      }
    }

    return {
      schemaVersion: 1,
      requestSequence: { 2026: 3 },
      users,
      profiles,
      positions,
      applications,
      documents,
      checks,
      services: serviceRecords,
      requests,
      mailbox: [],
      milestones,
      faq: [
        { id: "faq-who", question: "What does Soliman Security Services do?", answer: "Soliman Security Services, Inc. describes its work as comprehensive risk, security and emergency management services across industries.", keywords: ["company", "soliman", "security services", "who"], link: "#/about", active: true },
        { id: "faq-services", question: "What services are described?", answer: "The supplied overview describes Security Force Member services, monitoring and alarms, risk and compliance, emergency readiness and business continuity, and program and account support.", keywords: ["services", "security", "monitoring", "risk", "emergency"], link: "#/services", active: true },
        { id: "faq-tailored", question: "How are service programs tailored?", answer: "The supplied overview says programs are tailored to client operations, identified risks and compliance needs, using People, Process and Technology.", keywords: ["tailored", "program", "operations", "people", "process", "technology"], link: "#/services", active: true },
        { id: "faq-ppt", question: "What do People, Process and Technology mean?", answer: "People covers trained practitioners. Process includes procedures, post orders and escalation matrices. Technology may include CCTV, video analytics, patrol-tour systems and dashboards, as agreed for a program.", keywords: ["people", "process", "technology", "approach"], link: "#/services", active: true },
        { id: "faq-emergency", question: "What emergency and business continuity support is described?", answer: "The overview describes contingency planning, emergency exercises, evacuation coordination, police and fire liaison, and tailored advisories where applicable.", keywords: ["emergency", "continuity", "typhoon", "earthquake", "drill"], link: "#/news", active: true },
        { id: "faq-targets", question: "What are the service targets?", answer: "The supplied overview lists targets for attendance, incident reporting, investigation reporting, client satisfaction and training compliance. They are targets, not results, and should be agreed for each engagement.", keywords: ["targets", "attendance", "reporting", "satisfaction", "training"], link: "#/company-profile", active: true },
        { id: "faq-incidents", question: "What reporting targets are listed?", answer: "The overview lists an initial incident report target of 100% within 30 minutes and a full investigation report target within 24 hours. These are service targets, not results.", keywords: ["incident", "report", "investigation", "response"], link: "#/company-profile", active: true },
        { id: "faq-request", question: "What happens when I submit a service request here?", answer: "This prototype saves a sample request in the current browser for an admin to review. It does not send the request to Soliman Security Services, Inc.", keywords: ["request", "services", "form", "reference", "admin"], link: "#/contact", active: true },
        { id: "faq-apply", question: "How do I explore a career application?", answer: "Review the role categories and use the prototype portal to explore applications, interviews, document review and onboarding. The categories do not confirm current vacancies.", keywords: ["apply", "job", "career", "position", "account"], link: "#/careers", active: true },
        { id: "faq-documents", question: "Can I upload real hiring documents?", answer: "Use sample files only. The prototype can demonstrate document upload and admin review, but it is not a secure hiring system.", keywords: ["documents", "hiring", "clearance", "license", "upload"], link: "#/portal", active: true },
        { id: "faq-background-checks", question: "Does the prototype run background checks?", answer: "No. It does not contact external agencies or verify records. An admin can manually record sample check statuses after consent is recorded.", keywords: ["background check", "clearance", "consent", "verification"], link: "#/portal", active: true },
        { id: "faq-track-application", question: "How do I follow an application?", answer: "Sign in to the employee portal. The dashboard shows the sample application stage and next steps.", keywords: ["track", "application", "employee", "portal", "status"], link: "#/portal", active: true },
        { id: "faq-contact", question: "How do I contact the company from this website?", answer: "Approved phone numbers and email addresses were not included in the supplied materials. This prototype provides sample service and careers flows only; it does not contact the company.", keywords: ["contact", "email", "phone", "team"], link: "#/contact", active: true },
        { id: "faq-prototype", question: "What should I know about this prototype?", answer: "This static website uses browser storage and sample data. Sign-in is not secure for real use. Do not enter real personal or confidential information.", keywords: ["prototype", "sample", "privacy", "notice", "demo"], link: "#/", active: true }
      ],
      settings: [{
        id: "settings",
        reviewPeriodText: "Application review periods vary.",
        contactEmail: "not published",
        contactPhone: "not published",
        uploadLimitMb: 5,
        sessionTimeoutMin: 30,
        showPrototypeBanner: true
      }]
    };
  }

  static _random() {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  static async _hash(value) {
    const bytes = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }
}
