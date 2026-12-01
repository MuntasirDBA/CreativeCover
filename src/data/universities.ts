import type {
  BorderDesign,
  CoverData,
  FontChoice,
  TemplateId,
  TextSizes,
} from "@/types/cover";
import { BD_UNIVERSITIES, type BdUniversityEntry } from "./bdUniversities";

export { BD_UNIVERSITIES, type BdUniversityEntry };

export interface UniversityPreset {
  slug: string;
  code: string;
  name: string;
  subtitle: string;
  logoPath?: string;
  defaultColor: string;
  defaultDept?: string;
  departments: string[];
}

export const BAUST_DEPARTMENTS = [
  "Department of Computer Science and Engineering (CSE)",
  "Department of Electrical and Electronic Engineering (EEE)",
  "Department of Mechanical Engineering (ME)",
  "Department of Industrial and Production Engineering (IPE)",
  "Department of Civil Engineering (CE)",
  "Department of Business Administration (BBA)",
  "Department of English",
  "Department of Arts and Sciences",
];

export const UNIVERSITIES: UniversityPreset[] = [
  {
    slug: "bangladesh-army-university-of-science-and-technology-baust-saidpur",
    code: "BAUST",
    name: "Bangladesh Army University of Science and Technology (BAUST), Saidpur",
    subtitle: "Saidpur Cantonment, Nilphamari-5310, Bangladesh",
    logoPath: "/logos/baust.png",
    defaultColor: "#14532d",
    defaultDept: "Department of Computer Science and Engineering (CSE)",
    departments: BAUST_DEPARTMENTS,
  },
  {
    slug: "baust-khulna",
    code: "BAUST (Khulna)",
    name: "Bangladesh Army University of Science and Technology (BAUST), Khulna",
    subtitle: "Jahanabad Cantonment, Khulna, Bangladesh",
    logoPath: "/logos/bd/BAUST_Khulna.webp",
    defaultColor: "#14532d",
    defaultDept: "Department of Computer Science and Engineering (CSE)",
    departments: [
      "Department of Computer Science and Engineering (CSE)",
      "Department of Electrical and Electronic Engineering (EEE)",
      "Department of Civil Engineering (CE)",
      "Department of Business Administration (BBA)",
      "Department of English",
    ],
  },
  {
    slug: "bangladesh-army-international-university-of-science-technology-baiust-comilla",
    code: "BAIUST",
    name: "Bangladesh Army International University of Science and Technology (BAIUST)",
    subtitle: "Cumilla Cantonment, Cumilla, Bangladesh",
    logoPath: "/logos/bd/BAIUST.png",
    defaultColor: "#14532d",
    defaultDept: "Department of Computer Science and Engineering (CSE)",
    departments: [
      "Department of Computer Science and Engineering (CSE)",
      "Department of Electrical and Electronic Engineering (EEE)",
      "Department of Civil Engineering (CE)",
      "Department of Business Administration (BBA)",
      "Department of English",
      "Department of Law",
    ],
  },
  {
    slug: "bangladesh-army-university-of-engineering-and-technology-bauet-qadirabad",
    code: "BAUET",
    name: "Bangladesh Army University of Engineering and Technology (BAUET)",
    subtitle: "Qadirabad Cantonment, Natore, Bangladesh",
    logoPath: "/logos/bd/BAUET.jpg",
    defaultColor: "#14532d",
    defaultDept: "Department of Computer Science and Engineering (CSE)",
    departments: [
      "Department of Computer Science and Engineering (CSE)",
      "Department of Electrical and Electronic Engineering (EEE)",
      "Department of Civil Engineering (CE)",
      "Department of Information and Communication Engineering (ICE)",
      "Department of Mechanical Engineering (ME)",
      "Department of Business Administration (BBA)",
      "Department of Law and Justice",
      "Department of English",
    ],
  },
  {
    slug: "bangladesh-university-of-professionals-bup",
    code: "BUP",
    name: "Bangladesh University of Professionals (BUP)",
    subtitle: "Mirpur Cantonment, Dhaka-1216, Bangladesh",
    logoPath: "/logos/bd/BUP.png",
    defaultColor: "#14532d",
    defaultDept: "Department of Information and Communication Technology (ICT)",
    departments: [
      "Department of Information and Communication Technology (ICT)",
      "Department of Computer Science and Engineering (CSE)",
      "Department of Business Administration",
      "Department of Economics",
      "Department of International Relations",
      "Department of Law",
    ],
  },
  {
    slug: "military-institute-of-science-and-technology-mist",
    code: "MIST",
    name: "Military Institute of Science and Technology (MIST)",
    subtitle: "Mirpur Cantonment, Dhaka-1216, Bangladesh",
    logoPath: "/logos/bd/MIST.png",
    defaultColor: "#1e3a8a",
    defaultDept: "Department of Computer Science and Engineering (CSE)",
    departments: [
      "Department of Computer Science and Engineering (CSE)",
      "Department of Electrical, Electronic and Communication Engineering (EECE)",
      "Department of Mechanical Engineering (ME)",
      "Department of Civil Engineering (CE)",
      "Department of Aeronautical Engineering (AE)",
      "Department of Industrial and Production Engineering (IPE)",
    ],
  },
];

export const TEMPLATE_LIST: {
  id: TemplateId;
  name: string;
  tagline: string;
  badge?: string;
}[] = [
  {
    id: "engineering",
    name: "Engineering & Lab",
    tagline: "Structured top header & crisp metadata table for CSE/EEE/ME",
    badge: "BAUST Pick",
  },
  {
    id: "legacy",
    name: "Legacy Mode",
    tagline:
      "Classic BAUST Word format — adapts automatically for Assignment & Lab Report",
    badge: "Classic",
  },
  {
    id: "military-crest",
    name: "Army Crest Formal",
    tagline: "Ornamental gold-accent rule, framed crest & formal academic seal",
    badge: "New",
  },
  {
    id: "classic",
    name: "Classic Academic",
    tagline: "Double border, centered crest & formal serif layout",
    badge: "Popular",
  },
  {
    id: "bordered-card",
    name: "Boxed Grid Formal",
    tagline: "Structured bordered cards for course, student & teacher blocks",
    badge: "New",
  },
  {
    id: "split-accent",
    name: "Two-Tone Ribbon",
    tagline: "Bold top & bottom accent bands with clean open workspace",
    badge: "New",
  },
  {
    id: "serif-heritage",
    name: "University Heritage",
    tagline: "Ornate double-ruled crest header with tinted course card",
    badge: "New",
  },
  {
    id: "modern",
    name: "Modern Sidebar",
    tagline: "Bold left accent bar, left-aligned clean layout",
  },
  {
    id: "minimal",
    name: "Minimalist Clean",
    tagline: "Borderless airy typography for digital PDF submissions",
  },
  {
    id: "executive",
    name: "Executive Banner",
    tagline: "Solid color institutional header band with crisp grid",
  },
  {
    id: "bangla-traditional",
    name: "বাংলা (Traditional)",
    tagline: "Localized Bangla headings & Noto Serif Bengali typography",
  },
];

export const ACCENT_COLORS = [
  { name: "BAUST Olive Green", hex: "#14532d" },
  { name: "Army Emerald", hex: "#065f46" },
  { name: "Classic Black", hex: "#111827" },
  { name: "Deep Navy", hex: "#0f172a" },
  { name: "Academic Blue", hex: "#1e40af" },
  { name: "Crimson", hex: "#7f1d1d" },
  { name: "Teal", hex: "#0f766e" },
  { name: "Warm Bronze", hex: "#6b471f" },
];

export const INSTRUCTOR_TITLES = [
  "Lecturer",
  "Senior Lecturer",
  "Assistant Professor",
  "Associate Professor",
  "Professor",
  "Adjunct Faculty",
  "Teaching Assistant",
];

export const FONT_OPTIONS: {
  id: FontChoice;
  label: string;
  category: string;
}[] = [
  { id: "times", label: "Times New Roman", category: "Academic Serif" },
  { id: "eb-garamond", label: "EB Garamond", category: "Book Serif" },
  { id: "merriweather", label: "Merriweather", category: "Editorial Serif" },
  { id: "playfair", label: "Playfair Display", category: "Formal Serif" },
  { id: "georgia", label: "Georgia", category: "Classic Serif" },
  { id: "inter", label: "Inter", category: "Modern Sans" },
  { id: "roboto", label: "Roboto", category: "Technical Sans" },
  { id: "poppins", label: "Poppins", category: "Geometric Sans" },
  { id: "helvetica", label: "Arial / Helvetica", category: "Clean Sans" },
  { id: "noto-bengali", label: "বাংলা (Noto Serif Bengali)", category: "Bangla" },
];

export const BORDER_DESIGNS: { id: BorderDesign; label: string }[] = [
  { id: "auto", label: "Match Theme" },
  { id: "double", label: "Double Frame" },
  { id: "thick-thin", label: "Thick + Thin" },
  { id: "single", label: "Single Crisp" },
  { id: "corner-brackets", label: "Corner Brackets" },
  { id: "dashed", label: "Dashed Technical" },
  { id: "left-bar", label: "Left Accent Bar" },
  { id: "top-bottom", label: "Top & Bottom Bars" },
  { id: "none", label: "No Border" },
];

export const DEFAULT_TEXT_SIZES: TextSizes = {
  universityName: 21,
  universitySubtitle: 13,
  departmentHeader: 14,
  docType: 14,
  reportSubtitle: 14,
  reportTitle: 24,
  courseInfo: 15,
  metaRow: 13.5,
  submittedHeader: 12.5,
  studentInfo: 14,
  instructorInfo: 14,
  submissionDate: 15,
  declarationText: 16,
};

export function formatTodayDate(): string {
  const now = new Date();
  return now.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function getDefaultCoverData(
  univSlug?: string,
  submissionDate = ""
): CoverData {
  const preset =
    UNIVERSITIES.find((u) => u.slug === univSlug) ?? UNIVERSITIES[0];

  return {
    universitySlug: preset.slug,
    universityName: preset.name,
    universitySubtitle: preset.subtitle,
    showUniversityName: true,
    showLogo: true,
    customLogoDataUrl: "",
    logoSize: 100,
    watermarkLogo: false,

    departmentHeader:
      preset.defaultDept ??
      "Department of Computer Science and Engineering (CSE)",
    docType: "Assignment",
    customDocType: "Assignment",
    experimentNo: "01",
    dateOfExperiment: "",
    reportTitle: "Design and Analysis of Divide-and-Conquer Algorithms",
    reportSubtitle: "Assignment No: 01",

    courseCode: "CSE 3101",
    courseTitle: "Design and Analysis of Algorithms",

    showDocTypeBox: true,
    docTypeBoxFilled: true,
    docTypeBoxColor: "",
    showCourseBox: true,
    courseBoxBorderColor: "",
    courseBoxBgColor: "",

    isGroup: false,
    studentName: "",
    studentId: "",
    studentDept: "CSE",
    levelTerm: "Level 3, Term I",
    section: "A",
    session: "2023-24",
    groupMembers: [
      { id: "m1", name: "", studentId: "" },
      { id: "m2", name: "", studentId: "" },
    ],

    instructorName: "",
    instructorTitle: "Lecturer",
    instructorDept: `Department of CSE, ${preset.code}`,

    hasSecondInstructor: false,
    instructor2Name: "",
    instructor2Title: "Lecturer",
    instructor2Dept: `Department of CSE, ${preset.code}`,

    submissionDate,

    includeDeclaration: false,
    declarationText: "",

    template: "engineering",
    accentColor: preset.defaultColor,
    fontFamily: "times",
    showBorder: true,
    borderDesign: "auto",
    banglaMode: false,

    textSizes: { ...DEFAULT_TEXT_SIZES },
  };
}

/**
 * Resolve logo path for either an Army university preset or a BD university from the "Others" catalog.
 */
export function findUniversityLogoPath(univSlug: string): string | null {
  const preset = UNIVERSITIES.find((u) => u.slug === univSlug);
  if (preset?.logoPath) return preset.logoPath;
  const bd = BD_UNIVERSITIES.find((u) => u.slug === univSlug);
  return bd?.logoPath ?? null;
}

/**
 * Search Bangladesh universities by short name or full name with prefix-first ranking.
 */
export function searchBdUniversities(
  query: string,
  limit = 16
): BdUniversityEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return BD_UNIVERSITIES.slice(0, limit);

  const scored: { item: BdUniversityEntry; score: number }[] = [];
  for (const u of BD_UNIVERSITIES) {
    const shortLower = u.shortName.toLowerCase();
    const rawLower = u.rawCode.replace(/_/g, " ").toLowerCase();
    const nameLower = u.name.toLowerCase();

    let score = 0;
    if (shortLower === q || rawLower === q) score = 100;
    else if (shortLower.startsWith(q) || rawLower.startsWith(q)) score = 80;
    else if (nameLower.startsWith(q)) score = 60;
    else if (
      nameLower.split(/[\s,()-]+/).some((w) => w.startsWith(q))
    ) {
      score = 45;
    } else if (shortLower.includes(q) || rawLower.includes(q)) {
      score = 35;
    } else if (nameLower.includes(q)) {
      score = 20;
    }

    if (score > 0) scored.push({ item: u, score });
  }

  scored.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
  return scored.slice(0, limit).map((s) => s.item);
}
