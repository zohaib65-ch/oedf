import {
  APPLICATION_DECLARATION,
  applicantOf,
  CV_FORMATS,
  DOCUMENT_FILE,
  EMPLOYMENT_OPTIONS,
  MODE_OPTIONS,
  PASSING_YEAR,
  type PersonOptions,
  personFields,
  QUALIFICATION_OPTIONS,
  RUPEES,
  specifyOther,
} from "@/features/forms/definitions/shared";
import type { FormDefinition } from "@/features/forms/form-definition";

/**
 * Department 02 (Enterprise, Business & Job Creation): one form with five options, each with its
 * own reference code. Field labels and the two notes are the client's; the qualification choices
 * (approved for Department 01), section titles, descriptions and codes are ours
 * (docs/open-questions.md, F33).
 */

const ADULT_PERSON: PersonOptions = { fatherLabel: "Father's Name", cnicLabel: "CNIC Number" };

/** The highest qualification as a drop-down, with "Please specify" for Other. */
function qualificationFields(key: string, label: string) {
  return [
    { key, type: "singleChoice", label, display: "select", options: QUALIFICATION_OPTIONS },
    specifyOther(`${key}Other`, key),
  ] as const;
}

export const DEPARTMENT_02_FORM: FormDefinition = {
  key: "department-02",
  code: "EBJ",
  office: "ENTERPRISE_JOB_CREATION",
  title: "Department 02 — Enterprise, Business & Job Creation",
  description:
    "Register as a job seeker, employer or intern, apply for business guidance, or propose a partnership or project.",
  layout: "unified",
  choiceLabel: "How Can We Help You?",
  submitLabel: "SUBMIT APPLICATION",
  declaration: APPLICATION_DECLARATION,
  sections: [],
  options: [
    {
      value: "job-seeker",
      label: "Job Seeker Registration",
      description: "Register so we can match you with suitable jobs.",
      code: "JSR",
      applicant: applicantOf("seeker"),
      recommendation: "PLACEMENT_RECOMMENDATION",
      isPlacementCandidate: true,
      sections: [
        {
          id: "seeker-personal",
          title: "Personal & Contact Information",
          fields: personFields("seeker", ADULT_PERSON),
        },
        {
          id: "seeker-education",
          title: "Education",
          fields: [
            ...qualificationFields("seekerQualification", "Highest Educational Qualification"),
            { key: "seekerDegree", type: "text", label: "Degree / Certificate Details" },
            { key: "seekerInstitution", type: "text", label: "Institution Name" },
            { key: "seekerMajor", type: "text", label: "Major Subject" },
            { key: "seekerPassingYear", label: "Passing Year", ...PASSING_YEAR },
          ],
        },
        {
          id: "seeker-experience",
          title: "Experience & Preferences",
          fields: [
            { key: "seekerExperience", type: "longText", label: "Work Experience" },
            {
              key: "seekerPreviousEmployer",
              type: "text",
              label: "Previous Employer / Institution",
            },
            { key: "seekerPosition", type: "text", label: "Desired Job Position" },
            { key: "seekerExpectedSalaryPkr", label: "Expected Salary", ...RUPEES },
            {
              key: "seekerEmployment",
              type: "singleChoice",
              label: "Full-Time / Part-Time Preference",
              options: EMPLOYMENT_OPTIONS,
            },
            {
              key: "seekerMode",
              type: "singleChoice",
              label: "Online / Physical Job Preference",
              options: MODE_OPTIONS,
            },
            {
              key: "seekerJobCategories",
              type: "listChoice",
              label: "Job Categories",
              list: "JOB_CATEGORIES",
              isMultiple: true,
            },
          ],
        },
        {
          id: "seeker-documents",
          title: "Documents",
          fields: [
            { key: "seekerCv", label: "CV Upload", ...DOCUMENT_FILE, formats: CV_FORMATS },
            { key: "seekerDocuments", label: "Educational Documents Upload", ...DOCUMENT_FILE },
          ],
        },
      ],
    },
    {
      value: "employer",
      label: "Employer / Company Registration",
      description:
        "Register your company and the job you want to fill. Nothing is listed publicly until we verify it.",
      code: "EMP",
      applicant: {
        name: "employerRepresentative",
        email: "employerEmail",
        phone: "employerContact",
        cnic: "employerCnic",
      },
      vacancy: {
        title: "vacancyTitle",
        employer: "employerName",
        city: "vacancyLocation",
        employmentType: "vacancyEmployment",
        employmentTypes: { "full-time": "FULL_TIME", "part-time": "PART_TIME" },
        deadline: "vacancyDeadline",
        description: "vacancyDescription",
        details: ["vacancyPositions", "vacancySalary", "vacancyMode"],
        requirements: ["vacancyQualification", "vacancyExperience", "vacancySkills"],
      },
      sections: [
        {
          id: "employer-company",
          title: "Company Information",
          fields: [
            { key: "employerName", type: "text", label: "Company / Business Name" },
            {
              key: "employerRepresentative",
              type: "text",
              label: "Owner / Authorized Representative Name",
            },
            { key: "employerBusinessType", type: "text", label: "Business Type" },
            {
              key: "employerRegistration",
              type: "text",
              label: "Business Registration Details",
              description: "Where applicable.",
              isOptional: true,
            },
            { key: "employerCnic", type: "cnic", label: "CNIC of Authorized Representative" },
            { key: "employerContact", type: "phone", label: "Contact Number" },
            { key: "employerWhatsapp", type: "phone", label: "WhatsApp Number" },
            { key: "employerEmail", type: "email", label: "Email Address" },
            { key: "employerAddress", type: "longText", label: "Office / Business Address" },
            { key: "employerCity", type: "text", label: "District / City" },
            {
              key: "employerWebsite",
              type: "text",
              label: "Website",
              description: "If available.",
              isOptional: true,
              placeholder: "For example www.example.com",
            },
          ],
        },
        {
          id: "employer-vacancy",
          title: "Job Vacancy Details",
          fields: [
            { key: "vacancyTitle", type: "text", label: "Job Title / Position" },
            {
              key: "vacancyPositions",
              type: "number",
              label: "Number of Employees Required",
              isWhole: true,
              min: 1,
              placeholder: "For example 2",
            },
            { key: "vacancyDescription", type: "longText", label: "Job Description" },
            {
              key: "vacancyQualification",
              type: "text",
              label: "Required Educational Qualification",
            },
            { key: "vacancyExperience", type: "text", label: "Required Experience" },
            { key: "vacancySkills", type: "longText", label: "Required Skills" },
            { key: "vacancySalary", type: "text", label: "Salary / Compensation" },
            {
              key: "vacancyEmployment",
              type: "singleChoice",
              label: "Full-Time / Part-Time",
              options: EMPLOYMENT_OPTIONS,
            },
            {
              key: "vacancyMode",
              type: "singleChoice",
              label: "Online / Physical",
              options: MODE_OPTIONS,
            },
            { key: "vacancyLocation", type: "text", label: "Job Location" },
            {
              key: "vacancyDeadline",
              type: "date",
              label: "Application Deadline",
              range: "future",
            },
          ],
        },
      ],
    },
    {
      value: "business",
      label: "Business & Entrepreneurship Application",
      description: "Ask for guidance on your business or a new business idea.",
      code: "BEA",
      applicant: applicantOf("entrepreneur"),
      recommendation: "INITIATIVE_RECOMMENDATION",
      sections: [
        {
          id: "entrepreneur-personal",
          title: "Personal & Contact Information",
          notice:
            "This application is a proposal for review and does not represent approval of funding, loans or financial assistance.",
          fields: [
            ...personFields("entrepreneur", { ...ADULT_PERSON, hasBirthDetails: false }),
            ...qualificationFields("entrepreneurQualification", "Educational Qualification"),
          ],
        },
        {
          id: "entrepreneur-business",
          title: "Business",
          fields: [
            {
              key: "hasBusiness",
              type: "singleChoice",
              label: "Existing Business",
              options: [
                { value: "yes", label: "Yes" },
                { value: "no", label: "No" },
              ],
            },
            {
              key: "businessName",
              type: "text",
              label: "Business Name",
              showWhen: { field: "hasBusiness", equals: "yes" },
            },
            { key: "businessType", type: "text", label: "Business Type" },
            {
              key: "businessCategory",
              type: "listChoice",
              label: "Business Category",
              list: "BUSINESS_CATEGORIES",
            },
            { key: "businessExperience", type: "longText", label: "Business Experience" },
          ],
        },
        {
          id: "entrepreneur-plan",
          title: "Business Idea & Plan",
          fields: [
            { key: "businessIdea", type: "longText", label: "New Business Idea" },
            { key: "businessDescription", type: "longText", label: "Business Description" },
            { key: "businessPlan", type: "longText", label: "Proposed Business Plan" },
            { key: "businessSupport", type: "longText", label: "Required Guidance / Support" },
            { key: "businessCapitalPkr", label: "Estimated Capital Requirement", ...RUPEES },
            {
              key: "businessPlanFiles",
              label: "Business Plan Document Upload",
              isOptional: true,
              ...DOCUMENT_FILE,
              formats: CV_FORMATS,
            },
          ],
        },
      ],
    },
    {
      value: "internship",
      label: "Internship & Apprenticeship Registration",
      description: "Register for an internship or apprenticeship. Fresh candidates are welcome.",
      code: "INT",
      applicant: applicantOf("intern"),
      recommendation: "PLACEMENT_RECOMMENDATION",
      sections: [
        {
          id: "intern-personal",
          title: "Personal & Contact Information",
          fields: personFields("intern", {
            fatherLabel: "Father's Name",
            cnicLabel: "CNIC / B-Form Number",
          }),
        },
        {
          id: "intern-education",
          title: "Education",
          fields: [
            ...qualificationFields("internQualification", "Educational Qualification"),
            { key: "internInstitution", type: "text", label: "School / College / University" },
            { key: "internClass", type: "text", label: "Current Class / Semester" },
          ],
        },
        {
          id: "intern-preferences",
          title: "Internship Preferences",
          fields: [
            {
              key: "internFields",
              type: "listChoice",
              label: "Preferred Internship Field",
              list: "INTERNSHIP_CATEGORIES",
              isMultiple: true,
            },
            { key: "internSkills", type: "longText", label: "Relevant Skills" },
            {
              key: "internExperience",
              type: "longText",
              label: "Previous Experience",
              description: "If any.",
              isOptional: true,
            },
            { key: "internHours", type: "text", label: "Available Working Hours" },
            {
              key: "internDuration",
              type: "text",
              label: "Preferred Duration",
              placeholder: "For example 3 months",
            },
            {
              key: "internMode",
              type: "singleChoice",
              label: "Online / Physical Preference",
              options: MODE_OPTIONS,
            },
            { key: "internCv", label: "CV Upload", ...DOCUMENT_FILE, formats: CV_FORMATS },
            { key: "internMotivation", type: "longText", label: "Motivation Statement" },
          ],
        },
      ],
    },
    {
      value: "partnership",
      label: "Business Partnership / Project Proposal",
      description: "Propose a partnership or a project with OEDF.",
      code: "BPP",
      applicant: {
        name: "partnerRepresentative",
        email: "partnerEmail",
        phone: "partnerContact",
      },
      recommendation: "PROPOSAL_RECOMMENDATION",
      sections: [
        {
          id: "partner-organization",
          title: "Organization Information",
          notice:
            "No partnership, financial commitment or business agreement is approved until the required institutional authorization is obtained.",
          fields: [
            { key: "partnerOrganization", type: "text", label: "Organization / Business Name" },
            { key: "partnerRepresentative", type: "text", label: "Representative Name" },
            { key: "partnerDesignation", type: "text", label: "Designation" },
            { key: "partnerContact", type: "phone", label: "Contact Number" },
            { key: "partnerWhatsapp", type: "phone", label: "WhatsApp Number" },
            { key: "partnerEmail", type: "email", label: "Email Address" },
            { key: "partnerAddress", type: "longText", label: "Office / Business Address" },
            { key: "partnerSector", type: "text", label: "Business Sector" },
          ],
        },
        {
          id: "partner-project",
          title: "Project",
          fields: [
            { key: "projectTitle", type: "text", label: "Project Title" },
            { key: "projectDescription", type: "longText", label: "Project Description" },
            { key: "partnershipType", type: "text", label: "Proposed Partnership Type" },
            { key: "projectSupport", type: "longText", label: "Support Required from OEDF" },
            { key: "projectOutcomes", type: "longText", label: "Expected Outcomes" },
            {
              key: "projectBudgetPkr",
              label: "Estimated Project Budget",
              description: "If applicable.",
              isOptional: true,
              ...RUPEES,
            },
            {
              key: "projectDuration",
              type: "text",
              label: "Project Duration",
              placeholder: "For example 6 months",
            },
            {
              key: "proposalFiles",
              label: "Business Plan / Proposal Upload",
              ...DOCUMENT_FILE,
              formats: CV_FORMATS,
            },
          ],
        },
      ],
    },
  ],
};
