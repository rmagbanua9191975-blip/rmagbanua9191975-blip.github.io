# Reference: Mailbox Email Templates

Used by `Mail.send(templateKey, {toUserId, vars})`. Every message has: greeting ("Dear {name},"), one short paragraph, an optional action button (`actionLabel`, `actionRoute`), and the closing line "Recruitment Team, Soliman Security Services, Inc." Service request messages are signed "Client Services Team, Soliman Security Services, Inc."

| Key | Subject | Body | Action |
|---|---|---|---|
| `verify_email` | Verify your email address | Confirm your email address to activate your Soliman candidate account. | Verify email → `/verify/:userId` |
| `reset_password` | Reset your password | Use the link below to set a new password. | Reset password → `/reset/:userId` |
| `application_received` | Application received: {position} | We received your application for {position}. Our team will review it and update you here. | View application → `/me` |
| `shortlisted` | You are shortlisted: {position} | Your application has been shortlisted. We will send an interview invitation shortly. | View application → `/me` |
| `interview_invitation` | Interview invitation: {position} | We invite you to interview for {position}. Select one of the proposed times in your portal within {days} days. | Select a time → `/me` |
| `interview_confirmed` | Interview confirmed: {date} | Your interview is confirmed for {date} at {time}, {modeAndLocation}. Please bring a valid ID. | View details → `/me` |
| `document_request` | Documents required: {position} | Submit the documents listed in your portal by {date}. Incomplete submissions delay your application. | Upload documents → `/me/documents` |
| `document_decision` | Document update: {document} | Your {document} was {decision}. {reason} | View documents → `/me/documents` |
| `background_notice` | Pre-employment checks | We are starting pre-employment checks. Review and sign the consent form in your portal. | Sign consent → `/me` |
| `application_update` | Application update: {position} | We reviewed your application for {position}. We will not proceed at this time. We thank you for your interest in Soliman. | None |
| `job_offer` | Job offer: {position} | We are pleased to offer you the position of {position}. Review the terms and respond by {date}. | View offer → `/me` |
| `offer_confirmed` | Offer accepted: {position} | We confirm your acceptance. Onboarding instructions will follow. | None |
| `onboarding` | Onboarding instructions | Follow the steps listed in your portal to complete onboarding. | View steps → `/me` |
| `welcome` | Welcome to Soliman | Your onboarding is complete. Report as instructed by your assigned supervisor. | None |
| `request_received` | Request received: {ref} | We received your request for security services. Your reference number is {ref}. Track it using the link below. | Track request → `/track?ref={ref}` |
| `request_info` | Information needed: {ref} | We need the following to continue: {message} | Track request → `/track?ref={ref}` |
| `request_assessment` | Site assessment scheduled: {ref} | A site assessment is scheduled for {date} at {time}. | Track request → `/track?ref={ref}` |
| `request_proposal` | Proposal issued: {ref} | Our proposal is ready. Summary: {message} | Track request → `/track?ref={ref}` |
| `request_accepted` | Request accepted: {ref} | We accepted your request. Our team will contact you to begin mobilization. | Track request → `/track?ref={ref}` |
| `request_declined` | Request update: {ref} | We reviewed your request and cannot proceed at this time. {message} | None |

Decline reasons shown to clients stay neutral and courteous. Internal reasons stay in internal notes.
