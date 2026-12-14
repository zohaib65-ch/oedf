import { OTHER_VALUE, specifyOther } from "@/features/forms/definitions/shared";
import type { Declaration, FormDefinition } from "@/features/forms/form-definition";
import { OFFICE_APPLY_KEYS } from "@/lib/constants/departments";
import { MEETING_TYPES } from "@/lib/constants/enums";
import { MEETING_TYPE_LABELS } from "@/lib/constants/labels";

/**
 * The Office of the Chief Executive Officer: one form with four options. Labels, options and the
 * declaration are the client's own wording; the placeholders and the reference code are ours
 * (docs/open-questions.md, F20).
 */

const SUPPORTING_DOCUMENT = {
  type: "file",
  label: "Supporting Document Upload",
  isOptional: true,
} as const;

const SUPPORTING_DOCUMENTS = {
  type: "file",
  label: "Supporting Documents Upload",
  isOptional: true,
  isMultiple: true,
} as const;

const DECLARATION: Declaration = {
  text: "I hereby declare that the information provided in this submission is true and correct to the best of my knowledge. I consent to OEDF using this information for the purpose of reviewing and responding to my request. I understand that submitting a meeting request, suggestion, or appeal does not guarantee approval or a particular decision.",
  agreement: "I have read and agree to the above declaration.",
};

export const CEO_OFFICE_FORM: FormDefinition = {
  key: "ceo-office",
  code: "CMR",
  office: "CEO_OFFICE",
  title: "CEO Contact, Meeting & Review Portal",
  description:
    "Request a meeting with the Chief Executive Officer, send a suggestion, appeal a department's decision, or write to the office.",
  layout: "unified",
  choiceLabel: "How Can We Help You?",
  submitLabel: "SUBMIT REQUEST",
  declaration: DECLARATION,
  sections: [],
  options: [
    {
      value: "meeting",
      label: "Meeting Request with CEO",
      applicant: {
        name: "meetingName",
        email: "meetingEmail",
        phone: "meetingMobile",
        cnic: "meetingCnic",
      },
      meeting: { type: "meetingType" },
      sections: [
        {
          id: "meeting",
          title: "Meeting Request with CEO",
          fields: [
            { key: "meetingName", type: "text", label: "Full Name" },
            { key: "meetingFatherName", type: "text", label: "Father's Name", isOptional: true },
            { key: "meetingCnic", type: "cnic", label: "CNIC Number", isOptional: true },
            { key: "meetingMobile", type: "phone", label: "Mobile Number" },
            { key: "meetingEmail", type: "email", label: "Email Address" },
            { key: "meetingAddress", type: "text", label: "Complete Residential Address" },
            { key: "meetingCity", type: "text", label: "City / District" },
            { key: "meetingPurpose", type: "text", label: "Meeting Purpose" },
            {
              key: "meetingDescription",
              type: "longText",
              label: "Brief Description of Meeting Request",
            },
            {
              key: "meetingType",
              type: "singleChoice",
              label: "Preferred Meeting Type",
              options: MEETING_TYPES.map((value) => ({ value, label: MEETING_TYPE_LABELS[value] })),
            },
            {
              key: "meetingDate",
              type: "date",
              label: "Preferred Meeting Date",
              isOptional: true,
              range: "future",
            },
            { key: "meetingDocument", ...SUPPORTING_DOCUMENT },
          ],
        },
      ],
    },
    {
      value: "suggestion",
      label: "Suggestions & Recommendations",
      applicant: { name: "suggestionName", email: "suggestionEmail", phone: "suggestionMobile" },
      sections: [
        {
          id: "suggestion",
          title: "Suggestions & Recommendations",
          fields: [
            { key: "suggestionName", type: "text", label: "Full Name" },
            { key: "suggestionMobile", type: "phone", label: "Mobile Number" },
            { key: "suggestionEmail", type: "email", label: "Email Address", isOptional: true },
            { key: "suggestionAddress", type: "text", label: "Complete Address" },
            { key: "suggestionCity", type: "text", label: "City / District" },
            {
              key: "suggestionCategory",
              type: "singleChoice",
              label: "Suggestion Category",
              options: [
                { value: "education", label: "Education" },
                { value: "foundation-management", label: "Foundation Management" },
                { value: "public-welfare", label: "Public Welfare" },
                { value: "departmental-improvement", label: "Departmental Improvement" },
                { value: "new-projects", label: "New Projects" },
                { value: OTHER_VALUE, label: "Other" },
              ],
            },
            specifyOther("suggestionCategoryOther", "suggestionCategory"),
            {
              key: "suggestionDetails",
              type: "longText",
              label: "Detailed Suggestion / Recommendation",
            },
            { key: "suggestionDocument", ...SUPPORTING_DOCUMENT },
          ],
        },
      ],
    },
    {
      value: "appeal",
      label: "Review & Appeal of Departmental Decision",
      applicant: { name: "appealName", email: "appealEmail", phone: "appealMobile" },
      referenceCheck: {
        reference: "originalReference",
        phone: "appealMobile",
        department: "appealDepartment",
        departmentOther: "appealDepartmentOther",
        category: "originalCategory",
      },
      sections: [
        {
          id: "appeal",
          title: "Review & Appeal of Departmental Decision",
          description:
            "This section is for applicants who have previously submitted an application to any OEDF department and wish to request a review or appeal against a rejection or other decision.",
          fields: [
            { key: "appealName", type: "text", label: "Applicant Full Name" },
            { key: "appealMobile", type: "phone", label: "Mobile Number" },
            { key: "appealEmail", type: "email", label: "Email Address", isOptional: true },
            { key: "appealAddress", type: "text", label: "Complete Address" },
            {
              key: "originalReference",
              type: "text",
              label: "Original Application Reference Number",
              placeholder: "OEDF-D1-ABC-2026-000001",
              description:
                "Enter it with the mobile number you gave on that application, then verify it.",
            },
            {
              key: "appealDepartment",
              type: "singleChoice",
              label: "Department Name",
              // Filled from the verified reference, never typed; the server always sets it.
              isOptional: true,
              options: [
                {
                  value: OFFICE_APPLY_KEYS.WORKFORCE_SCHOLARSHIP_ADMISSION,
                  label: "Department 01",
                },
                { value: OFFICE_APPLY_KEYS.ENTERPRISE_JOB_CREATION, label: "Department 02" },
                { value: OFFICE_APPLY_KEYS.VOCATIONAL_TECHNICAL_TRAINING, label: "Department 03" },
                {
                  value: OFFICE_APPLY_KEYS.MENTAL_HEALTH_RESEARCH_COUNSELLING,
                  label: "Department 04",
                },
                { value: OTHER_VALUE, label: "Other" },
              ],
            },
            specifyOther("appealDepartmentOther", "appealDepartment"),
            {
              key: "originalCategory",
              type: "text",
              label: "Original Application Category",
              isOptional: true,
            },
            { key: "appealReason", type: "text", label: "Appeal / Review Reason" },
            {
              key: "appealExplanation",
              type: "longText",
              label: "Detailed Explanation of Appeal",
            },
            { key: "appealDocuments", ...SUPPORTING_DOCUMENTS },
          ],
        },
      ],
    },
    {
      value: "contact",
      label: "General Contact / Official Correspondence",
      applicant: { name: "contactName", email: "contactEmail", phone: "contactMobile" },
      sections: [
        {
          id: "contact",
          title: "General Contact / Official Correspondence",
          fields: [
            { key: "contactName", type: "text", label: "Full Name" },
            {
              key: "contactOrganization",
              type: "text",
              label: "Organization Name",
              isOptional: true,
            },
            { key: "contactMobile", type: "phone", label: "Mobile Number" },
            { key: "contactEmail", type: "email", label: "Email Address" },
            { key: "contactAddress", type: "text", label: "Complete Address" },
            { key: "contactCity", type: "text", label: "City / District" },
            { key: "contactSubject", type: "text", label: "Subject" },
            { key: "contactMessage", type: "longText", label: "Detailed Message" },
            { key: "contactDocuments", ...SUPPORTING_DOCUMENTS },
          ],
        },
      ],
    },
  ],
};
