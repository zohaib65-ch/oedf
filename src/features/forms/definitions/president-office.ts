import { OTHER_VALUE, specifyOther } from "@/features/forms/definitions/shared";
import type { FormDefinition } from "@/features/forms/form-definition";

/**
 * The Office of the President: one form for every inquiry, the category a drop-down on it (never a
 * form per category). Labels, categories and the declaration are the client's own wording; the
 * placeholders, the "Please specify" box for "Other" and the reference code are ours
 * (docs/open-questions.md, F44).
 */

const INQUIRY_CATEGORIES = [
  { value: "international-business-development", label: "International Business Development" },
  {
    value: "international-institutional-partnership",
    label: "International Institutional Partnership",
  },
  { value: "global-educational-collaboration", label: "Global Educational Collaboration" },
  { value: "investment-business-proposal", label: "Investment & Business Proposal" },
  {
    value: "international-ngo-foundation-collaboration",
    label: "International NGO / Foundation Collaboration",
  },
  { value: "organizational-development-proposal", label: "Organizational Development Proposal" },
  { value: "strategic-planning-proposal", label: "Strategic Planning Proposal" },
  { value: "business-revenue-opportunities", label: "Business & Revenue Opportunities" },
  { value: "meeting-request", label: "Meeting Request with the President" },
  { value: OTHER_VALUE, label: "Other Official Inquiry" },
] as const;

export const PRESIDENT_OFFICE_FORM: FormDefinition = {
  key: "president-office",
  code: "PRE",
  isOfficeOnlyReference: true,
  office: "PRESIDENT_OFFICE",
  title: "Contact the President's Office",
  description: "Official Communication, International Partnerships & Business Development",
  layout: "standard",
  isSinglePage: true,
  submitLabel: "SUBMIT INQUIRY",
  applicant: { name: "fullName", email: "email", phone: "contactNumber" },
  declaration: {
    text: "I confirm that the information provided is accurate and submitted for genuine institutional communication or collaboration purposes.",
    agreement: "I agree to the above declaration.",
  },
  sections: [
    {
      id: "applicant",
      title: "A. Applicant Information",
      fields: [
        { key: "fullName", type: "text", label: "Full Name" },
        {
          key: "organization",
          type: "text",
          label: "Organization / Institution Name",
          isOptional: true,
        },
        { key: "country", type: "text", label: "Country" },
        { key: "city", type: "text", label: "City", isOptional: true },
        { key: "email", type: "email", label: "Email Address" },
        {
          key: "contactNumber",
          type: "phone",
          label: "Contact Number with Country Code",
          isOptional: true,
          isInternational: true,
          placeholder: "+971 50 123 4567",
        },
      ],
    },
    {
      id: "category",
      title: "B. Inquiry Category",
      fields: [
        {
          key: "inquiryCategory",
          type: "singleChoice",
          label: "Inquiry Category",
          display: "select",
          options: INQUIRY_CATEGORIES,
        },
        specifyOther("inquiryCategoryOther", "inquiryCategory"),
      ],
    },
    {
      id: "proposal",
      title: "C. Proposal Details",
      fields: [
        { key: "subject", type: "text", label: "Subject / Proposal Title" },
        { key: "message", type: "longText", label: "Detailed Description / Message" },
        {
          key: "cooperationArea",
          type: "text",
          label: "Proposed Area of Cooperation",
          isOptional: true,
        },
        {
          key: "supportingDocuments",
          type: "file",
          label: "Supporting Documents Upload",
          isOptional: true,
          isMultiple: true,
          formats: ["pdf", "doc", "docx"],
        },
      ],
    },
  ],
};
