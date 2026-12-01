"use client";

import React, { useRef, useState } from "react";
import {
  BookOpen,
  Building2,
  Calendar,
  FileText,
  GraduationCap,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  ACCENT_COLORS,
  BORDER_DESIGNS,
  DEFAULT_TEXT_SIZES,
  FONT_OPTIONS,
  INSTRUCTOR_TITLES,
  TEMPLATE_LIST,
  UNIVERSITIES,
  findUniversityLogoPath,
  formatTodayDate,
  searchBdUniversities,
  type BdUniversityEntry,
} from "@/data/universities";
import type {
  BorderDesign,
  CoverData,
  CoursePreset,
  DocumentType,
  FontChoice,
  StudentProfile,
  TextSizes,
} from "@/types/cover";

interface CoverFormProps {
  data: CoverData;
  onChange: (updater: (prev: CoverData) => CoverData) => void;
  courses: CoursePreset[];
  onSaveCourse: () => void;
  onApplyCourse: (course: CoursePreset) => void;
  profile: StudentProfile | null;
  onSaveProfile: () => void;
  onLoadProfile: () => void;
}

const DOC_TYPES: DocumentType[] = [
  "Assignment",
  "Lab Report",
  "Term Paper",
  "Project Report",
  "Case Study",
  "Thesis Proposal",
  "Custom",
];

const inputClass =
  "w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-[15px] text-neutral-900 placeholder:text-neutral-400 shadow-xs focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15 transition";

const labelClass =
  "block text-xs font-semibold uppercase tracking-wide text-neutral-600";

function SizeSlider({
  label = "Size",
  value,
  min,
  max,
  step = 0.5,
  onChange,
}: {
  label?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="flex items-center gap-2 mt-1.5">
      <span className="text-[11px] font-medium text-neutral-500 whitespace-nowrap">
        {label}
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 accent-emerald-800 cursor-pointer"
      />
      <span className="text-[11px] font-bold text-emerald-900 tabular-nums w-10 text-right shrink-0">
        {value}px
      </span>
    </div>
  );
}

function DesignationField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  const isCustom = value !== "" && !INSTRUCTOR_TITLES.includes(value);
  return (
    <div>
      <label className={`${labelClass} mb-1.5`}>{label}</label>
      <select
        value={isCustom ? "__custom__" : value}
        onChange={(e) => {
          if (e.target.value === "__custom__") {
            if (!isCustom) onChange("");
          } else {
            onChange(e.target.value);
          }
        }}
        className={inputClass}
      >
        {INSTRUCTOR_TITLES.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
        <option value="__custom__">Custom</option>
      </select>
      {(isCustom || value === "") && (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClass} mt-1.5`}
          placeholder="Type custom designation..."
        />
      )}
    </div>
  );
}

export function CoverForm({
  data,
  onChange,
  courses,
  onSaveCourse,
  onApplyCourse,
  profile,
  onSaveProfile,
  onLoadProfile,
}: CoverFormProps) {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [univQuery, setUnivQuery] = useState("");
  const [univDropdownOpen, setUnivDropdownOpen] = useState(false);

  const isOtherMode =
    data.universitySlug === "other" || data.universitySlug.startsWith("bd-");

  const activeUniv = UNIVERSITIES.find((u) => u.slug === data.universitySlug);
  const activeLogoPreview =
    data.customLogoDataUrl || findUniversityLogoPath(data.universitySlug);
  const matchingBdUnivs = searchBdUniversities(univQuery, 18);

  const sizes: TextSizes = {
    ...DEFAULT_TEXT_SIZES,
    ...(data.textSizes ?? {}),
  };

  const handleUniversityChange = (slug: string) => {
    const preset = UNIVERSITIES.find((u) => u.slug === slug);
    if (!preset) return;
    setUnivDropdownOpen(false);
    setUnivQuery("");
    onChange((prev) => ({
      ...prev,
      universitySlug: preset.slug,
      universityName: preset.name,
      universitySubtitle: preset.subtitle,
      accentColor: preset.defaultColor,
      departmentHeader: preset.defaultDept ?? prev.departmentHeader,
      instructorDept: `Department of ${prev.studentDept || "CSE"}, ${preset.code}`,
      instructor2Dept: `Department of ${prev.studentDept || "CSE"}, ${preset.code}`,
    }));
  };

  const handleActivateOthers = () => {
    setUnivDropdownOpen(true);
    if (!isOtherMode) {
      setUnivQuery("");
      onChange((prev) => ({
        ...prev,
        universitySlug: "other",
      }));
    }
  };

  const handleSelectBdUniversity = (entry: BdUniversityEntry) => {
    setUnivQuery(entry.name);
    setUnivDropdownOpen(false);
    onChange((prev) => ({
      ...prev,
      universitySlug: entry.slug,
      universityName: entry.name,
      universitySubtitle: "",
      instructorDept: `Department of ${prev.studentDept || "CSE"}, ${entry.shortName}`,
      instructor2Dept: `Department of ${prev.studentDept || "CSE"}, ${entry.shortName}`,
    }));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange((prev) => ({
          ...prev,
          customLogoDataUrl: reader.result as string,
          showLogo: true,
        }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const updateField = <K extends keyof CoverData>(
    key: K,
    value: CoverData[K]
  ) => {
    onChange((prev) => ({ ...prev, [key]: value }));
  };

  const updateSize = <K extends keyof TextSizes>(key: K, val: number) => {
    onChange((prev) => ({
      ...prev,
      textSizes: {
        ...DEFAULT_TEXT_SIZES,
        ...(prev.textSizes ?? {}),
        [key]: val,
      },
    }));
  };

  const resetAllSizes = () => {
    onChange((prev) => ({
      ...prev,
      textSizes: { ...DEFAULT_TEXT_SIZES },
      logoSize: 100,
    }));
  };

  return (
    <div className="space-y-4 pb-24 lg:pb-8">
      {/* QUICK ON-THE-GO BAR: PROFILE + SAVED COURSES */}
      <section className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-900">
              On-the-Go Quick Fill
            </p>
            <p className="text-xs text-emerald-800/80">
              Save your profile &amp; courses once — fill future cover pages in 1 tap.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {profile && (
              <button
                type="button"
                onClick={onLoadProfile}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-emerald-900 border border-emerald-200 shadow-xs hover:bg-emerald-100/60 active:scale-[0.98] transition"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Fill My Profile
              </button>
            )}
            <button
              type="button"
              onClick={onSaveProfile}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-900 active:scale-[0.98] transition"
            >
              <Save className="h-3.5 w-3.5" />
              Save My Info
            </button>
          </div>
        </div>

        {courses.length > 0 && (
          <div className="mt-3 pt-3 border-t border-emerald-200/70">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-900/80 mb-2">
              Saved Courses (Tap to fill course &amp; teacher)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {courses.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onApplyCourse(c)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-800 border border-emerald-200 hover:border-emerald-700 hover:text-emerald-900 transition"
                >
                  <BookOpen className="h-3 w-3 text-emerald-700" />
                  <span className="font-bold">{c.courseCode}</span>
                  {c.instructorName && (
                    <span className="text-neutral-500">· {c.instructorName}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* SECTION 1: UNIVERSITY & DEPARTMENT */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-neutral-900 font-bold text-sm">
            <Building2 className="h-4 w-4 text-emerald-800" />
            University &amp; Department
          </div>
          <button
            type="button"
            onClick={resetAllSizes}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-1 text-[11px] font-semibold text-neutral-600 hover:bg-neutral-100"
            title="Reset all text & logo sizes to default"
          >
            <RotateCcw className="h-3 w-3" />
            Reset Sizes
          </button>
        </div>

        <div>
          <label className={`${labelClass} mb-1.5`}>Select University</label>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {UNIVERSITIES.map((u) => {
              const active = data.universitySlug === u.slug;
              return (
                <button
                  key={u.slug}
                  type="button"
                  onClick={() => handleUniversityChange(u.slug)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition ${
                    active
                      ? "bg-emerald-800 text-white border-emerald-800"
                      : "bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-neutral-400"
                  }`}
                >
                  {u.code}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleActivateOthers}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition ${
                isOtherMode
                  ? "bg-emerald-800 text-white border-emerald-800"
                  : "bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-neutral-400"
              }`}
            >
              Others (All BD Univs)
            </button>
          </div>

          {isOtherMode && (
            <div className="relative mt-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-2">
              <label className={`${labelClass} text-emerald-900`}>
                Search Bangladesh University (Name or Short Code)
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                <input
                  type="text"
                  value={univQuery}
                  onFocus={() => setUnivDropdownOpen(true)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setUnivQuery(val);
                    setUnivDropdownOpen(true);
                  }}
                  className={`${inputClass} pl-9 pr-8`}
                  placeholder="Type e.g. DU, BUET, NSU, BRACU, Rajshahi..."
                />
                {univQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setUnivQuery("");
                      setUnivDropdownOpen(true);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                    title="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {univDropdownOpen && (
                <div className="max-h-60 overflow-y-auto rounded-xl border border-neutral-200 bg-white shadow-lg divide-y divide-neutral-100">
                  {matchingBdUnivs.length > 0 ? (
                    matchingBdUnivs.map((entry) => (
                      <button
                        key={entry.slug}
                        type="button"
                        onClick={() => handleSelectBdUniversity(entry)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-emerald-50/70 transition"
                      >
                        {entry.logoPath ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={entry.logoPath}
                            alt=""
                            className="h-7 w-7 object-contain shrink-0 rounded bg-white border border-neutral-100 p-0.5"
                          />
                        ) : (
                          <div className="h-7 w-7 rounded bg-neutral-100 border border-neutral-200 flex items-center justify-center text-[10px] font-bold text-neutral-500 shrink-0">
                            {entry.shortName.slice(0, 3)}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-900 shrink-0">
                              {entry.shortName}
                            </span>
                            <span className="text-[10px] font-medium text-neutral-400 shrink-0">
                              {entry.type}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-neutral-900 truncate mt-0.5">
                            {entry.name}
                          </p>
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-2.5 text-xs text-neutral-500">
                      No match in catalog — you can type your university name directly below.
                    </div>
                  )}
                </div>
              )}
              <p className="text-[11px] text-emerald-900/75">
                Start typing a short name (DU, KUET, AIUB, DIU) or university name to auto-fetch its name &amp; official crest.
              </p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={`${labelClass} mb-1.5`}>University Name</label>
            <input
              type="text"
              value={data.universityName}
              onChange={(e) => updateField("universityName", e.target.value)}
              className={inputClass}
              placeholder="Bangladesh Army University of Science and Technology (BAUST), Saidpur"
            />
            <SizeSlider
              label="Univ Name Size"
              value={sizes.universityName}
              min={14}
              max={32}
              onChange={(v) => updateSize("universityName", v)}
            />
          </div>
          <div>
            <label className={`${labelClass} mb-1.5`}>Campus / Subtitle</label>
            <input
              type="text"
              value={data.universitySubtitle}
              onChange={(e) => updateField("universitySubtitle", e.target.value)}
              className={inputClass}
              placeholder="Saidpur Cantonment, Nilphamari"
            />
            <SizeSlider
              label="Subtitle Size"
              value={sizes.universitySubtitle}
              min={9}
              max={20}
              onChange={(v) => updateSize("universitySubtitle", v)}
            />
          </div>
        </div>

        <div>
          <label className={`${labelClass} mb-1.5`}>Department Header</label>
          <input
            type="text"
            value={data.departmentHeader}
            onChange={(e) => updateField("departmentHeader", e.target.value)}
            className={inputClass}
            placeholder="Department of Computer Science and Engineering (CSE)"
          />
          <SizeSlider
            label="Department Size"
            value={sizes.departmentHeader}
            min={10}
            max={22}
            onChange={(v) => updateSize("departmentHeader", v)}
          />
          {activeUniv && activeUniv.departments.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {activeUniv.departments.map((dept) => {
                const shortMatch = dept.match(/\(([^)]+)\)/);
                const chipLabel = shortMatch
                  ? shortMatch[1]
                  : dept.replace("Department of ", "");
                const active = data.departmentHeader === dept;
                return (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => updateField("departmentHeader", dept)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition ${
                      active
                        ? "bg-emerald-800 text-white border-emerald-800"
                        : "bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-neutral-400"
                    }`}
                  >
                    {chipLabel}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* UNIVERSITY / CUSTOM DEPARTMENT LOGO BAR */}
        <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-neutral-200/80 bg-neutral-50/70 px-3 py-2.5">
          {activeLogoPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={activeLogoPreview}
              alt="Active Crest"
              className="h-9 w-9 rounded-lg border border-neutral-200 bg-white object-contain p-0.5 shrink-0"
            />
          ) : (
            <div className="h-9 w-9 rounded-lg border border-dashed border-neutral-300 bg-white flex items-center justify-center text-[10px] font-semibold text-neutral-400 shrink-0">
              Logo
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-neutral-800">
              {data.customLogoDataUrl
                ? "Custom / Department Logo Active"
                : "University / Department Logo"}
            </p>
            <p className="text-[11px] text-neutral-500">
              Need a department-specific crest? Upload a custom logo.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 shadow-2xs hover:bg-neutral-100 transition"
            >
              <Upload className="h-3.5 w-3.5 text-emerald-800" />
              Upload Custom / Dept Logo
            </button>
            {data.customLogoDataUrl && (
              <button
                type="button"
                onClick={() => updateField("customLogoDataUrl", "")}
                className="text-xs font-semibold text-red-600 hover:underline"
              >
                Use Univ Logo
              </button>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 2: ASSIGNMENT / LAB REPORT & COURSE */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-neutral-900 font-bold text-sm">
            <FileText className="h-4 w-4 text-emerald-800" />
            Assignment / Lab Report &amp; Course
          </div>
          <button
            type="button"
            onClick={onSaveCourse}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 transition"
          >
            <Plus className="h-3.5 w-3.5" />
            Save Course
          </button>
        </div>

        <div>
          <label className={`${labelClass} mb-1.5`}>Document Type</label>
          <div className="flex flex-wrap gap-1.5">
            {DOC_TYPES.map((t) => {
              const selected = data.docType === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => updateField("docType", t)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition ${
                    selected
                      ? "bg-neutral-900 text-white border-neutral-900"
                      : "bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-neutral-400"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
          <SizeSlider
            label="Badge Size"
            value={sizes.docType}
            min={10}
            max={24}
            onChange={(v) => updateSize("docType", v)}
          />
          <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200/80 bg-neutral-50/70 px-3 py-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-800 cursor-pointer">
              <input
                type="checkbox"
                checked={data.showDocTypeBox ?? true}
                onChange={(e) =>
                  updateField("showDocTypeBox", e.target.checked)
                }
                className="accent-emerald-800"
              />
              Show Box
            </label>
            {(data.showDocTypeBox ?? true) && (
              <>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.docTypeBoxFilled ?? true}
                    onChange={(e) =>
                      updateField("docTypeBoxFilled", e.target.checked)
                    }
                    className="accent-emerald-800"
                  />
                  Filled
                </label>
                <div className="flex items-center gap-1.5 ml-auto">
                  <span className="text-[11px] text-neutral-500">Box Color</span>
                  <input
                    type="color"
                    value={data.docTypeBoxColor || data.accentColor}
                    onChange={(e) =>
                      updateField("docTypeBoxColor", e.target.value)
                    }
                    className="h-6 w-8 cursor-pointer rounded border border-neutral-200 bg-white p-0.5"
                    title="Document Type Box Color"
                  />
                  {data.docTypeBoxColor && (
                    <button
                      type="button"
                      onClick={() => updateField("docTypeBoxColor", "")}
                      className="text-[11px] font-semibold text-neutral-500 hover:text-neutral-900"
                    >
                      Auto
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {data.docType === "Custom" && (
          <div>
            <label className={`${labelClass} mb-1.5`}>Custom Document Label</label>
            <input
              type="text"
              value={data.customDocType}
              onChange={(e) => updateField("customDocType", e.target.value)}
              className={inputClass}
              placeholder="e.g., Sessional Evaluation / Field Report"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={`${labelClass} mb-1.5`}>
              {data.docType === "Lab Report"
                ? "Lab / Report Label"
                : "Assignment No. / Subtitle"}
            </label>
            <input
              type="text"
              value={data.reportSubtitle}
              onChange={(e) => updateField("reportSubtitle", e.target.value)}
              className={inputClass}
              placeholder="Assignment No: 01"
            />
            <SizeSlider
              label="Subtitle Size"
              value={sizes.reportSubtitle}
              min={10}
              max={22}
              onChange={(v) => updateSize("reportSubtitle", v)}
            />
          </div>
          {data.docType === "Lab Report" ? (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={`${labelClass} mb-1.5`}>Exp. No</label>
                <input
                  type="text"
                  value={data.experimentNo}
                  onChange={(e) => updateField("experimentNo", e.target.value)}
                  className={inputClass}
                  placeholder="01"
                />
              </div>
              <div>
                <label className={`${labelClass} mb-1.5`}>Exp. Date</label>
                <input
                  type="text"
                  value={data.dateOfExperiment}
                  onChange={(e) =>
                    updateField("dateOfExperiment", e.target.value)
                  }
                  className={inputClass}
                  placeholder="12 Nov 2026"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className={`${labelClass} mb-1.5`}>Submission Date</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={data.submissionDate}
                  onChange={(e) => updateField("submissionDate", e.target.value)}
                  className={inputClass}
                  placeholder="28 November 2026"
                />
                <button
                  type="button"
                  onClick={() => updateField("submissionDate", formatTodayDate())}
                  className="shrink-0 rounded-xl border border-neutral-200 bg-neutral-50 px-3 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
                  title="Set Today's Date"
                >
                  <Calendar className="h-4 w-4" />
                </button>
              </div>
              <SizeSlider
                label="Date Size"
                value={sizes.submissionDate}
                min={10}
                max={22}
                onChange={(v) => updateSize("submissionDate", v)}
              />
            </div>
          )}
        </div>

        {data.docType === "Lab Report" && (
          <div>
            <label className={`${labelClass} mb-1.5`}>Submission Date</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={data.submissionDate}
                onChange={(e) => updateField("submissionDate", e.target.value)}
                className={inputClass}
                placeholder="28 November 2026"
              />
              <button
                type="button"
                onClick={() => updateField("submissionDate", formatTodayDate())}
                className="shrink-0 rounded-xl border border-neutral-200 bg-neutral-50 px-3 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
              >
                Today
              </button>
            </div>
            <SizeSlider
              label="Date Size"
              value={sizes.submissionDate}
              min={10}
              max={22}
              onChange={(v) => updateSize("submissionDate", v)}
            />
          </div>
        )}

        <div>
          <label className={`${labelClass} mb-1.5`}>Topic / Report Title</label>
          <textarea
            rows={2}
            value={data.reportTitle}
            onChange={(e) => updateField("reportTitle", e.target.value)}
            className={inputClass}
            placeholder="Enter assignment or experiment title..."
          />
          <SizeSlider
            label="Title Size"
            value={sizes.reportTitle}
            min={15}
            max={36}
            onChange={(v) => updateSize("reportTitle", v)}
          />
        </div>

        <div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={`${labelClass} mb-1.5`}>Course Code</label>
              <input
                type="text"
                value={data.courseCode}
                onChange={(e) => updateField("courseCode", e.target.value)}
                className={inputClass}
                placeholder="CSE 3101"
              />
            </div>
            <div className="sm:col-span-2">
              <label className={`${labelClass} mb-1.5`}>Course Title</label>
              <input
                type="text"
                value={data.courseTitle}
                onChange={(e) => updateField("courseTitle", e.target.value)}
                className={inputClass}
                placeholder="Design and Analysis of Algorithms"
              />
            </div>
          </div>
          <SizeSlider
            label="Course Box Size"
            value={sizes.courseInfo}
            min={11}
            max={22}
            onChange={(v) => updateSize("courseInfo", v)}
          />
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5 rounded-xl border border-neutral-200/80 bg-neutral-50/70 px-3 py-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-800 cursor-pointer">
              <input
                type="checkbox"
                checked={data.showCourseBox ?? true}
                onChange={(e) => updateField("showCourseBox", e.target.checked)}
                className="accent-emerald-800"
              />
              Show Course Box
            </label>
            {(data.showCourseBox ?? true) && (
              <div className="flex flex-wrap items-center gap-3 ml-auto">
                <div className="flex items-center gap-1">
                  <span className="text-[11px] text-neutral-500">Border</span>
                  <input
                    type="color"
                    value={data.courseBoxBorderColor || data.accentColor}
                    onChange={(e) =>
                      updateField("courseBoxBorderColor", e.target.value)
                    }
                    className="h-6 w-7 cursor-pointer rounded border border-neutral-200 bg-white p-0.5"
                    title="Course Box Border Color"
                  />
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[11px] text-neutral-500">Fill</span>
                  <input
                    type="color"
                    value={data.courseBoxBgColor || "#f9fafb"}
                    onChange={(e) =>
                      updateField("courseBoxBgColor", e.target.value)
                    }
                    className="h-6 w-7 cursor-pointer rounded border border-neutral-200 bg-white p-0.5"
                    title="Course Box Background Color"
                  />
                </div>
                {(data.courseBoxBorderColor || data.courseBoxBgColor) && (
                  <button
                    type="button"
                    onClick={() => {
                      updateField("courseBoxBorderColor", "");
                      updateField("courseBoxBgColor", "");
                    }}
                    className="text-[11px] font-semibold text-neutral-500 hover:text-neutral-900"
                  >
                    Reset
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 3: SUBMITTED BY & SUBMITTED TO */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-neutral-900 font-bold text-sm">
            <GraduationCap className="h-4 w-4 text-emerald-800" />
            Submitted By (Student)
          </div>
          <button
            type="button"
            onClick={() => updateField("isGroup", !data.isGroup)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border transition ${
              data.isGroup
                ? "bg-emerald-800 text-white border-emerald-800"
                : "bg-neutral-50 text-neutral-700 border-neutral-200"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            {data.isGroup ? "Group Mode On" : "Group Mode"}
          </button>
        </div>

        <SizeSlider
          label="Submitted By / To Heading Size"
          value={sizes.submittedHeader}
          min={9}
          max={19}
          onChange={(v) => updateSize("submittedHeader", v)}
        />

        {!data.isGroup ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={`${labelClass} mb-1.5`}>Student Name</label>
              <input
                type="text"
                value={data.studentName}
                onChange={(e) => updateField("studentName", e.target.value)}
                className={inputClass}
                placeholder="e.g., MD. Rafiqul Islam"
              />
            </div>
            <div>
              <label className={`${labelClass} mb-1.5`}>Student ID / Roll</label>
              <input
                type="text"
                value={data.studentId}
                onChange={(e) => updateField("studentId", e.target.value)}
                className={inputClass}
                placeholder="e.g., 220101045"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {data.groupMembers.map((member, index) => (
              <div
                key={member.id}
                className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center rounded-xl bg-neutral-50 p-2.5 border border-neutral-200"
              >
                <input
                  type="text"
                  value={member.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    onChange((prev) => ({
                      ...prev,
                      groupMembers: prev.groupMembers.map((m) =>
                        m.id === member.id ? { ...m, name: val } : m
                      ),
                    }));
                  }}
                  className={inputClass}
                  placeholder={`Member ${index + 1} Name`}
                />
                <input
                  type="text"
                  value={member.studentId}
                  onChange={(e) => {
                    const val = e.target.value;
                    onChange((prev) => ({
                      ...prev,
                      groupMembers: prev.groupMembers.map((m) =>
                        m.id === member.id ? { ...m, studentId: val } : m
                      ),
                    }));
                  }}
                  className={`${inputClass} sm:w-44`}
                  placeholder="Student ID"
                />
                {data.groupMembers.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        groupMembers: prev.groupMembers.filter(
                          (m) => m.id !== member.id
                        ),
                      }))
                    }
                    className="self-end sm:self-center p-2 text-neutral-400 hover:text-red-600"
                    title="Remove member"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  groupMembers: [
                    ...prev.groupMembers,
                    { id: `m-${Date.now()}`, name: "", studentId: "" },
                  ],
                }))
              }
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline"
            >
              <Plus className="h-3.5 w-3.5" /> Add Group Member
            </button>
          </div>
        )}

        <div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className={`${labelClass} mb-1.5`}>Dept (Short)</label>
              <input
                type="text"
                value={data.studentDept}
                onChange={(e) => updateField("studentDept", e.target.value)}
                className={inputClass}
                placeholder="CSE"
              />
            </div>
            <div>
              <label className={`${labelClass} mb-1.5`}>Level / Term</label>
              <input
                type="text"
                value={data.levelTerm}
                onChange={(e) => updateField("levelTerm", e.target.value)}
                className={inputClass}
                placeholder="Level 3, Term I"
              />
            </div>
            <div>
              <label className={`${labelClass} mb-1.5`}>Section</label>
              <input
                type="text"
                value={data.section}
                onChange={(e) => updateField("section", e.target.value)}
                className={inputClass}
                placeholder="A"
              />
            </div>
            <div>
              <label className={`${labelClass} mb-1.5`}>Batch / Session</label>
              <input
                type="text"
                value={data.session}
                onChange={(e) => updateField("session", e.target.value)}
                className={inputClass}
                placeholder="2023-24"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 mt-1">
            <SizeSlider
              label="Student Details Size"
              value={sizes.studentInfo}
              min={10}
              max={20}
              onChange={(v) => updateSize("studentInfo", v)}
            />
            {data.docType === "Lab Report" && (
              <SizeSlider
                label="Exp. Date Size"
                value={sizes.metaRow}
                min={9}
                max={19}
                onChange={(v) => updateSize("metaRow", v)}
              />
            )}
          </div>
        </div>

        <hr className="border-neutral-100" />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-neutral-900 font-bold text-sm">
            Submitted To (Course Teacher)
          </div>
          {data.docType === "Lab Report" && (
            <button
              type="button"
              onClick={() =>
                updateField("hasSecondInstructor", !data.hasSecondInstructor)
              }
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border transition ${
                data.hasSecondInstructor
                  ? "bg-emerald-800 text-white border-emerald-800"
                  : "bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-neutral-400"
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              {data.hasSecondInstructor ? "2nd Teacher On" : "+ Add 2nd Teacher"}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={`${labelClass} mb-1.5`}>Teacher&apos;s Name</label>
            <input
              type="text"
              value={data.instructorName}
              onChange={(e) => updateField("instructorName", e.target.value)}
              className={inputClass}
              placeholder="e.g., Dr. Md. Kamrul Hasan"
            />
          </div>
          <DesignationField
            label="Designation"
            value={data.instructorTitle}
            onChange={(val) => updateField("instructorTitle", val)}
          />
        </div>

        <div>
          <label className={`${labelClass} mb-1.5`}>Teacher&apos;s Department</label>
          <input
            type="text"
            value={data.instructorDept}
            onChange={(e) => updateField("instructorDept", e.target.value)}
            className={inputClass}
            placeholder="Department of CSE, BAUST"
          />
        </div>

        {data.docType === "Lab Report" && data.hasSecondInstructor && (
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-emerald-900">
                2nd Lab Teacher
              </span>
              <button
                type="button"
                onClick={() => updateField("hasSecondInstructor", false)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-500 hover:text-red-600"
                title="Remove 2nd teacher"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`${labelClass} mb-1.5`}>
                  2nd Teacher&apos;s Name
                </label>
                <input
                  type="text"
                  value={data.instructor2Name}
                  onChange={(e) => updateField("instructor2Name", e.target.value)}
                  className={inputClass}
                  placeholder="e.g., Khandker Moniruzzaman"
                />
              </div>
              <DesignationField
                label="2nd Teacher Designation"
                value={data.instructor2Title}
                onChange={(val) => updateField("instructor2Title", val)}
              />
            </div>
            <div>
              <label className={`${labelClass} mb-1.5`}>
                2nd Teacher&apos;s Department
              </label>
              <input
                type="text"
                value={data.instructor2Dept}
                onChange={(e) => updateField("instructor2Dept", e.target.value)}
                className={inputClass}
                placeholder="Department of CSE, BAUST"
              />
            </div>
          </div>
        )}

        <div>
          <SizeSlider
            label="Teacher Details Size"
            value={sizes.instructorInfo}
            min={10}
            max={20}
            onChange={(v) => updateSize("instructorInfo", v)}
          />
        </div>
      </section>

      {/* SECTION 4: THEMES, STYLE & OPTIONS */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs space-y-4">
        <div className="flex items-center gap-2 text-neutral-900 font-bold text-sm">
          <Palette className="h-4 w-4 text-emerald-800" />
          Themes &amp; Styling ({TEMPLATE_LIST.length} Themes)
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {TEMPLATE_LIST.map((tpl) => {
            const active = data.template === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    template: tpl.id,
                    banglaMode: tpl.id === "bangla-traditional",
                    fontFamily:
                      tpl.id === "bangla-traditional"
                        ? "noto-bengali"
                        : prev.fontFamily === "noto-bengali"
                          ? "times"
                          : prev.fontFamily,
                  }))
                }
                className={`text-left rounded-xl border p-3 transition ${
                  active
                    ? "border-emerald-800 bg-emerald-50/70 ring-2 ring-emerald-800/15"
                    : "border-neutral-200 bg-white hover:border-neutral-400"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-neutral-900">
                    {tpl.name}
                  </span>
                  {tpl.badge && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                      {tpl.badge}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-neutral-500 leading-snug">
                  {tpl.tagline}
                </p>
              </button>
            );
          })}
        </div>

        {data.template === "legacy" && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-950">
            <strong>Legacy Mode active:</strong> Currently rendering{" "}
            <span className="font-semibold">
              {data.docType === "Lab Report"
                ? "Legacy Lab Report (with Comment box & 2-teacher support)"
                : `Legacy ${data.docType === "Custom" ? data.customDocType || "Assignment" : data.docType} (with crest watermark & classic dual boxes)`}
            </span>
            . Switch Document Type above to swap automatically.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={`${labelClass} mb-1.5`}>Accent Color</label>
            <div className="flex flex-wrap items-center gap-2">
              {ACCENT_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => updateField("accentColor", c.hex)}
                  title={c.name}
                  className={`h-8 w-8 rounded-full border-2 transition ${
                    data.accentColor.toLowerCase() === c.hex.toLowerCase()
                      ? "border-neutral-900 scale-110"
                      : "border-white shadow-xs"
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
              <input
                type="color"
                value={data.accentColor}
                onChange={(e) => updateField("accentColor", e.target.value)}
                className="h-8 w-10 cursor-pointer rounded-lg border border-neutral-200 bg-white p-0.5"
                title="Custom Color"
              />
            </div>
          </div>

          <div>
            <label className={`${labelClass} mb-1.5`}>Font Family</label>
            <select
              value={data.fontFamily}
              onChange={(e) =>
                updateField("fontFamily", e.target.value as FontChoice)
              }
              className={inputClass}
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label} ({f.category})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={`${labelClass} mb-1.5`}>Page Border Design</label>
          <div className="flex flex-wrap gap-1.5">
            {BORDER_DESIGNS.map((b) => {
              const active = (data.borderDesign ?? "auto") === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    onChange((prev) => ({
                      ...prev,
                      borderDesign: b.id as BorderDesign,
                      showBorder: b.id !== "none",
                    }));
                  }}
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold border transition ${
                    active
                      ? "bg-emerald-800 text-white border-emerald-800"
                      : "bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-neutral-400"
                  }`}
                >
                  {b.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <label className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-800 cursor-pointer">
            <input
              type="checkbox"
              checked={data.showLogo}
              onChange={(e) => updateField("showLogo", e.target.checked)}
              className="accent-emerald-800"
            />
            Show Logo
          </label>
          <label className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-800 cursor-pointer">
            <input
              type="checkbox"
              checked={data.watermarkLogo}
              onChange={(e) => updateField("watermarkLogo", e.target.checked)}
              className="accent-emerald-800"
            />
            Watermark Crest
          </label>
          <label className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-800 cursor-pointer">
            <input
              type="checkbox"
              checked={data.showBorder}
              onChange={(e) => updateField("showBorder", e.target.checked)}
              className="accent-emerald-800"
            />
            Page Border
          </label>
          <label className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-800 cursor-pointer">
            <input
              type="checkbox"
              checked={data.includeDeclaration}
              onChange={(e) =>
                updateField("includeDeclaration", e.target.checked)
              }
              className="accent-emerald-800"
            />
            Include Declaration (Page 2)
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <input
            ref={logoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleLogoUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Custom Logo
          </button>
          {data.customLogoDataUrl && (
            <button
              type="button"
              onClick={() => updateField("customLogoDataUrl", "")}
              className="text-xs font-semibold text-red-600 hover:underline"
            >
              Reset Default Logo
            </button>
          )}
          <div className="flex items-center gap-2 ml-auto flex-1 min-w-[180px]">
            <span className="text-xs text-neutral-500 whitespace-nowrap">
              Logo Size
            </span>
            <input
              type="range"
              min={50}
              max={150}
              value={data.logoSize}
              onChange={(e) => updateField("logoSize", Number(e.target.value))}
              className="w-full accent-emerald-800 cursor-pointer"
            />
            <span className="text-[11px] font-bold text-emerald-900 tabular-nums w-10 text-right">
              {data.logoSize}px
            </span>
          </div>
        </div>

        {data.includeDeclaration && (
          <div>
            <label className={`${labelClass} mb-1.5`}>
              Custom Declaration Text (Leave blank for auto-generated)
            </label>
            <textarea
              rows={3}
              value={data.declarationText}
              onChange={(e) => updateField("declarationText", e.target.value)}
              className={inputClass}
              placeholder="Auto-generated declaration based on your course and title..."
            />
            <SizeSlider
              label="Declaration Size"
              value={sizes.declarationText}
              min={11}
              max={24}
              onChange={(v) => updateSize("declarationText", v)}
            />
          </div>
        )}
      </section>
    </div>
  );
}
