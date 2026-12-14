import { DOCUMENT_FILE, OTHER_VALUE, specifyOther } from "@/features/forms/definitions/shared";
import type {
  Declaration,
  FieldDefinition,
  FormDefinition,
} from "@/features/forms/form-definition";

/**
 * Department 03 (Vocational Skills and Technical Training): one form with two options, a new HADI
 * branch and an existing institute's affiliation. Labels, choices and the declaration are the
 * client's; codes, section titles, descriptions and the institution types each choice becomes are
 * ours (docs/open-questions.md, F39).
 */

const DECLARATION: Declaration = {
  text: [
    "I hereby declare that all information and documents submitted in this application are true and correct to the best of my knowledge. I understand that submission of this application does not guarantee approval or affiliation. I agree to cooperate with OEDF during document verification, physical inspection, and other required procedures. If approved, I agree to follow the policies, standards, terms, and conditions of Omar Education Development Foundation (OEDF).",
    "I understand that any authorization or affiliation will be subject to a separate written agreement and that I cannot use the OEDF or HADI name, logo, or identity before receiving official written approval.",
  ].join("\n"),
  agreement: "I have read and agree to the above declaration and conditions.",
};

/** Up to ten photographs or scans in one field. */
const PICTURES = { ...DOCUMENT_FILE, maxFiles: 10 } as const;
const COUNT = { type: "number", isWhole: true, min: 0 } as const;

/** GPS is optional; the address and the pictures, always required, locate the place without it. */
const LOCATION_DESCRIPTION =
  "Optional. Press the button while you are at the place; your browser asks before it shares your position. If you skip this or it does not work, the complete address and the pictures below are how we find the place, so they are required.";

/** District, Tehsil, Village / Town / Area and the optional GPS position, under this prefix. */
function placeFields(prefix: string): FieldDefinition[] {
  return [
    { key: `${prefix}District`, type: "text", label: "District" },
    { key: `${prefix}Tehsil`, type: "text", label: "Tehsil" },
    { key: `${prefix}Area`, type: "text", label: "Village / Town / Area" },
    {
      key: `${prefix}Location`,
      type: "location",
      label: "Current Location (GPS)",
      isOptional: true,
      description: LOCATION_DESCRIPTION,
    },
  ];
}

export const DEPARTMENT_03_FORM: FormDefinition = {
  key: "department-03",
  code: "VTT",
  office: "VOCATIONAL_TECHNICAL_TRAINING",
  title: "Department 03 — Vocational Skills and Technical Training",
  description:
    "Apply to open a new HADI branch, or for your existing institute's affiliation with OEDF.",
  layout: "unified",
  choiceLabel: "How Can We Help You?",
  submitLabel: "SUBMIT APPLICATION",
  declaration: DECLARATION,
  sections: [],
  options: [
    {
      value: "new-branch",
      label: "Apply for a New HADI Branch",
      description: "Propose a building you can run as a HADI centre.",
      code: "HBR",
      applicant: {
        name: "branchApplicantName",
        email: "branchEmail",
        phone: "branchMobile",
        cnic: "branchCnic",
      },
      institution: {
        name: "branchName",
        type: "branchType",
        types: {
          education: "OTHER",
          skills: "SKILLS_CENTER",
          combined: "OTHER",
        },
        address: "branchAddress",
        district: "branchDistrict",
      },
      sections: [
        {
          id: "branch-applicant",
          title: "Applicant Details",
          fields: [
            { key: "branchApplicantName", type: "text", label: "Applicant Full Name" },
            { key: "branchFatherName", type: "text", label: "Father's Name" },
            { key: "branchCnic", type: "cnic", label: "CNIC Number" },
            { key: "branchMobile", type: "phone", label: "Mobile Number" },
            { key: "branchEmail", type: "email", label: "Email Address", isOptional: true },
          ],
        },
        {
          id: "branch-location",
          title: "Location",
          description:
            "Sharing your GPS location is optional. Without it, the complete address and the building and classroom pictures are required.",
          fields: [
            { key: "branchAddress", type: "longText", label: "Complete Residential Address" },
            ...placeFields("branch"),
          ],
        },
        {
          id: "branch-proposal",
          title: "Proposed Branch",
          fields: [
            { key: "branchName", type: "text", label: "Proposed HADI Branch Name" },
            {
              key: "branchType",
              type: "singleChoice",
              label: "Proposed Branch Type",
              options: [
                { value: "education", label: "HADI Education Centre" },
                { value: "skills", label: "HADI Skills & Vocational Training Centre" },
                { value: "combined", label: "HADI Combined Centre" },
              ],
            },
            {
              key: "branchOwnership",
              type: "singleChoice",
              label: "Building Ownership",
              options: [
                { value: "owned", label: "Owned" },
                { value: "rented", label: "Rented" },
                { value: OTHER_VALUE, label: "Other" },
              ],
            },
            specifyOther("branchOwnershipOther", "branchOwnership"),
            { key: "branchRooms", label: "Number of Available Rooms", ...COUNT },
            {
              key: "branchFacilities",
              type: "longText",
              label: "Brief Description of Available Facilities",
            },
          ],
        },
        {
          id: "branch-documents",
          title: "Documents & Pictures",
          fields: [
            {
              key: "branchCnicCopy",
              label: "Applicant CNIC (Front and Back)",
              ...DOCUMENT_FILE,
            },
            { key: "branchBuildingPictures", label: "Building / Centre Pictures", ...PICTURES },
            { key: "branchClassroomPictures", label: "Classroom Pictures", ...PICTURES },
            {
              key: "branchEquipmentPictures",
              label: "Available Equipment Pictures (if applicable)",
              isOptional: true,
              ...PICTURES,
            },
            {
              key: "branchOtherDocuments",
              label: "Other Supporting Documents",
              isOptional: true,
              ...DOCUMENT_FILE,
            },
          ],
        },
      ],
    },
    {
      value: "affiliation",
      label: "Apply for Existing Institute Affiliation",
      description: "Affiliate the institute you already run with OEDF.",
      code: "AFF",
      applicant: {
        name: "instituteOwnerName",
        email: "instituteEmail",
        phone: "instituteMobile",
        cnic: "instituteCnic",
      },
      institution: {
        name: "instituteName",
        type: "instituteCategory",
        types: {
          academy: "OTHER",
          computer: "TRAINING_CENTER",
          technical: "TRAINING_CENTER",
          vocational: "SKILLS_CENTER",
          language: "TRAINING_CENTER",
          sewing: "SKILLS_CENTER",
          beauty: "SKILLS_CENTER",
          [OTHER_VALUE]: "OTHER",
        },
        address: "instituteAddress",
        district: "instituteDistrict",
      },
      sections: [
        {
          id: "institute-details",
          title: "Institute & Owner Details",
          fields: [
            { key: "instituteName", type: "text", label: "Institute Name" },
            { key: "instituteOwnerName", type: "text", label: "Owner / Director / Manager Name" },
            { key: "instituteCnic", type: "cnic", label: "CNIC Number" },
            { key: "instituteMobile", type: "phone", label: "Mobile Number" },
            { key: "instituteEmail", type: "email", label: "Email Address", isOptional: true },
          ],
        },
        {
          id: "institute-location",
          title: "Location",
          description:
            "Sharing your GPS location is optional. Without it, the complete address and the institute and classroom pictures are required.",
          fields: [
            { key: "instituteAddress", type: "longText", label: "Complete Institute Address" },
            ...placeFields("institute"),
          ],
        },
        {
          id: "institute-profile",
          title: "Institute Profile",
          fields: [
            {
              key: "instituteCategory",
              type: "singleChoice",
              label: "Institute Category",
              display: "select",
              options: [
                { value: "academy", label: "Academy / Tuition Centre" },
                { value: "computer", label: "Computer Training Centre" },
                { value: "technical", label: "Technical Training Institute" },
                { value: "vocational", label: "Vocational Training Centre" },
                { value: "language", label: "Language Centre" },
                { value: "sewing", label: "Sewing / Fashion Designing Centre" },
                { value: "beauty", label: "Beauty Training Centre" },
                { value: OTHER_VALUE, label: "Other" },
              ],
            },
            specifyOther("instituteCategoryOther", "instituteCategory"),
            {
              key: "instituteEstablished",
              type: "number",
              label: "Year of Establishment",
              isWhole: true,
              min: 1900,
              placeholder: "YYYY",
            },
            { key: "instituteStudents", label: "Number of Existing Students", ...COUNT },
            { key: "instituteTeachers", label: "Number of Teachers / Trainers", ...COUNT },
            { key: "instituteCourses", type: "longText", label: "Courses Currently Offered" },
            {
              key: "instituteFacilities",
              type: "longText",
              label: "Brief Description of Available Facilities",
            },
          ],
        },
        {
          id: "institute-documents",
          title: "Documents & Pictures",
          fields: [
            { key: "instituteCnicCopy", label: "Owner's CNIC (Front and Back)", ...DOCUMENT_FILE },
            {
              key: "instituteRegistration",
              label: "Institute Registration Certificate (if available)",
              isOptional: true,
              ...DOCUMENT_FILE,
            },
            {
              key: "instituteBuildingPictures",
              label: "Building / Institute Pictures",
              ...PICTURES,
            },
            { key: "instituteClassroomPictures", label: "Classroom Pictures", ...PICTURES },
            {
              key: "instituteEquipmentPictures",
              label: "Training Equipment / Laboratory Pictures",
              ...PICTURES,
            },
            {
              key: "instituteCourseList",
              label: "Course List or Fee Structure",
              isOptional: true,
              ...DOCUMENT_FILE,
            },
            {
              key: "instituteOtherDocuments",
              label: "Other Supporting Documents",
              isOptional: true,
              ...DOCUMENT_FILE,
            },
          ],
        },
      ],
    },
  ],
};
