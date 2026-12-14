# Reference: Seed Data

Loaded by `js/data/seed.js` on first run and on **Reset demo data**.

## Services (group → services)

| Group | Services |
|---|---|
| Security Personnel | Security Force Member deployment · Supervision · Emergency response · Executive protection |
| Monitoring and Alarms | 24/7 CCTV monitoring · Security Operations Center (SOC) support · Radio communications |
| Risk and Compliance | Security risk assessment · Site review and security survey · Crime-trend analysis · Compliance management and client audit preparation · Investigations |
| Emergency Management | Emergency and business continuity planning support · Emergency drills · Police and fire liaison · Monthly scam, fraud and weather advisories |
| Security Technology | Access control · CCTV · Perimeter protection · Digital patrol management · KPI dashboard and reporting · Security technology review |
| Advisory and Program Management | Client needs assessment · RFP preparation · Project and program management · Training and competency development |

Each service gets a one-sentence description in the approved voice and default intake questions: site address (text), operating hours (select: business hours, extended, 24/7), coverage start date (date), known risks or incidents (textarea). Security Force Member deployment adds: number of Security Force Members required (number).

## Positions (24)

All seeded with `status: open`, placeholder summary text clearly marked "Details to be provided by HR," location "To be confirmed," type "Full-time."

**Group: Security and Emergency Management Operations**
Security Operations Manager · Security Operations Officer · Detachment Commander · Deputy Detachment Commander · Security Technology Integration Specialist · Emergency Management Specialist · Investigator · Incident Manager · Security Operations Center Specialist · CCTV Operator · Security Risk and Compliance Specialist · Security Force Member · Security and Emergency Management Training Specialist

**Group: Support Operation Specialists**
Accounting and Finance · Paralegal · Human Resources · Legal · Recruitment · Information Technology · Nurse · Administration · Driver · Motor Pool Mechanic · Project Management

## Default required documents (editable per position; HR and Legal must confirm)

All roles: resume · two government-issued IDs · PSA birth certificate · SSS, PhilHealth, Pag-IBIG and TIN proof · diploma or transcript · certificates of employment or references · NBI clearance · police clearance · barangay clearance · medical and drug test results.
Security roles add: security license or training certificates (e.g., TESDA).
Role-dependent: professional license (Nurse, Legal, Paralegal) · driver's license (Driver, Motor Pool Mechanic).
Expiry date required for: NBI, police, barangay clearance, medical and drug test.

## Default required checks

All eight check types in `ref-data-model.md`. `licensing` applies to security roles only.

## Demo users (password shown only in the Demo Control Bar)

- admin: `admin@demo.local` (role `admin`)
- HR recruiter: `hr@demo.local` (role `hr`)
- Operations reviewer: `ops@demo.local` (role `ops`)
- Six candidates (`candidate1@demo.local` to `candidate6@demo.local`) with applications at these stages: `applied`, `shortlisted`, `interview_scheduled`, `documents_review`, `background_checks`, `offer_issued`. Include sample documents (small generated placeholder PDFs or images) for candidates 4 to 6.
- Three sample service requests at `submitted`, `under_review`, `proposal_issued`.

## FAQ seed

27 entries based on `Soliman_Security_Factual_FAQ.docx`, excluding the client portfolio, partnership feedback, 2027 internal planning and leadership-title entries (FAQ 3, 20, 21, 22, 24, 25, 26, 27). Phase 6 supplies the entries.
