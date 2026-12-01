export type TemplateId =
  | "legacy"
  | "classic"
  | "engineering"
  | "military-crest"
  | "bordered-card"
  | "split-accent"
  | "serif-heritage"
  | "modern"
  | "minimal"
  | "executive"
  | "bangla-traditional";

export type DocumentType =
  | "Assignment"
  | "Lab Report"
  | "Term Paper"
  | "Project Report"
  | "Case Study"
  | "Thesis Proposal"
  | "Custom";

export type FontChoice =
  | "times"
  | "eb-garamond"
  | "merriweather"
  | "playfair"
  | "georgia"
  | "inter"
  | "roboto"
  | "poppins"
  | "helvetica"
  | "noto-bengali";

export type BorderDesign =
  | "auto"
  | "none"
  | "single"
  | "double"
  | "thick-thin"
  | "corner-brackets"
  | "dashed"
  | "left-bar"
  | "top-bottom";

export interface GroupMember {
  id: string;
  name: string;
  studentId: string;
}

export interface TextSizes {
  universityName: number;
  universitySubtitle: number;
  departmentHeader: number;
  docType: number;
  reportSubtitle: number;
  reportTitle: number;
  courseInfo: number;
  metaRow: number;
  submittedHeader: number;
  studentInfo: number;
  instructorInfo: number;
  submissionDate: number;
  declarationText: number;
}

export interface CoverData {
  universitySlug: string;
  universityName: string;
  universitySubtitle: string;
  showUniversityName: boolean;
  showLogo: boolean;
  customLogoDataUrl: string;
  logoSize: number; // px in 794px A4 canvas
  watermarkLogo: boolean;

  departmentHeader: string;
  docType: DocumentType;
  customDocType: string;
  experimentNo: string;
  dateOfExperiment: string;
  reportTitle: string;
  reportSubtitle: string;

  courseCode: string;
  courseTitle: string;

  // Box / Badge styling controls
  showDocTypeBox: boolean;
  docTypeBoxFilled: boolean;
  docTypeBoxColor: string; // "" means follow accentColor
  showCourseBox: boolean;
  courseBoxBorderColor: string; // "" means default/accent
  courseBoxBgColor: string; // "" means default soft tint

  isGroup: boolean;
  studentName: string;
  studentId: string;
  studentDept: string;
  levelTerm: string;
  section: string;
  session: string;
  groupMembers: GroupMember[];

  instructorName: string;
  instructorTitle: string;
  instructorDept: string;

  hasSecondInstructor: boolean;
  instructor2Name: string;
  instructor2Title: string;
  instructor2Dept: string;

  submissionDate: string;

  includeDeclaration: boolean;
  declarationText: string;

  template: TemplateId;
  accentColor: string;
  fontFamily: FontChoice;
  showBorder: boolean;
  borderDesign: BorderDesign;
  banglaMode: boolean;

  textSizes: TextSizes;
}

export interface CoursePreset {
  id: string;
  courseCode: string;
  courseTitle: string;
  instructorName: string;
  instructorTitle: string;
  instructorDept: string;
  hasSecondInstructor?: boolean;
  instructor2Name?: string;
  instructor2Title?: string;
  instructor2Dept?: string;
  createdAt: number;
}

export interface StudentProfile {
  universitySlug: string;
  universityName: string;
  universitySubtitle: string;
  departmentHeader: string;
  studentName: string;
  studentId: string;
  studentDept: string;
  levelTerm: string;
  section: string;
  session: string;
  customLogoDataUrl?: string;
}

export interface HistoryItem {
  id: string;
  savedAt: number;
  label: string;
  data: CoverData;
}
