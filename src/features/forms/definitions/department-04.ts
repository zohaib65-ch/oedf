import { OTHER_VALUE, specifyOther } from "@/features/forms/definitions/shared";
import type { Declaration, FormDefinition } from "@/features/forms/form-definition";

/**
 * Department 04 (Mental Health, Research & Career Counselling): one form with three options.
 * Labels, options and declarations are the client's own wording; only the Apply page description
 * and the placeholders are ours (docs/open-questions.md, F14).
 */

const CONTACT_METHODS = [
  { value: "phone-call", label: "Phone Call" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "email", label: "Email" },
  { value: "online-meeting", label: "Online Meeting" },
] as const;

const AGE = {
  type: "number",
  isWhole: true,
  min: 1,
  max: 120,
  placeholder: "Age in years",
} as const;

const RESEARCH_FILE = {
  type: "file",
  isMultiple: true,
  formats: ["pdf", "doc", "docx"],
  sizeLimit: "research",
} as const;

const GENERAL_DECLARATION: Declaration = {
  text: "I confirm that the information provided is accurate to the best of my knowledge. I consent to OEDF contacting me regarding my selected request. I understand that my personal information will be handled confidentially and used only for the purpose of responding to my application.",
  agreement: "I agree to the above declaration and privacy conditions.",
};

const RESEARCH_DECLARATION: Declaration = {
  text: [
    "I declare that the submitted work is my original work or that I have the necessary authority and permission to submit it. I confirm that all authors and contributors have been appropriately acknowledged.",
    "I understand that OEDF will keep my unpublished submission and personal information confidential during the review process and will not publicly disclose or publish the submitted material without the required approval and publication consent.",
    "If my work is accepted, I authorize OEDF to publish it through its official website, publications, or media platforms under my name and with appropriate author credit, subject to mutually agreed publication terms.",
    "I understand that submission does not guarantee acceptance or publication. I retain ownership of my original work, subject to any separate written publication or licensing agreement.",
  ].join("\n"),
  agreement:
    "I confirm that I have read and agree to the Research Submission, Confidentiality and Publication Conditions.",
};

export const DEPARTMENT_04_FORM: FormDefinition = {
  key: "department-04",
  code: "CAP",
  office: "MENTAL_HEALTH_RESEARCH_COUNSELLING",
  title: "Department 04 — Contact & Application Portal",
  description:
    "Ask for confidential mental health support or career counselling, or submit your research, articles and books for review and publication.",
  layout: "unified",
  choiceLabel: "How Can We Help You?",
  submitLabel: "SUBMIT APPLICATION",
  sections: [],
  options: [
    {
      value: "counselling",
      label: "Mental Health Awareness & Counselling",
      isConfidential: true,
      applicant: { name: "counsellingName", email: "counsellingEmail", phone: "counsellingMobile" },
      declaration: GENERAL_DECLARATION,
      sections: [
        {
          id: "counselling",
          title: "Mental Health Awareness & Counselling",
          fields: [
            { key: "counsellingName", type: "text", label: "Full Name" },
            { key: "counsellingAge", label: "Age", ...AGE },
            {
              key: "counsellingGender",
              type: "singleChoice",
              label: "Gender",
              isOptional: true,
              options: [
                { value: "male", label: "Male" },
                { value: "female", label: "Female" },
              ],
            },
            { key: "counsellingMobile", type: "phone", label: "Mobile Number" },
            { key: "counsellingEmail", type: "email", label: "Email Address", isOptional: true },
            { key: "counsellingCity", type: "text", label: "City / District" },
            {
              key: "supportType",
              type: "singleChoice",
              label: "Type of Support Required",
              options: [
                { value: "mental-health-awareness", label: "Mental Health Awareness" },
                { value: "personal-guidance", label: "Personal Guidance" },
                { value: "stress-management", label: "Stress Management" },
                { value: "emotional-well-being", label: "Emotional Well-being" },
                { value: "confidence-building", label: "Confidence Building" },
                { value: "counselling-request", label: "Counselling Request" },
                { value: OTHER_VALUE, label: "Other" },
              ],
            },
            specifyOther("supportTypeOther", "supportType"),
            { key: "concern", type: "longText", label: "Briefly Describe Your Concern" },
            {
              key: "contactMethod",
              type: "singleChoice",
              label: "Preferred Contact Method",
              options: CONTACT_METHODS,
            },
            {
              key: "contactTime",
              type: "text",
              label: "Preferred Contact Time",
              isOptional: true,
              placeholder: "For example weekdays after 5 pm",
            },
          ],
        },
      ],
    },
    {
      value: "career",
      label: "Career Counselling & Consultation",
      applicant: { name: "careerName", email: "careerEmail", phone: "careerMobile" },
      declaration: GENERAL_DECLARATION,
      sections: [
        {
          id: "career",
          title: "Career Counselling & Consultation",
          fields: [
            { key: "careerName", type: "text", label: "Full Name" },
            { key: "careerAge", label: "Age", ...AGE },
            { key: "careerMobile", type: "phone", label: "Mobile Number" },
            { key: "careerEmail", type: "email", label: "Email Address", isOptional: true },
            { key: "careerCity", type: "text", label: "City / District" },
            { key: "educationLevel", type: "text", label: "Current Education Level" },
            { key: "occupation", type: "text", label: "Current Occupation", isOptional: true },
            {
              key: "interestArea",
              type: "singleChoice",
              label: "Area of Interest",
              options: [
                { value: "academic-guidance", label: "Academic Guidance" },
                { value: "career-selection", label: "Career Selection" },
                { value: "higher-education", label: "Higher Education" },
                { value: "professional-development", label: "Professional Development" },
                { value: "skills-training-guidance", label: "Skills & Training Guidance" },
                { value: "career-planning", label: "Career Planning" },
                { value: OTHER_VALUE, label: "Other" },
              ],
            },
            specifyOther("interestAreaOther", "interestArea"),
            {
              key: "guidanceNeeded",
              type: "longText",
              label: "What Type of Guidance Do You Need?",
            },
            {
              key: "consultationMethod",
              type: "singleChoice",
              label: "Preferred Consultation Method",
              options: CONTACT_METHODS,
            },
            {
              key: "cvFile",
              type: "file",
              label: "CV / Resume",
              isOptional: true,
              formats: ["pdf", "doc", "docx"],
            },
            {
              key: "educationDocuments",
              type: "file",
              label: "Educational Documents",
              isOptional: true,
              isMultiple: true,
            },
            {
              key: "otherDocuments",
              type: "file",
              label: "Other Supporting Documents",
              isOptional: true,
              isMultiple: true,
            },
          ],
        },
      ],
    },
    {
      value: "research",
      label: "Research, Articles & Publication",
      isConfidential: true,
      applicant: { name: "researchName", email: "researchEmail", phone: "researchMobile" },
      declaration: RESEARCH_DECLARATION,
      publication: {
        type: "RESEARCH_REPORT",
        title: "workTitle",
        summary: "abstract",
        coAuthors: "coAuthors",
        tag: "researchCategory",
      },
      sections: [
        {
          id: "research",
          title: "Research, Articles & Publication",
          description:
            "OEDF invites students, researchers, teachers, academics, writers, and independent researchers to submit their educational research, research papers, articles, manuscripts, books, and other intellectual work for review and possible publication through OEDF's official media platforms.",
          fields: [
            { key: "researchName", type: "text", label: "Full Name" },
            { key: "fatherName", type: "text", label: "Father's Name", isOptional: true },
            {
              key: "researchMobile",
              type: "phone",
              label: "Mobile Number",
              isInternational: true,
            },
            { key: "researchEmail", type: "email", label: "Email Address" },
            { key: "researchLocation", type: "text", label: "City / Country" },
            { key: "background", type: "text", label: "Professional / Academic Background" },
            {
              key: "institution",
              type: "text",
              label: "Institution / Organization",
              isOptional: true,
            },
            {
              key: "researchCategory",
              type: "singleChoice",
              label: "Research or Publication Category",
              display: "select",
              options: [
                { value: "educational-research", label: "Educational Research" },
                { value: "academic-research-paper", label: "Academic Research Paper" },
                { value: "educational-article", label: "Educational Article" },
                { value: "scientific-article", label: "Scientific Article" },
                { value: "social-research", label: "Social Research" },
                { value: "book-manuscript", label: "Book / Manuscript" },
                { value: "book-chapter", label: "Book Chapter" },
                { value: "educational-analysis", label: "Educational Analysis" },
                { value: OTHER_VALUE, label: "Other" },
              ],
            },
            specifyOther("researchCategoryOther", "researchCategory"),
            { key: "workTitle", type: "text", label: "Title of Research / Article / Manuscript" },
            { key: "abstract", type: "longText", label: "Short Abstract or Description" },
            {
              key: "language",
              type: "singleChoice",
              label: "Language",
              options: [
                { value: "english", label: "English" },
                { value: "urdu", label: "Urdu" },
                { value: OTHER_VALUE, label: "Other" },
              ],
            },
            specifyOther("languageOther", "language"),
            {
              key: "authorship",
              type: "singleChoice",
              label: "Author Information",
              options: [
                { value: "individual", label: "Individual Author" },
                { value: "multiple", label: "Multiple Authors / Research Team" },
              ],
            },
            {
              key: "coAuthors",
              type: "longText",
              label: "Co-author Names",
              description: "One name per line.",
              showWhen: { field: "authorship", equals: "multiple" },
            },
            {
              key: "manuscriptFiles",
              label: "Research Paper / Article / Manuscript",
              ...RESEARCH_FILE,
            },
            { key: "bookFiles", label: "Book or Chapter File", ...RESEARCH_FILE },
            {
              key: "referenceFiles",
              label: "References / Bibliography (if separate)",
              isOptional: true,
              ...RESEARCH_FILE,
            },
            {
              key: "supportingFiles",
              label: "Supporting Documents",
              isOptional: true,
              ...RESEARCH_FILE,
            },
          ],
          atLeastOne: [
            {
              fields: ["manuscriptFiles", "bookFiles"],
              message:
                "Upload your research paper, article or manuscript, or your book or chapter file",
            },
          ],
        },
      ],
    },
  ],
};
