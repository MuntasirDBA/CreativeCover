import type {
  CoverData,
  CoursePreset,
  HistoryItem,
  StudentProfile,
} from "@/types/cover";

const KEYS = {
  draft: "baust_cover_draft_v1",
  profile: "baust_student_profile_v1",
  courses: "baust_course_presets_v1",
  history: "baust_cover_history_v1",
  localCoversCount: "creative_cover_my_count_v1",
};

export function loadLocalCoversCount(): number {
  return safeRead<number>(KEYS.localCoversCount, 0);
}

export function incrementLocalCoversCount(): number {
  const next = loadLocalCoversCount() + 1;
  safeWrite(KEYS.localCoversCount, next);
  return next;
}

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadDraft(): Partial<CoverData> | null {
  return safeRead<Partial<CoverData> | null>(KEYS.draft, null);
}

export function saveDraft(data: CoverData): void {
  safeWrite(KEYS.draft, data);
}

export function loadProfile(): StudentProfile | null {
  return safeRead<StudentProfile | null>(KEYS.profile, null);
}

export function saveProfile(profile: StudentProfile): boolean {
  return safeWrite(KEYS.profile, profile);
}

export function extractProfileFromCover(data: CoverData): StudentProfile {
  return {
    universitySlug: data.universitySlug,
    universityName: data.universityName,
    universitySubtitle: data.universitySubtitle,
    departmentHeader: data.departmentHeader,
    studentName: data.studentName,
    studentId: data.studentId,
    studentDept: data.studentDept,
    levelTerm: data.levelTerm,
    section: data.section,
    session: data.session,
    customLogoDataUrl: data.customLogoDataUrl || undefined,
  };
}

export function loadCourses(): CoursePreset[] {
  return safeRead<CoursePreset[]>(KEYS.courses, []);
}

export function saveCourses(courses: CoursePreset[]): boolean {
  return safeWrite(KEYS.courses, courses);
}

export function loadHistory(): HistoryItem[] {
  return safeRead<HistoryItem[]>(KEYS.history, []);
}

export function pushHistory(data: CoverData): HistoryItem[] {
  const current = loadHistory();
  const label = [
    data.courseCode.trim(),
    data.reportTitle.trim() || data.docType,
  ]
    .filter(Boolean)
    .join(" — ");

  // Avoid duplicate consecutive entries with identical title + course + date
  const trimmed = current.filter(
    (item) =>
      !(
        item.data.courseCode === data.courseCode &&
        item.data.reportTitle === data.reportTitle &&
        item.data.submissionDate === data.submissionDate
      )
  );

  const next: HistoryItem[] = [
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      savedAt: Date.now(),
      label: label || "Untitled Cover Page",
      data,
    },
    ...trimmed,
  ].slice(0, 20);

  safeWrite(KEYS.history, next);
  return next;
}

export function deleteHistoryItem(id: string): HistoryItem[] {
  const next = loadHistory().filter((item) => item.id !== id);
  safeWrite(KEYS.history, next);
  return next;
}

export function encodeSharePayload(data: CoverData): string {
  // Share template/course/university/instructor without personal student name/ID
  // so classmates can fill their own name & ID
  const shared: Partial<CoverData> = {
    universitySlug: data.universitySlug,
    universityName: data.universityName,
    universitySubtitle: data.universitySubtitle,
    departmentHeader: data.departmentHeader,
    docType: data.docType,
    customDocType: data.customDocType,
    experimentNo: data.experimentNo,
    dateOfExperiment: data.dateOfExperiment,
    reportTitle: data.reportTitle,
    reportSubtitle: data.reportSubtitle,
    courseCode: data.courseCode,
    courseTitle: data.courseTitle,
    instructorName: data.instructorName,
    instructorTitle: data.instructorTitle,
    instructorDept: data.instructorDept,
    hasSecondInstructor: data.hasSecondInstructor,
    instructor2Name: data.instructor2Name,
    instructor2Title: data.instructor2Title,
    instructor2Dept: data.instructor2Dept,
    submissionDate: data.submissionDate,
    template: data.template,
    accentColor: data.accentColor,
    fontFamily: data.fontFamily,
    showBorder: data.showBorder,
    borderDesign: data.borderDesign,
    showDocTypeBox: data.showDocTypeBox,
    docTypeBoxFilled: data.docTypeBoxFilled,
    docTypeBoxColor: data.docTypeBoxColor,
    showCourseBox: data.showCourseBox,
    courseBoxBorderColor: data.courseBoxBorderColor,
    courseBoxBgColor: data.courseBoxBgColor,
    banglaMode: data.banglaMode,
    textSizes: data.textSizes,
  };
  const json = JSON.stringify(shared);
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeSharePayload(
  encoded: string
): Partial<CoverData> | null {
  try {
    const padded = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as Partial<CoverData>;
  } catch {
    return null;
  }
}

export function exportWorkspaceBackup(): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      profile: loadProfile(),
      courses: loadCourses(),
      history: loadHistory(),
    },
    null,
    2
  );
}

export function importWorkspaceBackup(rawJson: string): {
  profile: StudentProfile | null;
  courses: CoursePreset[];
  history: HistoryItem[];
} {
  const parsed = JSON.parse(rawJson) as {
    profile?: StudentProfile | null;
    courses?: CoursePreset[];
    history?: HistoryItem[];
  };
  if (parsed.profile) saveProfile(parsed.profile);
  if (Array.isArray(parsed.courses)) saveCourses(parsed.courses);
  if (Array.isArray(parsed.history)) safeWrite(KEYS.history, parsed.history);
  return {
    profile: loadProfile(),
    courses: loadCourses(),
    history: loadHistory(),
  };
}
