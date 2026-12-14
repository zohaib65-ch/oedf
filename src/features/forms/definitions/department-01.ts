import {
  APPLICATION_DECLARATION,
  applicantOf,
  CV_FORMATS,
  DOCUMENT_FILE,
  EMPLOYMENT_OPTIONS,
  MODE_OPTIONS,
  OTHER_VALUE,
  PASSING_YEAR,
  type PersonOptions,
  personFields,
  QUALIFICATION_OPTIONS,
  RUPEES,
  specifyOther,
} from "@/features/forms/definitions/shared";
import type { FormDefinition } from "@/features/forms/form-definition";

/**
 * Department 01 (Educational Workforce, Scholarship & Admission): one form with four options.
 * Field labels are the client's; where the client gave only a group heading ("Personal
 * Information"), the fields under it, the choice lists, the section titles, the descriptions and
 * the reference codes are ours (docs/open-questions.md, F24).
 */

const STUDENT_PERSON: PersonOptions = {
  fatherLabel: "Father's / Guardian's Name",
  cnicLabel: "CNIC / B-Form Number",
};
const ADULT_PERSON: PersonOptions = { fatherLabel: "Father's Name", cnicLabel: "CNIC Number" };

export const DEPARTMENT_01_FORM: FormDefinition = {
  key: "department-01",
  code: "ESA",
  office: "WORKFORCE_SCHOLARSHIP_ADMISSION",
  title: "Department 01 — Educational Workforce, Scholarship & Admission",
  description:
    "Register for a course, apply to teach, ask for a scholarship or volunteer with our academic programmes.",
  layout: "unified",
  choiceLabel: "How Can We Help You?",
  submitLabel: "SUBMIT APPLICATION",
  declaration: APPLICATION_DECLARATION,
  sections: [],
  options: [
    {
      value: "student",
      code: "STU",
      label: "Student Registration",
      description: "Register for one or more of OEDF's courses.",
      applicant: applicantOf("student"),
      sections: [
        {
          id: "student-personal",
          title: "Personal & Contact Information",
          fields: personFields("student", STUDENT_PERSON),
        },
        {
          id: "student-education",
          title: "Education",
          fields: [
            {
              key: "studentEducationLevel",
              type: "singleChoice",
              label: "Current Education Level",
              display: "select",
              options: [
                { value: "primary", label: "Primary" },
                { value: "middle", label: "Middle" },
                { value: "matric", label: "Matric / O Level" },
                { value: "intermediate", label: "Intermediate / A Level" },
                { value: "bachelors", label: "Bachelor's" },
                { value: "masters", label: "Master's" },
                { value: "mphil-phd", label: "MPhil / PhD" },
                { value: OTHER_VALUE, label: "Other" },
              ],
            },
            specifyOther("studentEducationLevelOther", "studentEducationLevel"),
            { key: "studentLastQualification", type: "text", label: "Last Qualification" },
            { key: "studentInstitution", type: "text", label: "School / College / University" },
            { key: "studentClass", type: "text", label: "Current Class / Semester" },
          ],
        },
        {
          id: "student-courses",
          title: "Course Selection",
          fields: [
            {
              key: "studentCourses",
              type: "listChoice",
              label: "Course Selection",
              description: "Choose one or more courses.",
              list: "COURSES",
              isMultiple: true,
            },
          ],
        },
      ],
    },
    {
      value: "teacher",
      code: "TCH",
      label: "Teacher / Tutor Application",
      description: "Apply to teach or tutor with OEDF. Fresh candidates are welcome.",
      applicant: applicantOf("teacher"),
      recommendation: "APPOINTMENT_RECOMMENDATION",
      sections: [
        {
          id: "teacher-personal",
          title: "Personal & Contact Information",
          fields: personFields("teacher", ADULT_PERSON),
        },
        {
          id: "teacher-education",
          title: "Education",
          fields: [
            {
              key: "teacherQualification",
              type: "singleChoice",
              label: "Highest Educational Qualification",
              display: "select",
              options: QUALIFICATION_OPTIONS,
            },
            specifyOther("teacherQualificationOther", "teacherQualification"),
            { key: "teacherDegree", type: "text", label: "Degree / Certificate Details" },
            { key: "teacherInstitution", type: "text", label: "University / Institution" },
            { key: "teacherMajor", type: "text", label: "Major Subject" },
            { key: "teacherPassingYear", label: "Passing Year", ...PASSING_YEAR },
          ],
        },
        {
          id: "teacher-experience",
          title: "Experience & Preferences",
          fields: [
            {
              key: "teacherExperience",
              type: "longText",
              label: "Teaching Experience",
              isOptional: true,
            },
            {
              key: "teacherPreviousInstitution",
              type: "text",
              label: "Previous Institution",
              isOptional: true,
            },
            {
              key: "teacherSubjects",
              type: "listChoice",
              label: "Subjects Taught",
              list: "COURSE_CATEGORIES",
              isMultiple: true,
              isOptional: true,
            },
            { key: "teacherSpecialization", type: "text", label: "Teaching Specialization" },
            {
              key: "teacherLevel",
              type: "singleChoice",
              label: "Preferred Teaching Level",
              display: "select",
              options: [
                { value: "primary", label: "Primary" },
                { value: "middle", label: "Middle" },
                { value: "secondary", label: "Secondary" },
                { value: "higher-secondary", label: "Higher Secondary" },
                { value: "undergraduate", label: "Undergraduate" },
                { value: "postgraduate", label: "Postgraduate" },
                { value: OTHER_VALUE, label: "Other" },
              ],
            },
            specifyOther("teacherLevelOther", "teacherLevel"),
            {
              key: "teacherMode",
              type: "singleChoice",
              label: "Online / Physical Teaching Preference",
              options: MODE_OPTIONS,
            },
            { key: "teacherHours", type: "text", label: "Available Working Hours" },
            { key: "teacherExpectedSalaryPkr", label: "Expected Salary", ...RUPEES },
            {
              key: "teacherEmployment",
              type: "singleChoice",
              label: "Full-Time / Part-Time Preference",
              options: EMPLOYMENT_OPTIONS,
            },
          ],
        },
        {
          id: "teacher-documents",
          title: "Documents",
          fields: [
            { key: "teacherCv", label: "CV", ...DOCUMENT_FILE, formats: CV_FORMATS },
            { key: "teacherCnicFiles", label: "CNIC", ...DOCUMENT_FILE },
            { key: "teacherCertificates", label: "Educational Certificates", ...DOCUMENT_FILE },
            { key: "teacherTranscripts", label: "Academic Transcripts", ...DOCUMENT_FILE },
            {
              key: "teacherProfessionalCertificates",
              label: "Professional Certifications",
              ...DOCUMENT_FILE,
            },
            {
              key: "teacherExperienceLetters",
              label: "Experience Letters",
              isOptional: true,
              ...DOCUMENT_FILE,
            },
            { key: "teacherPhotograph", label: "Photograph", ...DOCUMENT_FILE },
          ],
        },
      ],
    },
    {
      value: "scholarship",
      code: "SCH",
      label: "Scholarship Application",
      description: "Ask for financial help with your studies. Handled confidentially.",
      isConfidential: true,
      createsAward: true,
      applicant: applicantOf("scholar"),
      sections: [
        {
          id: "scholar-personal",
          title: "Applicant Information",
          fields: personFields("scholar", STUDENT_PERSON),
        },
        {
          id: "scholar-guardian",
          title: "Guardian & Family",
          fields: [
            { key: "guardianName", type: "text", label: "Guardian Name" },
            {
              key: "guardianRelationship",
              type: "singleChoice",
              label: "Relationship",
              display: "select",
              options: [
                { value: "father", label: "Father" },
                { value: "mother", label: "Mother" },
                { value: "brother", label: "Brother" },
                { value: "sister", label: "Sister" },
                { value: "grandparent", label: "Grandparent" },
                { value: "uncle-aunt", label: "Uncle / Aunt" },
                { value: OTHER_VALUE, label: "Other" },
              ],
            },
            specifyOther("guardianRelationshipOther", "guardianRelationship"),
            { key: "guardianCnic", type: "cnic", label: "Guardian CNIC" },
            { key: "guardianOccupation", type: "text", label: "Occupation" },
            { key: "guardianMobile", type: "phone", label: "Guardian Mobile Number" },
            { key: "familyIncomePkr", label: "Family Monthly Income (PKR)", ...RUPEES },
            {
              key: "familySize",
              type: "number",
              label: "Family Size",
              isWhole: true,
              min: 1,
              placeholder: "Number of family members",
            },
          ],
        },
        {
          id: "scholar-academic",
          title: "Academic Records",
          fields: [
            { key: "scholarLastQualification", type: "text", label: "Last Qualification" },
            { key: "scholarMarks", type: "text", label: "Marks / Grade" },
            { key: "scholarPassingYear", label: "Passing Year", ...PASSING_YEAR },
            {
              key: "scholarInstitution",
              type: "text",
              label: "Current Educational Institution",
            },
          ],
        },
        {
          id: "scholar-request",
          title: "Scholarship Request",
          fields: [
            {
              key: "scholarshipCategory",
              type: "listChoice",
              label: "Scholarship Category",
              list: "SCHOLARSHIP_CATEGORIES",
            },
            {
              key: "assistanceReason",
              type: "longText",
              label: "Reason for Financial Assistance",
            },
            {
              key: "scholarDocuments",
              label: "Supporting Documents",
              description: "Result cards, income proof, CNIC / B-Form and any other documents.",
              maxFiles: 10,
              ...DOCUMENT_FILE,
            },
          ],
        },
      ],
    },
    {
      value: "volunteer",
      code: "VOL",
      label: "Academic Volunteer Application",
      description: "Give your time and skills to OEDF's academic programmes.",
      applicant: applicantOf("volunteer"),
      sections: [
        {
          id: "volunteer-personal",
          title: "Personal & Contact Information",
          fields: personFields("volunteer", ADULT_PERSON),
        },
        {
          id: "volunteer-details",
          title: "Volunteering",
          fields: [
            {
              key: "volunteerQualifications",
              type: "longText",
              label: "Educational Qualifications",
            },
            { key: "volunteerSkills", type: "longText", label: "Skills" },
            {
              key: "volunteerExperience",
              type: "longText",
              label: "Previous Experience",
              isOptional: true,
            },
            {
              key: "volunteerActivities",
              type: "multipleChoice",
              label: "Preferred Volunteer Activities",
              options: [
                { value: "teaching", label: "Teaching / Tutoring" },
                { value: "mentoring", label: "Mentoring" },
                { value: "exam-preparation", label: "Exam Preparation" },
                { value: "digital-literacy", label: "Digital Literacy" },
                { value: "event-support", label: "Event Support" },
                { value: "awareness-campaigns", label: "Awareness Campaigns" },
                { value: OTHER_VALUE, label: "Other" },
              ],
            },
            specifyOther("volunteerActivitiesOther", "volunteerActivities"),
            { key: "volunteerHours", type: "text", label: "Available Hours" },
            {
              key: "volunteerMode",
              type: "singleChoice",
              label: "Online / Physical Preference",
              options: MODE_OPTIONS,
            },
            { key: "volunteerMotivation", type: "longText", label: "Motivation Statement" },
          ],
        },
      ],
    },
  ],
};
