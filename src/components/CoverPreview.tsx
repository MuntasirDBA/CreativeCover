"use client";

import React from "react";
import type { BorderDesign, CoverData, FontChoice } from "@/types/cover";
import { DEFAULT_TEXT_SIZES } from "@/data/universities";
import {
  getDefaultDeclarationText,
  getDisplayDocType,
  resolveLogoSrc,
} from "@/lib/exporters";

interface CoverPreviewProps {
  data: CoverData;
  showDeclarationPage?: boolean;
}

function getFontStack(font: FontChoice, banglaMode: boolean): string {
  if (banglaMode) {
    return "var(--font-noto-bengali), 'Noto Serif Bengali', 'Times New Roman', serif";
  }
  switch (font) {
    case "times":
      return "'Times New Roman', Times, serif";
    case "eb-garamond":
      return "var(--font-eb-garamond), Georgia, serif";
    case "merriweather":
      return "var(--font-merriweather), Georgia, serif";
    case "playfair":
      return "var(--font-playfair), Georgia, serif";
    case "georgia":
      return "Georgia, 'Times New Roman', serif";
    case "inter":
      return "var(--font-inter), system-ui, -apple-system, sans-serif";
    case "roboto":
      return "var(--font-roboto), Arial, sans-serif";
    case "poppins":
      return "var(--font-poppins), Arial, sans-serif";
    case "helvetica":
      return "Arial, Helvetica, sans-serif";
    case "noto-bengali":
      return "var(--font-noto-bengali), 'Noto Serif Bengali', Georgia, serif";
    default:
      return "'Times New Roman', Times, serif";
  }
}

export function resolveEffectiveBorder(data: CoverData): Exclude<BorderDesign, "auto"> {
  if (!data.showBorder || data.borderDesign === "none") return "none";
  if (data.borderDesign && data.borderDesign !== "auto") {
    return data.borderDesign;
  }
  switch (data.template) {
    case "legacy":
    case "minimal":
      return "none";
    case "modern":
      return "left-bar";
    case "split-accent":
      return "top-bottom";
    case "military-crest":
    case "engineering":
      return "thick-thin";
    case "bordered-card":
      return "single";
    default:
      return "double";
  }
}

function compactDeptLabel(dept: string): string {
  const trimmed = (dept || "").trim();
  if (!trimmed) return "";
  const paren = trimmed.match(/\(([^)]+)\)/);
  if (paren) return paren[1].trim();
  return trimmed.replace(/^Department of\s+/i, "").trim();
}

function parseLevelTermDisplay(levelTerm: string): {
  level?: string;
  term?: string;
  raw: string;
} {
  const raw = (levelTerm || "").trim();
  const match = raw.match(/Level\s*[:\-]?\s*([^,\s]+)[,\s]+Term\s*[:\-]?\s*(.+)/i);
  if (match) {
    return { level: match[1].trim(), term: match[2].trim(), raw };
  }
  return { raw };
}

function extractAssignmentNoValue(data: CoverData): string {
  const sub = (data.reportSubtitle || "").trim();
  if (!sub) return data.experimentNo.trim();
  const colonIdx = sub.indexOf(":");
  if (colonIdx !== -1 && /assignment|report|exp/i.test(sub.slice(0, colonIdx))) {
    return sub.slice(colonIdx + 1).trim();
  }
  return sub;
}

export function CoverPages({ data, showDeclarationPage }: CoverPreviewProps) {
  const isBangla = data.banglaMode || data.template === "bangla-traditional";
  const fontStack = getFontStack(data.fontFamily, isBangla);
  const logoSrc = resolveLogoSrc(data);
  const sizes = { ...DEFAULT_TEXT_SIZES, ...(data.textSizes ?? {}) };

  const isLegacy = data.template === "legacy";
  const isLegacyLab = isLegacy && data.docType === "Lab Report";
  const isLegacyAssignment = isLegacy && data.docType !== "Lab Report";
  const showSecondTeacher =
    data.docType === "Lab Report" &&
    data.hasSecondInstructor &&
    Boolean(data.instructor2Name.trim());

  const isModern = data.template === "modern";
  const isExecutive = data.template === "executive";
  const isEngineering = data.template === "engineering";
  const isMilitary = data.template === "military-crest";
  const isBorderedCard = data.template === "bordered-card";
  const isSplitAccent = data.template === "split-accent";
  const isHeritage = data.template === "serif-heritage";

  const activeBorder = resolveEffectiveBorder(data);
  const showDocTypeBox = data.showDocTypeBox ?? true;
  const docTypeBoxColor = (data.docTypeBoxColor || "").trim() || data.accentColor;
  const docTypeFilled =
    data.docTypeBoxFilled ??
    (isEngineering || isMilitary || isSplitAccent);

  const showCourseBox = data.showCourseBox ?? true;
  const courseBoxBorder =
    (data.courseBoxBorderColor || "").trim() ||
    (isBorderedCard ? data.accentColor : "#e5e7eb");
  const courseBoxBg =
    (data.courseBoxBgColor || "").trim() ||
    (isHeritage ? "rgba(240, 253, 244, 0.65)" : "rgba(249, 250, 251, 0.85)");

  const labels = isBangla
    ? {
        courseCode: "কোর্স কোড",
        courseTitle: "কোর্সের নাম",
        submittedBy: "জমাদানকারী (Submitted By)",
        submittedTo: "জমা প্রাপক (Submitted To)",
        id: "আইডি / রোল",
        dept: "বিভাগ",
        section: "সেকশন",
        session: "সেশন",
        dateOfSubmission: "জমার তারিখ",
        dateOfExp: "পরীক্ষণের তারিখ",
        expNo: "পরীক্ষণ নং",
        declarationTitle: "ঘোষণাপত্র (Declaration)",
        signature: "শিক্ষার্থীর স্বাক্ষর ও তারিখ",
      }
    : {
        courseCode: "Course Code",
        courseTitle: "Course Title",
        submittedBy: "Submitted By",
        submittedTo: "Submitted To",
        id: "ID",
        dept: "Department",
        section: "Section",
        session: "Session",
        dateOfSubmission: "Date of Submission",
        dateOfExp: "Date of Experiment",
        expNo: "Experiment No",
        declarationTitle: "DECLARATION",
        signature: "Student Signature & Date",
      };

  const docTypeText = getDisplayDocType(data);
  const alignClass = isModern ? "text-left items-start" : "text-center items-center";

  const frameStyle: React.CSSProperties = (() => {
    switch (activeBorder) {
      case "none":
      case "corner-brackets":
        return {};
      case "left-bar":
        return { borderLeft: `18px solid ${data.accentColor}` };
      case "top-bottom":
        return {
          borderTop: `16px solid ${data.accentColor}`,
          borderBottom: `16px solid ${data.accentColor}`,
          borderLeft: "1px solid #e5e7eb",
          borderRight: "1px solid #e5e7eb",
        };
      case "single":
        return { border: `2px solid ${data.accentColor}` };
      case "dashed":
        return {
          border: `2px dashed ${data.accentColor}`,
          outline: "1px solid #e5e7eb",
          outlineOffset: "-8px",
        };
      case "thick-thin":
        return {
          border: `3px solid ${data.accentColor}`,
          outline: isMilitary ? "2px solid #b45309" : "1px solid #cbd5e1",
          outlineOffset: "-8px",
        };
      case "double":
      default:
        return { border: `4px double ${data.accentColor}` };
    }
  })();

  return (
    <div className="flex flex-col gap-6">
      {/* PAGE 1: COVER PAGE */}
      {isLegacy ? (
        <div
          className="a4-page relative bg-white text-neutral-900 overflow-hidden select-none"
          style={{
            width: "794px",
            height: "1123px",
            fontFamily: fontStack,
            padding: "36px",
          }}
        >
          <div
            className="relative w-full h-full flex flex-col justify-between"
            style={{
              ...frameStyle,
              padding: "26px 46px 34px",
            }}
          >
            {activeBorder === "corner-brackets" && (
              <>
                <span
                  className="pointer-events-none absolute top-0 left-0 w-12 h-12"
                  style={{
                    borderTop: `4px solid ${data.accentColor}`,
                    borderLeft: `4px solid ${data.accentColor}`,
                  }}
                />
                <span
                  className="pointer-events-none absolute top-0 right-0 w-12 h-12"
                  style={{
                    borderTop: `4px solid ${data.accentColor}`,
                    borderRight: `4px solid ${data.accentColor}`,
                  }}
                />
                <span
                  className="pointer-events-none absolute bottom-0 left-0 w-12 h-12"
                  style={{
                    borderBottom: `4px solid ${data.accentColor}`,
                    borderLeft: `4px solid ${data.accentColor}`,
                  }}
                />
                <span
                  className="pointer-events-none absolute bottom-0 right-0 w-12 h-12"
                  style={{
                    borderBottom: `4px solid ${data.accentColor}`,
                    borderRight: `4px solid ${data.accentColor}`,
                  }}
                />
              </>
            )}

            {/* Legacy Assignment features a soft crest watermark; Legacy Lab keeps it only if explicitly enabled */}
            {logoSrc && (isLegacyAssignment || data.watermarkLogo) && (
              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                style={{ opacity: isLegacyAssignment ? 0.14 : 0.06 }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoSrc}
                  alt=""
                  style={{ width: "430px", height: "430px", objectFit: "contain" }}
                />
              </div>
            )}

            {isLegacyLab ? (
              /* LEGACY LAB REPORT LAYOUT */
              <>
                <div className="relative z-10 flex flex-col items-center text-center">
                  {data.showUniversityName && data.universityName.trim() && (
                    <h1
                      className="font-bold leading-snug text-neutral-950"
                      style={{ fontSize: `${Math.max(sizes.universityName, 19)}px` }}
                    >
                      {data.universityName}
                    </h1>
                  )}
                  {data.departmentHeader.trim() && (
                    <p
                      className="mt-2.5 text-neutral-900"
                      style={{ fontSize: `${Math.max(sizes.departmentHeader + 1, 14)}px` }}
                    >
                      {data.departmentHeader}
                    </p>
                  )}
                  {logoSrc && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={logoSrc}
                      alt="University Crest"
                      className="mt-4 object-contain"
                      style={{ height: `${data.logoSize}px`, width: "auto" }}
                    />
                  )}
                  <h2
                    className="mt-5 font-bold uppercase underline underline-offset-4 tracking-wide text-neutral-950"
                    style={{ fontSize: `${Math.max(sizes.docType + 6, 20)}px` }}
                  >
                    {docTypeText}
                  </h2>
                </div>

                <div
                  className="relative z-10 my-auto py-3 space-y-3 text-left text-neutral-950"
                  style={{ fontSize: `${sizes.courseInfo}px` }}
                >
                  {data.courseCode.trim() && (
                    <p>
                      <span>Course Code:</span> {data.courseCode}
                    </p>
                  )}
                  {data.courseTitle.trim() && (
                    <p>
                      <span>Course Title:</span> {data.courseTitle}
                    </p>
                  )}
                  {(data.experimentNo.trim() || data.reportSubtitle.trim()) && (
                    <p>
                      <span>Report No:</span>{" "}
                      {data.experimentNo.trim() || data.reportSubtitle.trim()}
                    </p>
                  )}
                  {data.reportTitle.trim() && (
                    <p
                      className="leading-relaxed"
                      style={{
                        fontSize: `${Math.max(sizes.reportTitle - 8, sizes.courseInfo)}px`,
                      }}
                    >
                      <span>Report Title:</span> {data.reportTitle}
                    </p>
                  )}
                  <div className="pt-1">
                    <p className="font-bold mb-1.5">Comment:</p>
                    <div className="w-full h-[126px] border border-neutral-800 bg-white/80" />
                  </div>
                </div>

                <div className="relative z-10 border border-neutral-800 p-1 bg-white/90">
                  <div className="grid grid-cols-2 gap-1">
                    {/* LEFT BOX: SUBMITTED BY */}
                    <div
                      className="border border-neutral-800 px-4 py-3.5 text-left font-bold space-y-2 text-neutral-950"
                      style={{ fontSize: `${sizes.studentInfo}px` }}
                    >
                      <p
                        className="underline underline-offset-2 mb-2.5"
                        style={{ fontSize: `${sizes.submittedHeader + 2}px` }}
                      >
                        Submitted By:
                      </p>
                      {data.isGroup ? (
                        <div className="space-y-1.5">
                          {data.groupMembers.map((m, i) => (
                            <p key={m.id} className="leading-snug">
                              {m.name.trim() || `Member ${i + 1}`}
                              {m.studentId.trim() ? ` (${m.studentId.trim()})` : ""}
                            </p>
                          ))}
                        </div>
                      ) : (
                        <>
                          {data.studentName.trim() && (
                            <p>Name: {data.studentName}</p>
                          )}
                          {data.studentId.trim() && (
                            <p>ID: {data.studentId}</p>
                          )}
                        </>
                      )}
                      {data.levelTerm.trim() && (() => {
                        const parsed = parseLevelTermDisplay(data.levelTerm);
                        return parsed.level ? (
                          <p>
                            <span>Level: {parsed.level}</span>
                            <span className="ml-6">Term: {parsed.term}</span>
                          </p>
                        ) : (
                          <p>{parsed.raw}</p>
                        );
                      })()}
                      {data.section.trim() && <p>Section: {data.section}</p>}
                      {data.session.trim() && <p>Session: {data.session}</p>}
                      <p>Experiment Date: {data.dateOfExperiment.trim()}</p>
                      <p>Submission Date: {data.submissionDate.trim()}</p>
                    </div>

                    {/* RIGHT BOX: SUBMITTED TO */}
                    <div
                      className="border border-neutral-800 px-4 py-3.5 text-left font-bold flex flex-col justify-between text-neutral-950"
                      style={{ fontSize: `${sizes.instructorInfo}px` }}
                    >
                      <div className="space-y-2">
                        <p
                          className="underline underline-offset-2 mb-2.5"
                          style={{ fontSize: `${sizes.submittedHeader + 2}px` }}
                        >
                          Submitted To:
                        </p>
                        {data.instructorName.trim() && (
                          <p>Teacher Name: {data.instructorName}</p>
                        )}
                        {(data.instructorTitle.trim() || data.instructorDept.trim()) && (
                          <p>
                            Designation:{" "}
                            {[
                              data.instructorTitle.trim(),
                              compactDeptLabel(data.instructorDept),
                            ]
                              .filter(Boolean)
                              .join(", ")}
                          </p>
                        )}
                        {showSecondTeacher && (
                          <div className="pt-1.5 space-y-2">
                            <p>Teacher Name: {data.instructor2Name}</p>
                            {(data.instructor2Title.trim() ||
                              data.instructor2Dept.trim()) && (
                              <p>
                                Designation:{" "}
                                {[
                                  data.instructor2Title.trim(),
                                  compactDeptLabel(data.instructor2Dept),
                                ]
                                  .filter(Boolean)
                                  .join(", ")}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                      <p className="pt-5">Signature &amp; Date: _______________</p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              /* LEGACY ASSIGNMENT LAYOUT */
              <>
                <div className="relative z-10 flex flex-col items-center text-center pt-2">
                  {data.showUniversityName && data.universityName.trim() && (
                    <h1
                      className="font-bold leading-tight"
                      style={{
                        color: data.accentColor,
                        fontSize: `${Math.max(sizes.universityName + 6, 24)}px`,
                      }}
                    >
                      {data.universityName}
                    </h1>
                  )}
                  {logoSrc && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={logoSrc}
                      alt="University Crest"
                      className="mt-4 object-contain"
                      style={{ height: `${data.logoSize}px`, width: "auto" }}
                    />
                  )}
                  <h2
                    className="mt-3 font-bold italic tracking-wide"
                    style={{
                      fontSize: `${Math.max(sizes.docType * 2.8, 38)}px`,
                      color: (data.docTypeBoxColor || "").trim() || "#25639e",
                      textShadow: "1px 1.5px 2px rgba(0, 0, 0, 0.18)",
                    }}
                  >
                    {docTypeText}
                  </h2>
                </div>

                <div
                  className="relative z-10 my-auto py-2 space-y-3.5 text-left text-neutral-950"
                  style={{ fontSize: `${Math.max(sizes.courseInfo, 15)}px` }}
                >
                  {data.departmentHeader.trim() && (
                    <p>
                      <span className="font-bold italic">Department:</span>{" "}
                      {data.departmentHeader.replace(/^Department of\s+/i, "")}
                    </p>
                  )}
                  {data.courseTitle.trim() && (
                    <p>
                      <span className="font-bold italic">Course Title:</span>{" "}
                      {data.courseTitle}
                    </p>
                  )}
                  {data.courseCode.trim() && (
                    <p>
                      <span className="font-bold italic">Course No:</span>{" "}
                      {data.courseCode}
                    </p>
                  )}
                  {extractAssignmentNoValue(data) && (
                    <p>
                      <span className="font-bold italic">Assignment No:</span>{" "}
                      {extractAssignmentNoValue(data)}
                    </p>
                  )}
                  {data.reportTitle.trim() && (
                    <p
                      className="leading-snug"
                      style={{
                        fontSize: `${Math.max(sizes.reportTitle - 7, sizes.courseInfo)}px`,
                      }}
                    >
                      <span className="font-bold italic">Topic:</span>{" "}
                      {data.reportTitle}
                    </p>
                  )}
                </div>

                <div className="relative z-10 pt-2">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p
                        className="font-bold italic mb-2 text-neutral-950"
                        style={{ fontSize: `${sizes.submittedHeader + 2}px` }}
                      >
                        Submitted By:
                      </p>
                      <div
                        className="border border-neutral-800 bg-white/75 px-4 py-3.5 min-h-[200px] font-bold italic space-y-2.5 text-neutral-950"
                        style={{ fontSize: `${sizes.studentInfo}px` }}
                      >
                        {data.isGroup ? (
                          <div className="space-y-1.5">
                            {data.groupMembers.map((m, i) => (
                              <p key={m.id}>
                                {m.name.trim() || `Member ${i + 1}`}
                                {m.studentId.trim() ? ` (${m.studentId.trim()})` : ""}
                              </p>
                            ))}
                          </div>
                        ) : (
                          <>
                            {data.studentName.trim() && (
                              <p>Name: {data.studentName}</p>
                            )}
                            {data.studentId.trim() && (
                              <p>Roll: {data.studentId}</p>
                            )}
                          </>
                        )}
                        {data.levelTerm.trim() && (() => {
                          const parsed = parseLevelTermDisplay(data.levelTerm);
                          return parsed.level ? (
                            <p>
                              <span>Level: {parsed.level}</span>
                              <span className="ml-6">Term: {parsed.term}</span>
                            </p>
                          ) : (
                            <p>{parsed.raw}</p>
                          );
                        })()}
                        {data.section.trim() && <p>Section: {data.section}</p>}
                        {data.session.trim() && <p>Session: {data.session}</p>}
                        {data.dateOfExperiment.trim() && (
                          <p>Date of Assignment: {data.dateOfExperiment}</p>
                        )}
                        {data.submissionDate.trim() && (
                          <p>Date of Submission: {data.submissionDate}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <p
                        className="font-bold italic mb-2 text-neutral-950"
                        style={{ fontSize: `${sizes.submittedHeader + 2}px` }}
                      >
                        Submitted To:
                      </p>
                      <div
                        className="border border-neutral-800 bg-white/75 px-4 py-3.5 min-h-[200px] font-bold italic flex flex-col justify-between text-neutral-950"
                        style={{ fontSize: `${sizes.instructorInfo}px` }}
                      >
                        <div className="space-y-2.5">
                          <p>Name of Teacher:</p>
                          {data.instructorName.trim() && (
                            <p>{data.instructorName}</p>
                          )}
                          {(data.instructorTitle.trim() ||
                            data.instructorDept.trim()) && (
                            <p>
                              Designation:{" "}
                              {[
                                data.instructorTitle.trim(),
                                compactDeptLabel(data.instructorDept),
                              ]
                                .filter(Boolean)
                                .join(", ")}
                            </p>
                          )}
                        </div>
                        <p className="pt-4">Signature: ..........................</p>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
      <div
        className="a4-page relative bg-white text-neutral-900 overflow-hidden select-none"
        style={{
          width: "794px",
          height: "1123px",
          fontFamily: fontStack,
          padding: isExecutive || isSplitAccent ? "34px" : "36px",
        }}
      >
        <div
          className="relative w-full h-full flex flex-col justify-between"
          style={{
            ...frameStyle,
            padding: isExecutive
              ? "0px"
              : isModern
                ? "44px 48px"
                : isSplitAccent
                  ? "36px 46px"
                  : "40px 46px",
          }}
        >
          {/* Corner Brackets Border Design */}
          {activeBorder === "corner-brackets" && (
            <>
              <span
                className="pointer-events-none absolute top-0 left-0 w-12 h-12"
                style={{
                  borderTop: `4px solid ${data.accentColor}`,
                  borderLeft: `4px solid ${data.accentColor}`,
                }}
              />
              <span
                className="pointer-events-none absolute top-0 right-0 w-12 h-12"
                style={{
                  borderTop: `4px solid ${data.accentColor}`,
                  borderRight: `4px solid ${data.accentColor}`,
                }}
              />
              <span
                className="pointer-events-none absolute bottom-0 left-0 w-12 h-12"
                style={{
                  borderBottom: `4px solid ${data.accentColor}`,
                  borderLeft: `4px solid ${data.accentColor}`,
                }}
              />
              <span
                className="pointer-events-none absolute bottom-0 right-0 w-12 h-12"
                style={{
                  borderBottom: `4px solid ${data.accentColor}`,
                  borderRight: `4px solid ${data.accentColor}`,
                }}
              />
            </>
          )}

          {/* Optional subtle background watermark crest */}
          {logoSrc && data.watermarkLogo && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.06]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoSrc}
                alt=""
                style={{ width: "330px", height: "330px", objectFit: "contain" }}
              />
            </div>
          )}

          {/* TOP INSTITUTIONAL HEADER */}
          {isExecutive ? (
            <div>
              <div
                className="flex flex-col items-center text-center px-10 py-8"
                style={{ backgroundColor: data.accentColor, color: "#ffffff" }}
              >
                {logoSrc && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoSrc}
                    alt="University Crest"
                    className="mb-3 object-contain"
                    style={{
                      height: `${Math.min(data.logoSize, 100)}px`,
                      width: "auto",
                    }}
                  />
                )}
                {data.showUniversityName && data.universityName.trim() && (
                  <h1
                    className="font-bold uppercase tracking-wide leading-snug"
                    style={{ fontSize: `${sizes.universityName}px` }}
                  >
                    {data.universityName}
                  </h1>
                )}
                {data.universitySubtitle.trim() && (
                  <p
                    className="mt-1 opacity-90"
                    style={{ fontSize: `${sizes.universitySubtitle}px` }}
                  >
                    {data.universitySubtitle}
                  </p>
                )}
              </div>
              {data.departmentHeader.trim() && (
                <div className="px-10 pt-5 text-center">
                  <p
                    className="font-bold uppercase tracking-wider text-neutral-800"
                    style={{ fontSize: `${sizes.departmentHeader}px` }}
                  >
                    {data.departmentHeader}
                  </p>
                  <div className="mt-3 border-b border-neutral-300" />
                </div>
              )}
            </div>
          ) : (
            <div className={`relative z-10 flex flex-col ${alignClass}`}>
              {logoSrc && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoSrc}
                  alt="University Crest"
                  className="mb-4 object-contain"
                  style={{
                    height: `${data.logoSize}px`,
                    width: "auto",
                  }}
                />
              )}
              {data.showUniversityName && data.universityName.trim() && (
                <h1
                  className="font-bold uppercase tracking-wide leading-snug"
                  style={{
                    color: data.accentColor,
                    fontSize: `${sizes.universityName}px`,
                  }}
                >
                  {data.universityName}
                </h1>
              )}
              {data.universitySubtitle.trim() && (
                <p
                  className="mt-1 italic text-neutral-600"
                  style={{ fontSize: `${sizes.universitySubtitle}px` }}
                >
                  {data.universitySubtitle}
                </p>
              )}
              {data.departmentHeader.trim() && (
                <p
                  className="mt-3 font-bold uppercase tracking-wider text-neutral-800"
                  style={{ fontSize: `${sizes.departmentHeader}px` }}
                >
                  {data.departmentHeader}
                </p>
              )}
              <div
                className="mt-4 w-full"
                style={{
                  borderBottom: isMilitary
                    ? `3px double ${data.accentColor}`
                    : isHeritage
                      ? `4px double ${data.accentColor}`
                      : isEngineering
                        ? `2px solid ${data.accentColor}`
                        : "1px solid #d4d4d8",
                }}
              />
            </div>
          )}

          {/* MIDDLE: DOCUMENT TYPE, TITLE & COURSE */}
          <div
            className={`relative z-10 flex flex-col ${alignClass} ${isExecutive ? "px-11" : ""} my-auto py-4`}
          >
            <span
              className="inline-block font-bold uppercase tracking-[0.14em]"
              style={{
                fontSize: `${sizes.docType}px`,
                padding: showDocTypeBox ? "6px 20px" : "2px 0",
                border: showDocTypeBox ? `1.5px solid ${docTypeBoxColor}` : "none",
                backgroundColor: !showDocTypeBox
                  ? "transparent"
                  : docTypeFilled
                    ? docTypeBoxColor
                    : "rgba(248, 250, 252, 0.9)",
                color:
                  showDocTypeBox && docTypeFilled ? "#ffffff" : docTypeBoxColor,
                borderRadius: isHeritage ? "9999px" : "2px",
              }}
            >
              {docTypeText}
            </span>

            {(data.reportSubtitle.trim() ||
              (data.docType === "Lab Report" && data.experimentNo.trim())) && (
              <p
                className="mt-4 font-bold uppercase tracking-wider text-neutral-500"
                style={{ fontSize: `${sizes.reportSubtitle}px` }}
              >
                {[
                  data.reportSubtitle.trim(),
                  data.docType === "Lab Report" && data.experimentNo.trim()
                    ? `${labels.expNo}: ${data.experimentNo.trim()}`
                    : "",
                ]
                  .filter(Boolean)
                  .join("  •  ")}
              </p>
            )}

            {data.reportTitle.trim() && (
              <h2
                className="mt-3 font-bold text-neutral-900 leading-snug max-w-[610px]"
                style={{ fontSize: `${sizes.reportTitle}px` }}
              >
                {data.reportTitle}
              </h2>
            )}

            {(data.courseCode.trim() || data.courseTitle.trim()) && (
              <div
                className={`mt-6 w-full rounded-sm ${
                  showCourseBox ? "px-6 py-4" : "py-2"
                } ${isModern ? "text-left" : "text-center"}`}
                style={
                  showCourseBox
                    ? {
                        border: `1.5px solid ${courseBoxBorder}`,
                        backgroundColor: courseBoxBg,
                      }
                    : {}
                }
              >
                {data.courseCode.trim() && (
                  <p
                    className="text-neutral-800"
                    style={{ fontSize: `${sizes.courseInfo}px` }}
                  >
                    <span className="font-bold">{labels.courseCode}:</span>{" "}
                    <span
                      className="font-bold"
                      style={{ color: data.accentColor }}
                    >
                      {data.courseCode}
                    </span>
                  </p>
                )}
                {data.courseTitle.trim() && (
                  <p
                    className="mt-1 font-semibold text-neutral-900"
                    style={{ fontSize: `${sizes.courseInfo}px` }}
                  >
                    <span className="font-bold">{labels.courseTitle}:</span>{" "}
                    {data.courseTitle}
                  </p>
                )}
              </div>
            )}

            {data.docType === "Lab Report" && data.dateOfExperiment.trim() && (
              <p
                className="mt-4 text-neutral-600"
                style={{ fontSize: `${sizes.metaRow}px` }}
              >
                {`${labels.dateOfExp}: ${data.dateOfExperiment.trim()}`}
              </p>
            )}
          </div>

          {/* LOWER: SUBMITTED BY / SUBMITTED TO & DATE */}
          <div className={`relative z-10 ${isExecutive ? "px-11 pb-10" : ""}`}>
            <div
              className="grid grid-cols-2"
              style={
                isBorderedCard
                  ? {
                      border: `1.5px solid ${data.accentColor}`,
                      borderRadius: "4px",
                    }
                  : {
                      borderTop: `1.8px solid ${data.accentColor}`,
                      borderBottom: `1.8px solid ${data.accentColor}`,
                    }
              }
            >
              {/* SUBMITTED BY */}
              <div
                className="py-5 pr-5 pl-3 border-r text-left"
                style={{
                  borderColor: isBorderedCard ? data.accentColor : "#d4d4d8",
                }}
              >
                <p
                  className="font-bold uppercase tracking-wider mb-3"
                  style={{
                    color: data.accentColor,
                    fontSize: `${sizes.submittedHeader}px`,
                  }}
                >
                  {labels.submittedBy}
                </p>

                {data.isGroup ? (
                  <div className="space-y-2 mb-2.5">
                    {data.groupMembers.map((m, i) => (
                      <div key={m.id}>
                        <p
                          className="font-bold text-neutral-900 leading-tight"
                          style={{ fontSize: `${sizes.studentInfo}px` }}
                        >
                          {m.name.trim() || `Member ${i + 1}`}
                        </p>
                        {m.studentId.trim() && (
                          <p
                            className="text-neutral-600"
                            style={{
                              fontSize: `${Math.max(sizes.studentInfo - 1.5, 9)}px`,
                            }}
                          >
                            {labels.id}: {m.studentId}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <>
                    {data.studentName.trim() && (
                      <p
                        className="font-bold text-neutral-900 mb-1"
                        style={{ fontSize: `${sizes.studentInfo + 1}px` }}
                      >
                        {data.studentName}
                      </p>
                    )}
                    {data.studentId.trim() && (
                      <p
                        className="text-neutral-800 mb-0.5"
                        style={{ fontSize: `${sizes.studentInfo}px` }}
                      >
                        <span className="font-semibold">{labels.id}:</span>{" "}
                        {data.studentId}
                      </p>
                    )}
                  </>
                )}

                {data.studentDept.trim() && (
                  <p
                    className="text-neutral-700"
                    style={{ fontSize: `${Math.max(sizes.studentInfo - 1, 9)}px` }}
                  >
                    <span className="font-semibold">{labels.dept}:</span>{" "}
                    {data.studentDept}
                  </p>
                )}
                {data.levelTerm.trim() && (
                  <p
                    className="text-neutral-700"
                    style={{ fontSize: `${Math.max(sizes.studentInfo - 1, 9)}px` }}
                  >
                    {data.levelTerm}
                  </p>
                )}
                {data.section.trim() && (
                  <p
                    className="text-neutral-700"
                    style={{ fontSize: `${Math.max(sizes.studentInfo - 1, 9)}px` }}
                  >
                    <span className="font-semibold">{labels.section}:</span>{" "}
                    {data.section}
                  </p>
                )}
                {data.session.trim() && (
                  <p
                    className="text-neutral-700"
                    style={{ fontSize: `${Math.max(sizes.studentInfo - 1, 9)}px` }}
                  >
                    <span className="font-semibold">{labels.session}:</span>{" "}
                    {data.session}
                  </p>
                )}
              </div>

              {/* SUBMITTED TO */}
              <div className="py-5 pl-6 pr-3 text-left">
                <p
                  className="font-bold uppercase tracking-wider mb-3"
                  style={{
                    color: data.accentColor,
                    fontSize: `${sizes.submittedHeader}px`,
                  }}
                >
                  {labels.submittedTo}
                </p>
                {data.instructorName.trim() && (
                  <p
                    className="font-bold text-neutral-900 mb-1"
                    style={{ fontSize: `${sizes.instructorInfo + 1}px` }}
                  >
                    {data.instructorName}
                  </p>
                )}
                {data.instructorTitle.trim() && (
                  <p
                    className="text-neutral-800 mb-0.5"
                    style={{ fontSize: `${sizes.instructorInfo}px` }}
                  >
                    {data.instructorTitle}
                  </p>
                )}
                {data.instructorDept.trim() && (
                  <p
                    className="text-neutral-600 leading-snug"
                    style={{
                      fontSize: `${Math.max(sizes.instructorInfo - 1, 9)}px`,
                    }}
                  >
                    {data.instructorDept}
                  </p>
                )}
                {showSecondTeacher && (
                  <div className="mt-3 pt-2.5 border-t border-neutral-200/80">
                    <p
                      className="font-bold text-neutral-900 mb-1"
                      style={{ fontSize: `${sizes.instructorInfo + 1}px` }}
                    >
                      {data.instructor2Name}
                    </p>
                    {data.instructor2Title.trim() && (
                      <p
                        className="text-neutral-800 mb-0.5"
                        style={{ fontSize: `${sizes.instructorInfo}px` }}
                      >
                        {data.instructor2Title}
                      </p>
                    )}
                    {data.instructor2Dept.trim() && (
                      <p
                        className="text-neutral-600 leading-snug"
                        style={{
                          fontSize: `${Math.max(sizes.instructorInfo - 1, 9)}px`,
                        }}
                      >
                        {data.instructor2Dept}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {data.submissionDate.trim() && (
              <div
                className={`mt-7 ${isModern ? "text-left" : "text-center"}`}
              >
                <p
                  className="font-bold uppercase tracking-[0.12em] text-neutral-500"
                  style={{
                    fontSize: `${Math.max(sizes.submissionDate - 3.5, 9)}px`,
                  }}
                >
                  {labels.dateOfSubmission}
                </p>
                <p
                  className="mt-1 font-bold text-neutral-900"
                  style={{ fontSize: `${sizes.submissionDate}px` }}
                >
                  {data.submissionDate}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* PAGE 2: OPTIONAL DECLARATION PAGE */}
      {data.includeDeclaration && showDeclarationPage !== false && (
        <div
          className="a4-page relative bg-white text-neutral-900 overflow-hidden select-none"
          style={{
            width: "794px",
            height: "1123px",
            fontFamily: fontStack,
            padding: "36px",
          }}
        >
          <div
            className="w-full h-full flex flex-col justify-between p-12"
            style={
              activeBorder !== "none"
                ? { border: `2px solid ${data.accentColor}` }
                : {}
            }
          >
            <div>
              <div className="text-center mt-6">
                <h2
                  className="text-[22px] font-bold uppercase tracking-wider"
                  style={{ color: data.accentColor }}
                >
                  {labels.declarationTitle}
                </h2>
                <div
                  className="mx-auto mt-3 w-36"
                  style={{ borderBottom: `2px solid ${data.accentColor}` }}
                />
              </div>

              <p
                className="mt-12 leading-[1.9] text-neutral-800 text-justify"
                style={{ fontSize: `${sizes.declarationText}px` }}
              >
                {getDefaultDeclarationText(data)}
              </p>
            </div>

            <div className="mb-16">
              <div className="w-64 border-t border-neutral-800 pt-2">
                <p className="text-[13px] font-bold text-neutral-700">
                  {labels.signature}
                </p>
                {data.studentName.trim() && (
                  <p className="text-[13px] text-neutral-600 mt-0.5">
                    {data.studentName}
                    {data.studentId ? ` (${data.studentId})` : ""}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
