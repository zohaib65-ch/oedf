import type { Permission } from "@/lib/constants/permissions";

export interface GuideSection {
  id: string;
  title: string;
  /** Shown only to people who hold this permission. Sections without one are for everyone. */
  permission?: Permission;
  /** Short paragraphs, then the steps or points in order. */
  intro: string;
  points: readonly string[];
}

/**
 * The staff guide shown in the portal. Plain words for people who use the portal, not for
 * developers. Keep it in step with the screens when they change.
 */
export const STAFF_GUIDE: readonly GuideSection[] = [
  {
    id: "getting-started",
    title: "Getting started",
    intro:
      "The portal is where the CEO Office and the four offices manage the website and their work. You see only the modules your role and office need.",
    points: [
      "Your account is created by the Super Admin. The invitation email has a link to set your password; it works once and expires.",
      "Forgot your password? Use “Forgot password” on the sign-in page. The link is sent to your work email.",
      "Your role decides what you can do: Staff prepare and update, Directors (and the President, for the Office of the President) decide and publish for their office, the CEO Office sees every office.",
      "Under your name (top right) you find Profile: change your name and password, and sign out of other devices.",
      "Sign out when you use a shared computer.",
    ],
  },
  {
    id: "writing",
    title: "Writing long text",
    intro:
      "Descriptions, answers and news articles are plain text. Two simple rules give them structure on the website.",
    points: [
      "Leave an empty line between paragraphs.",
      "Start a line with a dash and a space (“- ”) to make a bullet list.",
      "Photos need a short description of what they show, for people who cannot see them.",
      "Photos are JPG, PNG or WebP, and PDFs up to 5 MB each.",
    ],
  },
  {
    id: "submissions",
    title: "Submissions",
    permission: "submissions:read",
    intro:
      "Every public form arrives here as Submitted, with a reference number such as OEDF-D4-CAP-2026-000001. Each office sees its own forms and Super Admin sees every office's; the CEO Office sees every office's except confidential ones (marked Confidential), and every opening of a confidential one is recorded.",
    points: [
      "Filter the list by category, status or dates, or search by name, reference or a whole CNIC. Archived submissions show only when you filter for them.",
      "Open a submission to see every answer by section, the files and the location. Files open in a new tab through a link that works for 5 minutes; every opening is recorded.",
      'Staff can start a review, mark a submission verified, or request documents (on research, request corrections). Requesting documents emails the applicant what is missing (when they gave an email) and shows it on their status page, where they can upload the files. Their upload moves the submission back to Under Review, with a line in its history, and the files appear under "Requested documents". Every other status change also emails the applicant (when they gave an email); the reason you give is never sent.',
      "On research, record the academic or editorial review as a note: choose Academic review or Editorial review above the note.",
      "Only the office's Director (or Super Admin) can approve, reject, waitlist, mark completed, publish (research), archive or restore. Publishing approved research puts it on the Research page at once, under the author's and co-authors' names, and adds it to Publications, where you attach the final PDF.",
      "The Office of the President has its own statuses: New Inquiry, Under Review, Additional Information Required, Approved for Discussion, Meeting Scheduled, Accepted, Rejected and Closed. Scheduling a meeting asks for the agreed date, time and type, which the applicant is emailed. Its inquiries are seen only by the President's Office, the CEO Office and Super Admin.",
      "Approving a meeting request with the CEO asks for the agreed date, time (Pakistan time) and meeting type; the applicant is emailed them and they show in the summary.",
      "An appeal shows the submission it appeals, verified by reference and mobile number: its office, category, status and decisions, with a link if you may open it. For a confidential original, only its office, category and status.",
      "Every status change needs a reason. It is kept in the history with your name and in the audit log, and is never sent to the applicant.",
      "Directors can export the filtered list as a CSV file (without CNIC or contact details). Filter by category first to export, for example, only student registrations.",
      "Approving a scholarship asks for its award (amount, period, start and renewal dates) and records it in Scholarship awards.",
      "The Director can record a recommendation as a note where the category takes one: an appointment (teacher applications), a placement (job seekers and interns), an initiative (business applications) or a proposal (partnerships). It is a record only: final approval and any financial or institutional commitment follow OEDF policy.",
      "An employer's registration is never listed publicly until verified. Once it is Verified or Approved, the Director publishes its vacancy on the careers page with Publish vacancy; it shows the employer's name, and job seekers apply as for any vacancy.",
      "A New HADI Branch or Institute Affiliation application shows its GPS location, when the applicant shared it, with a link to Google Maps; otherwise use the address and the pictures. Once it is Approved, the Director creates its institution with Create institution: a Proposed record, not public, with the name, type, address and district. Complete it in Institutions.",
    ],
  },
  {
    id: "lists",
    title: "Lists",
    permission: "lists:manage",
    intro:
      "The choices public forms offer, such as the course catalogue, course categories, scholarship categories, and job, business and internship categories. Your office's Director and Super Admin manage them.",
    points: [
      "Add an item, edit it, or move it up or down; forms show active items in this order.",
      "Deactivate an item to take it off the forms. Items are never deleted, so earlier answers stay readable.",
      "Each course needs a category, a description, the eligibility and the duration. A course in an inactive category is not offered.",
    ],
  },
  {
    id: "awards",
    title: "Scholarship awards",
    permission: "awards:read",
    intro: "Awards are records of scholarships. The portal does not make payments.",
    points: [
      "Set the amount per period, start date and renewal date.",
      "Put an award on hold or end it, and add progress notes.",
      "The Director of Educational Workforce, Scholarship & Admission can delete an award with the trash icon or the Delete award button. A reason is required: it ends the scholarship, the student is emailed the reason, and a note is added to their submission.",
      "Renewals due in the next 30 days show on the overview.",
    ],
  },
  {
    id: "vacancies",
    title: "Vacancies and job applications",
    permission: "vacancies:read",
    intro:
      "Enterprise, Business & Job Creation staff write vacancies as drafts; their Director publishes and closes them.",
    points: [
      "A published vacancy closes on its own after the deadline day.",
      "Candidates apply with a CV. Move them through Shortlisted, Interview and Selected, or Rejected or On hold, with a reason each time.",
      "Set an interview time while a candidate is shortlisted, at interview or on hold. Candidates are not emailed by the portal; contact them yourself.",
      "Directors can export the filtered list of job applications as a CSV file.",
      "A vacancy published from an employer's registration shows the employer's name and links back to the registration.",
    ],
  },
  {
    id: "placements",
    title: "Job placements",
    permission: "placements:read",
    intro:
      "Enterprise, Business & Job Creation matches registered job seekers with vacancies and follows each match to the end. A record only: nothing here employs or pays anyone.",
    points: [
      "Match a job seeker with a vacancy from their Job Seeker Registration, or with Match with a vacancy on Job placements and their reference number. Each pair is matched once.",
      "Update the status with a reason: Candidate Registered, Shortlisted, Referred to Employer, Interview Scheduled, Selected, Not Selected or Placement Completed. Referring records the referral; scheduling an interview asks for its date, time and type.",
      "Record the employer's feedback as a note. The Director can also record a placement recommendation, which creates no financial or institutional commitment.",
      "Every change is kept in the history and the audit log. Directors can export the filtered list as a CSV file; the overview counts matches and completed placements this month and this year.",
    ],
  },
  {
    id: "programs",
    title: "Programs and institutions",
    permission: "programs:read",
    intro:
      "Vocational Skills and Technical Training keeps the programs and the institutions that offer them. An institution can also start from an approved New HADI Branch or Institute Affiliation application (Submissions, Create institution).",
    points: [
      "Staff save drafts; a Director publishes them or changes published ones.",
      "Programs marked “Accepts applications” link to the Apply page while published.",
      "A Director can delete an institution that has no agreements or reviews; otherwise set it to Closed. Only Active institutions marked “Show on the public website” (the Website box on its page) appear on the website. A Director is asked this when creating one.",
      "Agreements (with a signed PDF) and performance reviews stay inside the portal.",
    ],
  },
  {
    id: "publications",
    title: "Publications",
    permission: "publications:read",
    intro:
      "Mental Health, Research & Career Counselling publishes reports, papers and briefs on the Research page.",
    points: [
      "Staff save drafts; a Director publishes, edits published ones and deletes after confirming.",
      "Attach the full PDF. Visitors can download it only while the publication is published.",
      "Leave the publish date empty to use the day it is published.",
    ],
  },
  {
    id: "directives",
    title: "Directives",
    permission: "directives:read",
    intro:
      "Mental Health, Research & Career Counselling issues directives to offices. Each office handles its own part, and everything is kept in that part's history.",
    points: [
      "Directors are emailed when a directive is addressed to their office. Acknowledge it, then choose who owns the work.",
      "Anyone in the office starts the work, posts progress updates and marks it completed.",
      "If a directive conflicts with the law, the constitutional documents, a Board resolution or a donor restriction, or cannot be carried out, the Director asks the CEO Office for clarification with the reason.",
      "The CEO Office reopens the part or closes it, and says why.",
      "Overdue directives (past their due day and not finished) are marked in red on the overview and in the list.",
    ],
  },
  {
    id: "news",
    title: "News, events and FAQs",
    permission: "news:manage",
    intro: "The CEO Office keeps the News page and the FAQs.",
    points: [
      "An event needs a date; a start time and venue are optional.",
      "The search title and description are optional; the title and excerpt are used when they are empty.",
      "FAQs are grouped by topic. Pick an existing topic from the list so a typo does not create a second one.",
      "Use the arrow buttons to change the order of questions in a topic. Unpublished questions stay hidden from the website.",
      "Deleting asks for confirmation and is recorded in the audit log.",
    ],
  },
  {
    id: "messages",
    title: "Messages",
    permission: "messages:read",
    intro:
      "Messages from the contact form reach the office their subject belongs to. The CEO Office sees all of them.",
    points: [
      "New messages are in bold. Opening one marks it as read.",
      "“Reply by email” opens your mail app with the sender's address. Mark the message as replied once you have answered.",
      "Archive messages you no longer need in the inbox.",
      "Directors and the CEO Office can delete a message for good with the trash icon in the list or the Delete message button.",
    ],
  },
  {
    id: "donations",
    title: "Donations",
    permission: "donations:read",
    intro:
      "Online donations made on the website's Donate page. The donor pays on Network International's secure payment page, so card details never reach the portal.",
    points: [
      "Every donation starts as Pending. The website then checks the result with the gateway, and the status changes to Paid, Failed or Cancelled by itself. Staff cannot change it.",
      "When a donation is paid, the donor gets a receipt by email and the general email address in Settings gets a notice.",
      "Search by name, email or the donation reference (OEDF-DON-…), and filter by status, purpose or currency. “Paid so far” adds up paid donations in each currency.",
      "Check refunds and payouts in the N-Genius portal (Network International): the portal here only records donations.",
    ],
  },
  {
    id: "administration",
    title: "Users and settings",
    permission: "users:manage",
    intro: "The Super Admin manages accounts and the website's contact details.",
    points: [
      "Create an account with a name, work email, role and office. The person gets an email to set their password.",
      "Deactivate accounts of people who leave; this signs them out at once. An account added by mistake can be deleted while the person has not worked in the portal yet; after that it can only be deactivated.",
      "Settings hold the contact details, social links, impact numbers and the site announcement.",
      "Team (in the menu) holds the people on the public Team page: add, edit, hide, reorder with the arrows, or delete with the trash icon.",
    ],
  },
  {
    id: "help",
    title: "Privacy and getting help",
    intro: "Applicants trust us with personal details. Treat them with care.",
    points: [
      "Lists show only the last four CNIC digits. Do not copy CNIC numbers, documents or financial details into notes or emails.",
      "Download only what you need, and delete downloaded files when you are done.",
      "Something not working? Note what you did and the time, and tell the Super Admin.",
    ],
  },
];
