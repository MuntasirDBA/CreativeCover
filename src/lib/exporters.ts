import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from "pdf-lib";
import { toPng } from "html-to-image";
import type { BorderDesign, CoverData } from "@/types/cover";
import {
  DEFAULT_TEXT_SIZES,
  findUniversityLogoPath,
} from "@/data/universities";

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const PX_TO_PT = A4_WIDTH / 794;

function hexToRgb(hex: string, fallback = rgb(0.08, 0.33, 0.18)) {
  const clean = (hex || "").replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return fallback;
  }
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

function hasUnsupportedWinAnsi(data: CoverData): boolean {
  const fields = [
    data.universityName,
    data.universitySubtitle,
    data.departmentHeader,
    data.customDocType,
    data.reportTitle,
    data.reportSubtitle,
    data.courseCode,
    data.courseTitle,
    data.studentName,
    data.studentId,
    data.studentDept,
    data.levelTerm,
    data.section,
    data.session,
    data.instructorName,
    data.instructorTitle,
    data.instructorDept,
    data.instructor2Name,
    data.instructor2Title,
    data.instructor2Dept,
    data.experimentNo,
    data.dateOfExperiment,
    data.submissionDate,
    data.declarationText,
    ...data.groupMembers.flatMap((m) => [m.name, m.studentId]),
  ];
  return fields.some((str) =>
    /[^\u0009\u000A\u000D\u0020-\u00FF]/.test(str || "")
  );
}

function sanitizeWinAnsi(text: string): string {
  return (text || "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\u000A\u000D\u0020-\u00FF]/g, " ");
}

function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const clean = sanitizeWinAnsi(text).trim();
  if (!clean) return [];
  const paragraphs = clean.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
          let chunk = "";
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, fontSize) <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawAlignedLines(
  page: PDFPage,
  lines: string[],
  opts: {
    x: number;
    y: number;
    maxWidth: number;
    font: PDFFont;
    size: number;
    lineHeight: number;
    color: ReturnType<typeof rgb>;
    align?: "left" | "center";
  }
): number {
  let cursorY = opts.y;
  for (const line of lines) {
    const w = opts.font.widthOfTextAtSize(line, opts.size);
    const drawX =
      opts.align === "center" ? opts.x + (opts.maxWidth - w) / 2 : opts.x;
    page.drawText(line, {
      x: drawX,
      y: cursorY,
      size: opts.size,
      font: opts.font,
      color: opts.color,
    });
    cursorY -= opts.lineHeight;
  }
  return cursorY;
}

export function resolveLogoSrc(data: CoverData): string | null {
  if (!data.showLogo) return null;
  if (data.customLogoDataUrl) return data.customLogoDataUrl;
  return findUniversityLogoPath(data.universitySlug);
}

async function rasterizeImageUrlToPngBytes(
  src: string
): Promise<Uint8Array | null> {
  if (typeof document === "undefined") return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || 400;
        canvas.height = img.naturalHeight || 400;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0);
        canvas.toBlob(async (blob) => {
          if (!blob) return resolve(null);
          resolve(new Uint8Array(await blob.arrayBuffer()));
        }, "image/png");
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function embedLogoImage(
  pdfDoc: PDFDocument,
  logoSrc: string | null
): Promise<PDFImage | null> {
  if (!logoSrc) return null;
  try {
    const res = await fetch(logoSrc);
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "";
    const lowerSrc = logoSrc.toLowerCase();
    const isWebp =
      lowerSrc.startsWith("data:image/webp") ||
      lowerSrc.endsWith(".webp") ||
      contentType.includes("webp");

    if (!isWebp) {
      const bytes = new Uint8Array(await res.arrayBuffer());
      try {
        if (
          lowerSrc.startsWith("data:image/jpeg") ||
          lowerSrc.startsWith("data:image/jpg") ||
          lowerSrc.endsWith(".jpg") ||
          lowerSrc.endsWith(".jpeg") ||
          contentType.includes("jpeg") ||
          contentType.includes("jpg")
        ) {
          return await pdfDoc.embedJpg(bytes);
        }
        return await pdfDoc.embedPng(bytes);
      } catch {
        // Fall through to canvas PNG rasterization if format headers differed
      }
    }

    const pngBytes = await rasterizeImageUrlToPngBytes(logoSrc);
    if (!pngBytes) return null;
    return await pdfDoc.embedPng(pngBytes);
  } catch {
    return null;
  }
}

export function getDisplayDocType(data: CoverData): string {
  if (data.docType === "Custom") {
    return data.customDocType.trim() || "Assignment";
  }
  return data.docType;
}

export function getDefaultDeclarationText(data: CoverData): string {
  if (data.declarationText.trim()) return data.declarationText.trim();
  const title = data.reportTitle.trim() || getDisplayDocType(data);
  const course = [data.courseCode.trim(), data.courseTitle.trim()]
    .filter(Boolean)
    .join(" — ");
  const subject = data.isGroup ? "We" : "I";
  const possessive = data.isGroup ? "our" : "my";

  if (data.banglaMode || data.template === "bangla-traditional") {
    return `আমি/আমরা এতদ্বারা ঘোষণা করছি যে "${title}" শীর্ষক এই প্রতিবেদনটি ${course || "নির্ধারিত কোর্স"}-এর অংশ হিসেবে সম্পূর্ণ ${data.isGroup ? "আমাদের" : "আমার"} নিজস্ব মৌলিক কাজ। এতে অন্য কোনো উৎস থেকে অনুমতিহীন অনুলিপি করা হয়নি।`;
  }

  return `${subject} hereby declare that this ${getDisplayDocType(data).toLowerCase()} titled "${title}"${course ? ` submitted for ${course}` : ""} is ${possessive} original academic work and has not been copied or submitted elsewhere for academic credit.`;
}

function resolvePdfBorder(data: CoverData): Exclude<BorderDesign, "auto"> {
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

function drawPdfBorder(
  page: PDFPage,
  border: Exclude<BorderDesign, "auto">,
  accent: ReturnType<typeof rgb>,
  goldAccent: ReturnType<typeof rgb>,
  borderLight: ReturnType<typeof rgb>,
  isMilitary: boolean
) {
  switch (border) {
    case "none":
      return;
    case "left-bar":
      page.drawRectangle({
        x: 0,
        y: 0,
        width: 14,
        height: A4_HEIGHT,
        color: accent,
      });
      return;
    case "top-bottom":
      page.drawRectangle({
        x: 26,
        y: A4_HEIGHT - 38,
        width: A4_WIDTH - 52,
        height: 12,
        color: accent,
      });
      page.drawRectangle({
        x: 26,
        y: 26,
        width: A4_WIDTH - 52,
        height: 12,
        color: accent,
      });
      page.drawRectangle({
        x: 26,
        y: 26,
        width: A4_WIDTH - 52,
        height: A4_HEIGHT - 52,
        borderColor: borderLight,
        borderWidth: 0.75,
      });
      return;
    case "single":
      page.drawRectangle({
        x: 28,
        y: 28,
        width: A4_WIDTH - 56,
        height: A4_HEIGHT - 56,
        borderColor: accent,
        borderWidth: 1.5,
      });
      return;
    case "dashed": {
      const x1 = 28;
      const y1 = 28;
      const x2 = A4_WIDTH - 28;
      const y2 = A4_HEIGHT - 28;
      page.drawRectangle({
        x: x1 + 4,
        y: y1 + 4,
        width: x2 - x1 - 8,
        height: y2 - y1 - 8,
        borderColor: borderLight,
        borderWidth: 0.6,
      });
      // Draw dashed segments along all 4 edges
      for (let x = x1; x < x2 - 8; x += 12) {
        page.drawLine({
          start: { x, y: y2 },
          end: { x: Math.min(x + 7, x2), y: y2 },
          thickness: 1.5,
          color: accent,
        });
        page.drawLine({
          start: { x, y: y1 },
          end: { x: Math.min(x + 7, x2), y: y1 },
          thickness: 1.5,
          color: accent,
        });
      }
      for (let y = y1; y < y2 - 8; y += 12) {
        page.drawLine({
          start: { x: x1, y },
          end: { x: x1, y: Math.min(y + 7, y2) },
          thickness: 1.5,
          color: accent,
        });
        page.drawLine({
          start: { x: x2, y },
          end: { x: x2, y: Math.min(y + 7, y2) },
          thickness: 1.5,
          color: accent,
        });
      }
      return;
    }
    case "corner-brackets": {
      const m = 28;
      const len = 38;
      const t = 3;
      // Top-left
      page.drawLine({ start: { x: m, y: A4_HEIGHT - m }, end: { x: m + len, y: A4_HEIGHT - m }, thickness: t, color: accent });
      page.drawLine({ start: { x: m, y: A4_HEIGHT - m }, end: { x: m, y: A4_HEIGHT - m - len }, thickness: t, color: accent });
      // Top-right
      page.drawLine({ start: { x: A4_WIDTH - m, y: A4_HEIGHT - m }, end: { x: A4_WIDTH - m - len, y: A4_HEIGHT - m }, thickness: t, color: accent });
      page.drawLine({ start: { x: A4_WIDTH - m, y: A4_HEIGHT - m }, end: { x: A4_WIDTH - m, y: A4_HEIGHT - m - len }, thickness: t, color: accent });
      // Bottom-left
      page.drawLine({ start: { x: m, y: m }, end: { x: m + len, y: m }, thickness: t, color: accent });
      page.drawLine({ start: { x: m, y: m }, end: { x: m, y: m + len }, thickness: t, color: accent });
      // Bottom-right
      page.drawLine({ start: { x: A4_WIDTH - m, y: m }, end: { x: A4_WIDTH - m - len, y: m }, thickness: t, color: accent });
      page.drawLine({ start: { x: A4_WIDTH - m, y: m }, end: { x: A4_WIDTH - m, y: m + len }, thickness: t, color: accent });
      return;
    }
    case "thick-thin":
      page.drawRectangle({
        x: 26,
        y: 26,
        width: A4_WIDTH - 52,
        height: A4_HEIGHT - 52,
        borderColor: accent,
        borderWidth: 2.2,
      });
      page.drawRectangle({
        x: 32,
        y: 32,
        width: A4_WIDTH - 64,
        height: A4_HEIGHT - 64,
        borderColor: isMilitary ? goldAccent : borderLight,
        borderWidth: isMilitary ? 1.2 : 0.8,
      });
      return;
    case "double":
    default:
      page.drawRectangle({
        x: 26,
        y: 26,
        width: A4_WIDTH - 52,
        height: A4_HEIGHT - 52,
        borderColor: accent,
        borderWidth: 2,
      });
      page.drawRectangle({
        x: 31,
        y: 31,
        width: A4_WIDTH - 62,
        height: A4_HEIGHT - 62,
        borderColor: accent,
        borderWidth: 0.6,
      });
  }
}

async function renderSnapshotPdfBytes(
  containerId: string
): Promise<Uint8Array> {
  const root = document.getElementById(containerId);
  if (!root) {
    throw new Error("Preview container not found for PDF snapshot.");
  }

  const pageEls = Array.from(root.querySelectorAll<HTMLElement>(".a4-page"));
  const targets = pageEls.length > 0 ? pageEls : [root];

  const pdfDoc = await PDFDocument.create();
  for (const el of targets) {
    const pngDataUrl = await toPng(el, {
      width: 794,
      height: 1123,
      pixelRatio: 2.5,
      backgroundColor: "#ffffff",
      style: {
        transform: "none",
        transformOrigin: "top left",
      },
    });
    const pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer());
    const img = await pdfDoc.embedPng(pngBytes);
    const page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
    page.drawImage(img, {
      x: 0,
      y: 0,
      width: A4_WIDTH,
      height: A4_HEIGHT,
    });
  }

  return pdfDoc.save();
}

function compactDeptLabel(dept: string): string {
  const trimmed = (dept || "").trim();
  if (!trimmed) return "";
  const paren = trimmed.match(/\(([^)]+)\)/);
  if (paren) return paren[1].trim();
  return trimmed.replace(/^Department of\s+/i, "").trim();
}

function formatLegacyLevelTerm(levelTerm: string): string {
  const raw = sanitizeWinAnsi((levelTerm || "").trim());
  const match = raw.match(/Level\s*[:\-]?\s*([^,\s]+)[,\s]+Term\s*[:\-]?\s*(.+)/i);
  if (match) {
    return `Level: ${match[1].trim()}     Term: ${match[2].trim()}`;
  }
  return raw;
}

function extractLegacyAssignNo(data: CoverData): string {
  const sub = (data.reportSubtitle || "").trim();
  if (!sub) return data.experimentNo.trim();
  const colonIdx = sub.indexOf(":");
  if (colonIdx !== -1 && /assignment|report|exp/i.test(sub.slice(0, colonIdx))) {
    return sub.slice(colonIdx + 1).trim();
  }
  return sub;
}

function drawLabelValueLines(
  page: PDFPage,
  label: string,
  value: string,
  opts: {
    x: number;
    y: number;
    maxWidth: number;
    labelFont: PDFFont;
    valueFont: PDFFont;
    size: number;
    lineHeight: number;
    color: ReturnType<typeof rgb>;
  }
): number {
  const cleanLabel = sanitizeWinAnsi(label);
  const cleanVal = sanitizeWinAnsi(value).trim();
  const labelW = opts.labelFont.widthOfTextAtSize(cleanLabel, opts.size);
  page.drawText(cleanLabel, {
    x: opts.x,
    y: opts.y,
    size: opts.size,
    font: opts.labelFont,
    color: opts.color,
  });

  if (!cleanVal) {
    return opts.y - opts.lineHeight;
  }

  const words = cleanVal.split(/\s+/).filter(Boolean);
  let firstLine = "";
  let idx = 0;
  const firstAvail = Math.max(opts.maxWidth - labelW, 40);
  while (idx < words.length) {
    const candidate = firstLine ? `${firstLine} ${words[idx]}` : words[idx];
    if (opts.valueFont.widthOfTextAtSize(candidate, opts.size) <= firstAvail) {
      firstLine = candidate;
      idx++;
    } else {
      break;
    }
  }
  if (!firstLine && words.length > 0) {
    firstLine = words[0];
    idx = 1;
  }
  page.drawText(firstLine, {
    x: opts.x + labelW,
    y: opts.y,
    size: opts.size,
    font: opts.valueFont,
    color: opts.color,
  });

  let cursorY = opts.y - opts.lineHeight;
  const restText = words.slice(idx).join(" ");
  if (restText) {
    const restLines = wrapText(restText, opts.valueFont, opts.size, opts.maxWidth);
    cursorY = drawAlignedLines(page, restLines, {
      x: opts.x,
      y: cursorY,
      maxWidth: opts.maxWidth,
      font: opts.valueFont,
      size: opts.size,
      lineHeight: opts.lineHeight,
      color: opts.color,
      align: "left",
    });
  }
  return cursorY;
}

function drawLegacyPdfPage(
  page: PDFPage,
  data: CoverData,
  opts: {
    logoImg: PDFImage | null;
    fontRegular: PDFFont;
    fontBold: PDFFont;
    fontBoldItalic: PDFFont;
    accent: ReturnType<typeof rgb>;
    darkText: ReturnType<typeof rgb>;
    pt: (px: number) => number;
  }
) {
  const { logoImg, fontRegular, fontBold, fontBoldItalic, accent, darkText, pt } =
    opts;
  const sizes = { ...DEFAULT_TEXT_SIZES, ...(data.textSizes ?? {}) };
  const isLab = data.docType === "Lab Report";
  const marginX = 56;
  const contentWidth = A4_WIDTH - marginX * 2;
  const showSecondTeacher =
    isLab && data.hasSecondInstructor && Boolean(data.instructor2Name.trim());

  if (logoImg && (!isLab || data.watermarkLogo)) {
    const wmSize = 310;
    const aspect = logoImg.width / logoImg.height;
    const wmW = aspect >= 1 ? wmSize : wmSize * aspect;
    const wmH = aspect >= 1 ? wmSize / aspect : wmSize;
    page.drawImage(logoImg, {
      x: (A4_WIDTH - wmW) / 2,
      y: (A4_HEIGHT - wmH) / 2 - 15,
      width: wmW,
      height: wmH,
      opacity: isLab ? 0.06 : 0.14,
    });
  }

  let y = A4_HEIGHT - 64;

  if (isLab) {
    // LEGACY LAB REPORT VECTOR PDF
    if (data.showUniversityName && data.universityName.trim()) {
      const uPt = Math.max(pt(sizes.universityName), 14);
      const uLines = wrapText(data.universityName, fontBold, uPt, contentWidth);
      y = drawAlignedLines(page, uLines, {
        x: marginX,
        y,
        maxWidth: contentWidth,
        font: fontBold,
        size: uPt,
        lineHeight: uPt * 1.28,
        color: darkText,
        align: "center",
      });
    }
    if (data.departmentHeader.trim()) {
      const dPt = Math.max(pt(sizes.departmentHeader + 1), 10.5);
      const dLines = wrapText(data.departmentHeader, fontRegular, dPt, contentWidth);
      y = drawAlignedLines(page, dLines, {
        x: marginX,
        y: y - 4,
        maxWidth: contentWidth,
        font: fontRegular,
        size: dPt,
        lineHeight: dPt * 1.3,
        color: darkText,
        align: "center",
      });
    }
    if (logoImg) {
      const targetH = Math.min(Math.max(data.logoSize * PX_TO_PT, 36), 115);
      const targetW = targetH * (logoImg.width / logoImg.height);
      y -= 10;
      page.drawImage(logoImg, {
        x: (A4_WIDTH - targetW) / 2,
        y: y - targetH,
        width: targetW,
        height: targetH,
      });
      y -= targetH + 22;
    } else {
      y -= 18;
    }

    const heading = sanitizeWinAnsi(getDisplayDocType(data).toUpperCase());
    const hPt = Math.max(pt(sizes.docType + 6), 15);
    const hw = fontBold.widthOfTextAtSize(heading, hPt);
    const hx = (A4_WIDTH - hw) / 2;
    page.drawText(heading, {
      x: hx,
      y,
      size: hPt,
      font: fontBold,
      color: darkText,
    });
    page.drawLine({
      start: { x: hx, y: y - 2.5 },
      end: { x: hx + hw, y: y - 2.5 },
      thickness: 1.1,
      color: darkText,
    });

    y -= 28;
    const bodyPt = pt(sizes.courseInfo);
    const lineH = bodyPt * 1.55;
    if (data.courseCode.trim()) {
      y = drawLabelValueLines(page, "Course Code: ", data.courseCode, {
        x: marginX,
        y,
        maxWidth: contentWidth,
        labelFont: fontRegular,
        valueFont: fontRegular,
        size: bodyPt,
        lineHeight: lineH,
        color: darkText,
      });
      y -= 4;
    }
    if (data.courseTitle.trim()) {
      y = drawLabelValueLines(page, "Course Title: ", data.courseTitle, {
        x: marginX,
        y,
        maxWidth: contentWidth,
        labelFont: fontRegular,
        valueFont: fontRegular,
        size: bodyPt,
        lineHeight: lineH,
        color: darkText,
      });
      y -= 4;
    }
    const repNo = data.experimentNo.trim() || data.reportSubtitle.trim();
    if (repNo) {
      y = drawLabelValueLines(page, "Report No: ", repNo, {
        x: marginX,
        y,
        maxWidth: contentWidth,
        labelFont: fontRegular,
        valueFont: fontRegular,
        size: bodyPt,
        lineHeight: lineH,
        color: darkText,
      });
      y -= 4;
    }
    if (data.reportTitle.trim()) {
      const rtPt = Math.max(pt(sizes.reportTitle - 8), bodyPt);
      y = drawLabelValueLines(page, "Report Title: ", data.reportTitle, {
        x: marginX,
        y,
        maxWidth: contentWidth,
        labelFont: fontRegular,
        valueFont: fontRegular,
        size: rtPt,
        lineHeight: rtPt * 1.5,
        color: darkText,
      });
      y -= 8;
    }

    // Comment box
    page.drawText("Comment:", {
      x: marginX,
      y,
      size: bodyPt,
      font: fontBold,
      color: darkText,
    });
    const commentBoxH = 92;
    const commentBoxY = y - 10 - commentBoxH;
    page.drawRectangle({
      x: marginX,
      y: commentBoxY,
      width: contentWidth,
      height: commentBoxH,
      borderColor: darkText,
      borderWidth: 0.9,
    });

    // Bottom Submitted By / Submitted To double-framed table
    const tableTop = Math.min(commentBoxY - 18, 250);
    const tableBottom = 50;
    const tableH = Math.max(tableTop - tableBottom, 165);
    const pad = 3;
    const cellW = (contentWidth - pad * 3) / 2;

    page.drawRectangle({
      x: marginX,
      y: tableTop - tableH,
      width: contentWidth,
      height: tableH,
      borderColor: darkText,
      borderWidth: 0.85,
    });
    page.drawRectangle({
      x: marginX + pad,
      y: tableTop - tableH + pad,
      width: cellW,
      height: tableH - pad * 2,
      borderColor: darkText,
      borderWidth: 0.75,
    });
    const rightCellX = marginX + pad * 2 + cellW;
    page.drawRectangle({
      x: rightCellX,
      y: tableTop - tableH + pad,
      width: cellW,
      height: tableH - pad * 2,
      borderColor: darkText,
      borderWidth: 0.75,
    });

    const hdrPt = pt(sizes.submittedHeader + 2);
    const stuPt = pt(sizes.studentInfo);
    const insPt = pt(sizes.instructorInfo);

    // Left Box Content
    const lx = marginX + pad + 10;
    const lMaxW = cellW - 20;
    let ly = tableTop - pad - 18;
    const sbHdr = "Submitted By:";
    page.drawText(sbHdr, {
      x: lx,
      y: ly,
      size: hdrPt,
      font: fontBold,
      color: darkText,
    });
    page.drawLine({
      start: { x: lx, y: ly - 2 },
      end: { x: lx + fontBold.widthOfTextAtSize(sbHdr, hdrPt), y: ly - 2 },
      thickness: 0.8,
      color: darkText,
    });
    ly -= hdrPt * 1.7;

    const leftLines: string[] = [];
    if (data.isGroup) {
      data.groupMembers.forEach((m, idx) => {
        const nm = m.name.trim() || `Member ${idx + 1}`;
        leftLines.push(m.studentId.trim() ? `${nm} (${m.studentId.trim()})` : nm);
      });
    } else {
      if (data.studentName.trim()) leftLines.push(`Name: ${data.studentName.trim()}`);
      if (data.studentId.trim()) leftLines.push(`ID: ${data.studentId.trim()}`);
    }
    if (data.levelTerm.trim()) leftLines.push(formatLegacyLevelTerm(data.levelTerm));
    if (data.section.trim()) leftLines.push(`Section: ${data.section.trim()}`);
    if (data.session.trim()) leftLines.push(`Session: ${data.session.trim()}`);
    leftLines.push(`Experiment Date: ${data.dateOfExperiment.trim()}`);
    leftLines.push(`Submission Date: ${data.submissionDate.trim()}`);

    for (const ln of leftLines) {
      if (ly < tableTop - tableH + 14) break;
      const wrapped = wrapText(ln, fontBold, stuPt, lMaxW);
      ly = drawAlignedLines(page, wrapped, {
        x: lx,
        y: ly,
        maxWidth: lMaxW,
        font: fontBold,
        size: stuPt,
        lineHeight: stuPt * 1.5,
        color: darkText,
        align: "left",
      });
      ly -= 2;
    }

    // Right Box Content
    const rx = rightCellX + 10;
    const rMaxW = cellW - 20;
    let ry = tableTop - pad - 18;
    const stHdr = "Submitted To:";
    page.drawText(stHdr, {
      x: rx,
      y: ry,
      size: hdrPt,
      font: fontBold,
      color: darkText,
    });
    page.drawLine({
      start: { x: rx, y: ry - 2 },
      end: { x: rx + fontBold.widthOfTextAtSize(stHdr, hdrPt), y: ry - 2 },
      thickness: 0.8,
      color: darkText,
    });
    ry -= hdrPt * 1.7;

    const rightLines: string[] = [];
    if (data.instructorName.trim()) {
      rightLines.push(`Teacher Name: ${data.instructorName.trim()}`);
    }
    const des1 = [data.instructorTitle.trim(), compactDeptLabel(data.instructorDept)]
      .filter(Boolean)
      .join(", ");
    if (des1) rightLines.push(`Designation: ${des1}`);
    if (showSecondTeacher) {
      rightLines.push(`Teacher Name: ${data.instructor2Name.trim()}`);
      const des2 = [
        data.instructor2Title.trim(),
        compactDeptLabel(data.instructor2Dept),
      ]
        .filter(Boolean)
        .join(", ");
      if (des2) rightLines.push(`Designation: ${des2}`);
    }

    for (const ln of rightLines) {
      if (ry < tableTop - tableH + 28) break;
      const wrapped = wrapText(ln, fontBold, insPt, rMaxW);
      ry = drawAlignedLines(page, wrapped, {
        x: rx,
        y: ry,
        maxWidth: rMaxW,
        font: fontBold,
        size: insPt,
        lineHeight: insPt * 1.48,
        color: darkText,
        align: "left",
      });
      ry -= 2;
    }

    page.drawText("Signature & Date: _________________", {
      x: rx,
      y: tableTop - tableH + pad + 14,
      size: insPt,
      font: fontBold,
      color: darkText,
    });
    return;
  }

  // LEGACY ASSIGNMENT VECTOR PDF
  if (data.showUniversityName && data.universityName.trim()) {
    const uPt = Math.max(pt(sizes.universityName + 6), 17.5);
    const uLines = wrapText(data.universityName, fontBold, uPt, contentWidth);
    y = drawAlignedLines(page, uLines, {
      x: marginX,
      y,
      maxWidth: contentWidth,
      font: fontBold,
      size: uPt,
      lineHeight: uPt * 1.24,
      color: accent,
      align: "center",
    });
  }

  if (logoImg) {
    const targetH = Math.min(Math.max(data.logoSize * PX_TO_PT, 36), 115);
    const targetW = targetH * (logoImg.width / logoImg.height);
    y -= 10;
    page.drawImage(logoImg, {
      x: (A4_WIDTH - targetW) / 2,
      y: y - targetH,
      width: targetW,
      height: targetH,
    });
    y -= targetH + 28;
  } else {
    y -= 24;
  }

  const docTitle = sanitizeWinAnsi(getDisplayDocType(data));
  const titlePt = Math.max(pt(sizes.docType * 2.8), 28);
  const titleW = fontBoldItalic.widthOfTextAtSize(docTitle, titlePt);
  const titleX = (A4_WIDTH - titleW) / 2;
  const titleColor = hexToRgb(data.docTypeBoxColor || "", rgb(0.145, 0.388, 0.62));
  page.drawText(docTitle, {
    x: titleX + 1,
    y: y - 1,
    size: titlePt,
    font: fontBoldItalic,
    color: rgb(0.78, 0.8, 0.82),
  });
  page.drawText(docTitle, {
    x: titleX,
    y,
    size: titlePt,
    font: fontBoldItalic,
    color: titleColor,
  });

  y -= 42;
  const infoPt = Math.max(pt(sizes.courseInfo), 11);
  const infoLineH = infoPt * 1.55;
  if (data.departmentHeader.trim()) {
    const cleanDept = data.departmentHeader
      .trim()
      .replace(/^Department of\s+/i, "");
    y = drawLabelValueLines(page, "Department: ", cleanDept, {
      x: marginX,
      y,
      maxWidth: contentWidth,
      labelFont: fontBoldItalic,
      valueFont: fontRegular,
      size: infoPt,
      lineHeight: infoLineH,
      color: darkText,
    });
    y -= 6;
  }
  if (data.courseTitle.trim()) {
    y = drawLabelValueLines(page, "Course Title: ", data.courseTitle, {
      x: marginX,
      y,
      maxWidth: contentWidth,
      labelFont: fontBoldItalic,
      valueFont: fontRegular,
      size: infoPt,
      lineHeight: infoLineH,
      color: darkText,
    });
    y -= 6;
  }
  if (data.courseCode.trim()) {
    y = drawLabelValueLines(page, "Course No: ", data.courseCode, {
      x: marginX,
      y,
      maxWidth: contentWidth,
      labelFont: fontBoldItalic,
      valueFont: fontRegular,
      size: infoPt,
      lineHeight: infoLineH,
      color: darkText,
    });
    y -= 6;
  }
  const assignNo = extractLegacyAssignNo(data);
  if (assignNo) {
    y = drawLabelValueLines(page, "Assignment No: ", assignNo, {
      x: marginX,
      y,
      maxWidth: contentWidth,
      labelFont: fontBoldItalic,
      valueFont: fontRegular,
      size: infoPt,
      lineHeight: infoLineH,
      color: darkText,
    });
    y -= 6;
  }
  if (data.reportTitle.trim()) {
    const topicPt = Math.max(pt(sizes.reportTitle - 7), infoPt);
    y = drawLabelValueLines(page, "Topic: ", data.reportTitle, {
      x: marginX,
      y,
      maxWidth: contentWidth,
      labelFont: fontBoldItalic,
      valueFont: fontRegular,
      size: topicPt,
      lineHeight: topicPt * 1.48,
      color: darkText,
    });
  }

  // Two Separate Boxes at Bottom
  const gap = 22;
  const boxW = (contentWidth - gap) / 2;
  const leftBoxX = marginX;
  const rightBoxX = marginX + boxW + gap;
  const hdrPt = pt(sizes.submittedHeader + 2);
  const stuPt = pt(sizes.studentInfo);
  const insPt = pt(sizes.instructorInfo);

  const boxTop = Math.min(y - 42, 232);
  const boxBottom = 56;
  const boxH = Math.max(boxTop - boxBottom, 145);

  page.drawText("Submitted By:", {
    x: leftBoxX,
    y: boxTop + 10,
    size: hdrPt,
    font: fontBoldItalic,
    color: darkText,
  });
  page.drawText("Submitted To:", {
    x: rightBoxX,
    y: boxTop + 10,
    size: hdrPt,
    font: fontBoldItalic,
    color: darkText,
  });

  page.drawRectangle({
    x: leftBoxX,
    y: boxTop - boxH,
    width: boxW,
    height: boxH,
    borderColor: darkText,
    borderWidth: 0.9,
  });
  page.drawRectangle({
    x: rightBoxX,
    y: boxTop - boxH,
    width: boxW,
    height: boxH,
    borderColor: darkText,
    borderWidth: 0.9,
  });

  const leftItems: string[] = [];
  if (data.isGroup) {
    data.groupMembers.forEach((m, idx) => {
      const nm = m.name.trim() || `Member ${idx + 1}`;
      leftItems.push(m.studentId.trim() ? `${nm} (${m.studentId.trim()})` : nm);
    });
  } else {
    if (data.studentName.trim()) leftItems.push(`Name: ${data.studentName.trim()}`);
    if (data.studentId.trim()) leftItems.push(`Roll: ${data.studentId.trim()}`);
  }
  if (data.levelTerm.trim()) leftItems.push(formatLegacyLevelTerm(data.levelTerm));
  if (data.section.trim()) leftItems.push(`Section: ${data.section.trim()}`);
  if (data.session.trim()) leftItems.push(`Session: ${data.session.trim()}`);
  if (data.dateOfExperiment.trim()) {
    leftItems.push(`Date of Assignment: ${data.dateOfExperiment.trim()}`);
  }
  if (data.submissionDate.trim()) {
    leftItems.push(`Date of Submission: ${data.submissionDate.trim()}`);
  }

  let ly = boxTop - 20;
  for (const item of leftItems) {
    if (ly < boxTop - boxH + 14) break;
    const lines = wrapText(item, fontBoldItalic, stuPt, boxW - 20);
    ly = drawAlignedLines(page, lines, {
      x: leftBoxX + 10,
      y: ly,
      maxWidth: boxW - 20,
      font: fontBoldItalic,
      size: stuPt,
      lineHeight: stuPt * 1.55,
      color: darkText,
      align: "left",
    });
    ly -= 4;
  }

  const rightItems: string[] = ["Name of Teacher:"];
  if (data.instructorName.trim()) rightItems.push(data.instructorName.trim());
  const des1 = [data.instructorTitle.trim(), compactDeptLabel(data.instructorDept)]
    .filter(Boolean)
    .join(", ");
  if (des1) rightItems.push(`Designation: ${des1}`);

  let ry = boxTop - 20;
  for (const item of rightItems) {
    if (ry < boxTop - boxH + 28) break;
    const lines = wrapText(item, fontBoldItalic, insPt, boxW - 20);
    ry = drawAlignedLines(page, lines, {
      x: rightBoxX + 10,
      y: ry,
      maxWidth: boxW - 20,
      font: fontBoldItalic,
      size: insPt,
      lineHeight: insPt * 1.55,
      color: darkText,
      align: "left",
    });
    ry -= 5;
  }

  page.drawText("Signature: ..........................", {
    x: rightBoxX + 10,
    y: boxTop - boxH + 16,
    size: insPt,
    font: fontBoldItalic,
    color: darkText,
  });
}

export async function generateCoverPdfBytes(
  data: CoverData,
  previewContainerId = "a4-export-source"
): Promise<{ bytes: Uint8Array; mode: "vector" | "raster" }> {
  if (
    data.banglaMode ||
    data.template === "bangla-traditional" ||
    hasUnsupportedWinAnsi(data)
  ) {
    const bytes = await renderSnapshotPdfBytes(previewContainerId);
    return { bytes, mode: "raster" };
  }

  const sizes = { ...DEFAULT_TEXT_SIZES, ...(data.textSizes ?? {}) };
  const pt = (px: number) => Math.max(7, +(px * PX_TO_PT).toFixed(2));

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(data.reportTitle || "Assignment Cover Page");
  pdfDoc.setAuthor(data.studentName || "Student");
  pdfDoc.setCreator("Creative Cover (by Memes Dept. of BAUST)");

  const useSans =
    data.fontFamily === "helvetica" ||
    data.fontFamily === "inter" ||
    data.fontFamily === "roboto" ||
    data.fontFamily === "poppins";
  const fontRegular = await pdfDoc.embedFont(
    useSans ? StandardFonts.Helvetica : StandardFonts.TimesRoman
  );
  const fontBold = await pdfDoc.embedFont(
    useSans ? StandardFonts.HelveticaBold : StandardFonts.TimesRomanBold
  );
  const fontItalic = await pdfDoc.embedFont(
    useSans ? StandardFonts.HelveticaOblique : StandardFonts.TimesRomanItalic
  );
  const fontBoldItalic = await pdfDoc.embedFont(
    useSans
      ? StandardFonts.HelveticaBoldOblique
      : StandardFonts.TimesRomanBoldItalic
  );

  const page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  const accent = hexToRgb(data.accentColor);
  const goldAccent = rgb(0.71, 0.33, 0.04);
  const darkText = rgb(0.07, 0.09, 0.14);
  const mutedText = rgb(0.36, 0.4, 0.46);
  const borderLight = rgb(0.82, 0.84, 0.87);

  const isModern = data.template === "modern";
  const isExecutive = data.template === "executive";
  const isEngineering = data.template === "engineering";
  const isMilitary = data.template === "military-crest";
  const isBorderedCard = data.template === "bordered-card";
  const isSplitAccent = data.template === "split-accent";
  const isHeritage = data.template === "serif-heritage";
  const align: "left" | "center" = isModern ? "left" : "center";

  const activeBorder = resolvePdfBorder(data);
  drawPdfBorder(page, activeBorder, accent, goldAccent, borderLight, isMilitary);

  const logoImg = await embedLogoImage(pdfDoc, resolveLogoSrc(data));
  const marginX = isModern ? 64 : 58;
  const contentWidth = A4_WIDTH - marginX * 2;

  if (data.template === "legacy") {
    drawLegacyPdfPage(page, data, {
      logoImg,
      fontRegular,
      fontBold,
      fontBoldItalic,
      accent,
      darkText,
      pt,
    });
  } else {
    if (logoImg && data.watermarkLogo) {
      const wmSize = 250;
      const aspect = logoImg.width / logoImg.height;
      const wmW = aspect >= 1 ? wmSize : wmSize * aspect;
      const wmH = aspect >= 1 ? wmSize / aspect : wmSize;
      page.drawImage(logoImg, {
        x: (A4_WIDTH - wmW) / 2,
        y: (A4_HEIGHT - wmH) / 2 - 20,
        width: wmW,
        height: wmH,
        opacity: 0.06,
      });
    }

  let y = A4_HEIGHT - 64;

  const univNamePt = pt(sizes.universityName);
  const univSubPt = pt(sizes.universitySubtitle);
  const deptPt = pt(sizes.departmentHeader);
  const docTypePt = pt(sizes.docType);
  const repSubPt = pt(sizes.reportSubtitle);
  const repTitlePt = pt(sizes.reportTitle);
  const coursePt = pt(sizes.courseInfo);
  const metaPt = pt(sizes.metaRow);
  const subHdrPt = pt(sizes.submittedHeader);
  const stuPt = pt(sizes.studentInfo);
  const insPt = pt(sizes.instructorInfo);
  const datePt = pt(sizes.submissionDate);

  // Header
  if (isExecutive) {
    const bandHeight = 158;
    page.drawRectangle({
      x: 31,
      y: A4_HEIGHT - 31 - bandHeight,
      width: A4_WIDTH - 62,
      height: bandHeight,
      color: accent,
    });
    y = A4_HEIGHT - 66;
    if (logoImg) {
      const targetH = Math.min(Math.max(data.logoSize * PX_TO_PT, 36), 72);
      const targetW = targetH * (logoImg.width / logoImg.height);
      page.drawImage(logoImg, {
        x: (A4_WIDTH - targetW) / 2,
        y: y - targetH + 10,
        width: targetW,
        height: targetH,
      });
      y -= targetH + 8;
    }
    if (data.showUniversityName && data.universityName.trim()) {
      const uLines = wrapText(
        data.universityName.toUpperCase(),
        fontBold,
        univNamePt,
        contentWidth - 20
      );
      y = drawAlignedLines(page, uLines, {
        x: marginX,
        y,
        maxWidth: contentWidth,
        font: fontBold,
        size: univNamePt,
        lineHeight: univNamePt * 1.25,
        color: rgb(1, 1, 1),
        align: "center",
      });
    }
    if (data.universitySubtitle.trim()) {
      const sLines = wrapText(
        data.universitySubtitle,
        fontRegular,
        univSubPt,
        contentWidth - 20
      );
      y = drawAlignedLines(page, sLines, {
        x: marginX,
        y: y - 2,
        maxWidth: contentWidth,
        font: fontRegular,
        size: univSubPt,
        lineHeight: univSubPt * 1.3,
        color: rgb(0.92, 0.94, 0.96),
        align: "center",
      });
    }
    y = A4_HEIGHT - 31 - bandHeight - 28;
  } else {
    if (logoImg) {
      const targetH = Math.min(Math.max(data.logoSize * PX_TO_PT, 36), 115);
      const targetW = targetH * (logoImg.width / logoImg.height);
      const logoX = align === "center" ? (A4_WIDTH - targetW) / 2 : marginX;
      page.drawImage(logoImg, {
        x: logoX,
        y: y - targetH + 14,
        width: targetW,
        height: targetH,
      });
      y -= targetH + 14;
    }

    if (data.showUniversityName && data.universityName.trim()) {
      const uLines = wrapText(
        data.universityName.toUpperCase(),
        fontBold,
        univNamePt,
        contentWidth
      );
      y = drawAlignedLines(page, uLines, {
        x: marginX,
        y,
        maxWidth: contentWidth,
        font: fontBold,
        size: univNamePt,
        lineHeight: univNamePt * 1.28,
        color: accent,
        align,
      });
    }

    if (data.universitySubtitle.trim()) {
      const subLines = wrapText(
        data.universitySubtitle,
        fontItalic,
        univSubPt,
        contentWidth
      );
      y = drawAlignedLines(page, subLines, {
        x: marginX,
        y: y - 2,
        maxWidth: contentWidth,
        font: fontItalic,
        size: univSubPt,
        lineHeight: univSubPt * 1.3,
        color: mutedText,
        align,
      });
    }
  }

  if (data.departmentHeader.trim()) {
    const deptLines = wrapText(
      data.departmentHeader.toUpperCase(),
      fontBold,
      deptPt,
      contentWidth
    );
    y = drawAlignedLines(page, deptLines, {
      x: marginX,
      y: y - 8,
      maxWidth: contentWidth,
      font: fontBold,
      size: deptPt,
      lineHeight: deptPt * 1.32,
      color: darkText,
      align,
    });
  }

  // Divider below header
  y -= 10;
  page.drawLine({
    start: { x: marginX, y },
    end: { x: A4_WIDTH - marginX, y },
    thickness: isEngineering || isMilitary || isHeritage ? 1.5 : 0.8,
    color: isEngineering || isMilitary || isHeritage ? accent : borderLight,
  });
  if (isMilitary || isHeritage) {
    page.drawLine({
      start: { x: marginX, y: y - 3 },
      end: { x: A4_WIDTH - marginX, y: y - 3 },
      thickness: 0.7,
      color: isMilitary ? goldAccent : accent,
    });
  }

  // Document Type Badge (respects showDocTypeBox, docTypeBoxFilled, docTypeBoxColor)
  y -= 34;
  const docTypeText = sanitizeWinAnsi(getDisplayDocType(data).toUpperCase());
  const docBoxRgb = hexToRgb(data.docTypeBoxColor || "", accent);
  const showDocBox = data.showDocTypeBox ?? true;
  const filledBadge =
    data.docTypeBoxFilled ?? (isEngineering || isMilitary || isSplitAccent);

  const badgeTextW = fontBold.widthOfTextAtSize(docTypeText, docTypePt);
  const badgeW = badgeTextW + (showDocBox ? 30 : 0);
  const badgeH = docTypePt + 13;
  const badgeX = align === "center" ? (A4_WIDTH - badgeW) / 2 : marginX;

  if (showDocBox) {
    page.drawRectangle({
      x: badgeX,
      y: y - 6,
      width: badgeW,
      height: badgeH,
      borderColor: docBoxRgb,
      borderWidth: 1.1,
      color: filledBadge ? docBoxRgb : rgb(0.97, 0.98, 0.98),
    });
  }

  page.drawText(docTypeText, {
    x: showDocBox ? badgeX + 15 : badgeX,
    y: y + 1,
    size: docTypePt,
    font: fontBold,
    color: showDocBox && filledBadge ? rgb(1, 1, 1) : docBoxRgb,
  });

  y -= 24;

  // Subtitle / Assignment No / Experiment No
  const subParts: string[] = [];
  if (data.reportSubtitle.trim()) subParts.push(data.reportSubtitle.trim());
  if (data.docType === "Lab Report" && data.experimentNo.trim()) {
    subParts.push(`Experiment No: ${data.experimentNo.trim()}`);
  }
  if (subParts.length > 0) {
    const stLines = wrapText(
      subParts.join("  •  "),
      fontBold,
      repSubPt,
      contentWidth
    );
    y = drawAlignedLines(page, stLines, {
      x: marginX,
      y,
      maxWidth: contentWidth,
      font: fontBold,
      size: repSubPt,
      lineHeight: repSubPt * 1.35,
      color: mutedText,
      align,
    });
    y -= 6;
  }

  // Report Title
  if (data.reportTitle.trim()) {
    const titleLines = wrapText(
      data.reportTitle,
      fontBold,
      repTitlePt,
      contentWidth
    );
    y = drawAlignedLines(page, titleLines, {
      x: marginX,
      y: y - 4,
      maxWidth: contentWidth,
      font: fontBold,
      size: repTitlePt,
      lineHeight: repTitlePt * 1.3,
      color: darkText,
      align,
    });
  }

  // Course Block — explicitly stacked: Course Code above, Course Title below!
  if (data.courseCode.trim() || data.courseTitle.trim()) {
    y -= 18;
    const codeLines = data.courseCode.trim()
      ? wrapText(
          `Course Code: ${data.courseCode.trim()}`,
          fontBold,
          coursePt,
          contentWidth - 20
        )
      : [];
    const titleLines = data.courseTitle.trim()
      ? wrapText(
          `Course Title: ${data.courseTitle.trim()}`,
          fontBold,
          coursePt,
          contentWidth - 20
        )
      : [];

    const lineH = coursePt * 1.45;
    const totalCourseLines = codeLines.length + titleLines.length;
    const gapBetweenCodeAndTitle =
      codeLines.length > 0 && titleLines.length > 0 ? 4 : 0;
    const showCBox = data.showCourseBox ?? true;
    const padV = showCBox ? 18 : 6;
    const boxH = totalCourseLines * lineH + gapBetweenCodeAndTitle + padV;

    if (showCBox) {
      const boxBorderRgb = hexToRgb(
        data.courseBoxBorderColor || "",
        isBorderedCard ? accent : borderLight
      );
      const boxBgRgb = hexToRgb(
        data.courseBoxBgColor || "",
        isHeritage ? rgb(0.95, 0.99, 0.96) : rgb(0.975, 0.98, 0.985)
      );
      page.drawRectangle({
        x: marginX,
        y: y - boxH + 14,
        width: contentWidth,
        height: boxH,
        color: boxBgRgb,
        borderColor: boxBorderRgb,
        borderWidth: 1.1,
      });
    }

    let cy = y - (showCBox ? 2 : 0);
    if (codeLines.length > 0) {
      cy = drawAlignedLines(page, codeLines, {
        x: marginX + (showCBox ? 10 : 0),
        y: cy,
        maxWidth: contentWidth - (showCBox ? 20 : 0),
        font: fontBold,
        size: coursePt,
        lineHeight: lineH,
        color: accent,
        align,
      });
    }
    if (titleLines.length > 0) {
      drawAlignedLines(page, titleLines, {
        x: marginX + (showCBox ? 10 : 0),
        y: cy - gapBetweenCodeAndTitle,
        maxWidth: contentWidth - (showCBox ? 20 : 0),
        font: fontBold,
        size: coursePt,
        lineHeight: lineH,
        color: darkText,
        align,
      });
    }
    y -= boxH + 6;
  }

  // Lab Experiment Date Row (Level/Term, Section & Session appear in Submitted By only)
  const metaParts: string[] = [];
  if (data.docType === "Lab Report" && data.dateOfExperiment.trim()) {
    metaParts.push(`Date of Exp: ${data.dateOfExperiment.trim()}`);
  }
  if (metaParts.length > 0) {
    const mLines = wrapText(
      metaParts.join("   |   "),
      fontRegular,
      metaPt,
      contentWidth
    );
    y = drawAlignedLines(page, mLines, {
      x: marginX,
      y: y - 6,
      maxWidth: contentWidth,
      font: fontRegular,
      size: metaPt,
      lineHeight: metaPt * 1.35,
      color: mutedText,
      align,
    });
  }

  // Submitted By / Submitted To Card
  const cardTop = Math.min(y - 22, 355);
  const colW = (contentWidth - 24) / 2;
  const leftX = marginX;
  const rightX = marginX + colW + 24;

  const leftItems: {
    text: string;
    bold?: boolean;
    size: number;
    muted?: boolean;
  }[] = [];
  if (data.isGroup) {
    data.groupMembers.forEach((m, idx) => {
      const name = m.name.trim() || `Member ${idx + 1}`;
      leftItems.push({ text: name, bold: true, size: stuPt });
      if (m.studentId.trim()) {
        leftItems.push({
          text: `ID: ${m.studentId.trim()}`,
          size: Math.max(stuPt - 1.2, 7.5),
          muted: true,
        });
      }
    });
  } else {
    if (data.studentName.trim()) {
      leftItems.push({
        text: data.studentName.trim(),
        bold: true,
        size: stuPt + 0.8,
      });
    }
    if (data.studentId.trim()) {
      leftItems.push({ text: `ID: ${data.studentId.trim()}`, size: stuPt });
    }
  }
  if (data.studentDept.trim()) {
    leftItems.push({
      text: `Department: ${data.studentDept.trim()}`,
      size: Math.max(stuPt - 0.8, 7.5),
    });
  }
  if (data.levelTerm.trim()) {
    leftItems.push({
      text: data.levelTerm.trim(),
      size: Math.max(stuPt - 0.8, 7.5),
    });
  }
  if (data.section.trim()) {
    leftItems.push({
      text: `Section: ${data.section.trim()}`,
      size: Math.max(stuPt - 0.8, 7.5),
    });
  }
  if (data.session.trim()) {
    leftItems.push({
      text: `Session: ${data.session.trim()}`,
      size: Math.max(stuPt - 0.8, 7.5),
    });
  }

  const rightItems: {
    text: string;
    bold?: boolean;
    size: number;
    muted?: boolean;
  }[] = [];
  if (data.instructorName.trim()) {
    rightItems.push({
      text: data.instructorName.trim(),
      bold: true,
      size: insPt + 0.8,
    });
  }
  if (data.instructorTitle.trim()) {
    rightItems.push({ text: data.instructorTitle.trim(), size: insPt });
  }
  if (data.instructorDept.trim()) {
    rightItems.push({
      text: data.instructorDept.trim(),
      size: Math.max(insPt - 0.8, 7.5),
      muted: true,
    });
  }
  if (
    data.docType === "Lab Report" &&
    data.hasSecondInstructor &&
    data.instructor2Name.trim()
  ) {
    rightItems.push({
      text: data.instructor2Name.trim(),
      bold: true,
      size: insPt + 0.8,
    });
    if (data.instructor2Title.trim()) {
      rightItems.push({ text: data.instructor2Title.trim(), size: insPt });
    }
    if (data.instructor2Dept.trim()) {
      rightItems.push({
        text: data.instructor2Dept.trim(),
        size: Math.max(insPt - 0.8, 7.5),
        muted: true,
      });
    }
  }

  const measureColumnHeight = (
    items: { text: string; bold?: boolean; size: number }[]
  ) => {
    let h = 30;
    for (const it of items) {
      const f = it.bold ? fontBold : fontRegular;
      const lns = wrapText(it.text, f, it.size, colW - 18);
      h += lns.length * (it.size * 1.38) + 2;
    }
    return Math.max(h + 14, 125);
  };

  const cardH = Math.max(
    measureColumnHeight(leftItems),
    measureColumnHeight(rightItems)
  );
  const cardBottom = Math.max(cardTop - cardH, 112);

  if (isBorderedCard) {
    page.drawRectangle({
      x: marginX,
      y: cardBottom,
      width: contentWidth,
      height: cardTop - cardBottom,
      borderColor: accent,
      borderWidth: 1.2,
    });
  } else {
    page.drawLine({
      start: { x: marginX, y: cardTop },
      end: { x: A4_WIDTH - marginX, y: cardTop },
      thickness: 1.2,
      color: accent,
    });
    page.drawLine({
      start: { x: marginX, y: cardBottom },
      end: { x: A4_WIDTH - marginX, y: cardBottom },
      thickness: 1.2,
      color: accent,
    });
  }

  page.drawLine({
    start: { x: marginX + contentWidth / 2, y: cardTop - 8 },
    end: { x: marginX + contentWidth / 2, y: cardBottom + 8 },
    thickness: 0.8,
    color: isBorderedCard ? accent : borderLight,
  });

  page.drawText("SUBMITTED BY", {
    x: leftX + 8,
    y: cardTop - 20,
    size: subHdrPt,
    font: fontBold,
    color: accent,
  });
  let ly = cardTop - 38;
  for (const item of leftItems) {
    if (ly < cardBottom + 10) break;
    const f = item.bold ? fontBold : fontRegular;
    const lns = wrapText(item.text, f, item.size, colW - 14);
    ly = drawAlignedLines(page, lns, {
      x: leftX + 8,
      y: ly,
      maxWidth: colW - 14,
      font: f,
      size: item.size,
      lineHeight: item.size * 1.38,
      color: item.muted ? mutedText : darkText,
      align: "left",
    });
    ly -= 2;
  }

  page.drawText("SUBMITTED TO", {
    x: rightX,
    y: cardTop - 20,
    size: subHdrPt,
    font: fontBold,
    color: accent,
  });
  let ry = cardTop - 38;
  for (const item of rightItems) {
    if (ry < cardBottom + 10) break;
    const f = item.bold ? fontBold : fontRegular;
    const lns = wrapText(item.text, f, item.size, colW - 14);
    ry = drawAlignedLines(page, lns, {
      x: rightX,
      y: ry,
      maxWidth: colW - 14,
      font: f,
      size: item.size,
      lineHeight: item.size * 1.38,
      color: item.muted ? mutedText : darkText,
      align: "left",
    });
    ry -= 2;
  }

  // Submission Date footer
  if (data.submissionDate.trim()) {
    const dateLabel = "DATE OF SUBMISSION";
    const dateLabelPt = Math.max(datePt - 2.5, 7);
    const dateVal = sanitizeWinAnsi(data.submissionDate.trim());
    const dateY = Math.max(cardBottom - 36, 58);
    if (align === "center") {
      const lw = fontBold.widthOfTextAtSize(dateLabel, dateLabelPt);
      const vw = fontBold.widthOfTextAtSize(dateVal, datePt);
      page.drawText(dateLabel, {
        x: (A4_WIDTH - lw) / 2,
        y: dateY + 14,
        size: dateLabelPt,
        font: fontBold,
        color: mutedText,
      });
      page.drawText(dateVal, {
        x: (A4_WIDTH - vw) / 2,
        y: dateY - 2,
        size: datePt,
        font: fontBold,
        color: darkText,
      });
    } else {
      page.drawText(dateLabel, {
        x: marginX,
        y: dateY + 14,
        size: dateLabelPt,
        font: fontBold,
        color: mutedText,
      });
      page.drawText(dateVal, {
        x: marginX,
        y: dateY - 2,
        size: datePt,
        font: fontBold,
        color: darkText,
      });
    }
  }
  }

  // Optional Page 2: Declaration
  if (data.includeDeclaration) {
    const declPt = pt(sizes.declarationText);
    const declPage = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
    if (activeBorder !== "none") {
      declPage.drawRectangle({
        x: 28,
        y: 28,
        width: A4_WIDTH - 56,
        height: A4_HEIGHT - 56,
        borderColor: accent,
        borderWidth: 1.5,
      });
    }
    const header = "DECLARATION";
    const hw = fontBold.widthOfTextAtSize(header, 16);
    declPage.drawText(header, {
      x: (A4_WIDTH - hw) / 2,
      y: A4_HEIGHT - 95,
      size: 16,
      font: fontBold,
      color: accent,
    });
    declPage.drawLine({
      start: { x: A4_WIDTH / 2 - 55, y: A4_HEIGHT - 105 },
      end: { x: A4_WIDTH / 2 + 55, y: A4_HEIGHT - 105 },
      thickness: 1.2,
      color: accent,
    });

    const declLines = wrapText(
      getDefaultDeclarationText(data),
      fontRegular,
      declPt,
      contentWidth - 20
    );
    drawAlignedLines(declPage, declLines, {
      x: marginX + 10,
      y: A4_HEIGHT - 150,
      maxWidth: contentWidth - 20,
      font: fontRegular,
      size: declPt,
      lineHeight: declPt * 1.65,
      color: darkText,
      align: "left",
    });

    const sigY = 210;
    declPage.drawLine({
      start: { x: marginX + 10, y: sigY },
      end: { x: marginX + 190, y: sigY },
      thickness: 0.9,
      color: darkText,
    });
    declPage.drawText("Student Signature & Date", {
      x: marginX + 10,
      y: sigY - 16,
      size: 10,
      font: fontBold,
      color: mutedText,
    });
    if (data.studentName.trim()) {
      declPage.drawText(sanitizeWinAnsi(data.studentName.trim()), {
        x: marginX + 10,
        y: sigY - 32,
        size: 10,
        font: fontRegular,
        color: darkText,
      });
    }
  }

  const bytes = await pdfDoc.save();
  return { bytes, mode: "vector" };
}

export async function mergeCoverWithPdf(
  coverBytes: Uint8Array,
  attachmentFile: File
): Promise<Uint8Array> {
  const merged = await PDFDocument.create();
  const coverDoc = await PDFDocument.load(coverBytes);
  const attachBuffer = await attachmentFile.arrayBuffer();
  const attachDoc = await PDFDocument.load(attachBuffer);

  const coverPages = await merged.copyPages(
    coverDoc,
    coverDoc.getPageIndices()
  );
  for (const p of coverPages) merged.addPage(p);

  const attachPages = await merged.copyPages(
    attachDoc,
    attachDoc.getPageIndices()
  );
  for (const p of attachPages) merged.addPage(p);

  return merged.save();
}

export function buildPdfFilename(data: CoverData): string {
  const parts = [
    data.courseCode.trim(),
    getDisplayDocType(data),
    data.studentId.trim() || data.studentName.trim(),
  ]
    .filter(Boolean)
    .join("-")
    .replace(/[/\\?%*:|"<>]/g, "-")
    .replace(/\s+/g, "-");
  return `${parts || "assignment-cover-page"}.pdf`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.style.display = "none";
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    if (document.body.contains(a)) document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 8000);
}

export async function exportCoverAsPng(
  containerId = "a4-export-source",
  filename = "cover-page.png"
): Promise<void> {
  const root = document.getElementById(containerId);
  if (!root) throw new Error("Preview element not found");
  const target = root.querySelector<HTMLElement>(".a4-page") ?? root;
  const dataUrl = await toPng(target, {
    width: 794,
    height: 1123,
    pixelRatio: 2.5,
    backgroundColor: "#ffffff",
    style: {
      transform: "none",
      transformOrigin: "top left",
    },
  });
  const blob = await fetch(dataUrl).then((r) => r.blob());
  downloadBlob(blob, filename);
}

function escapeHtml(str: string): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function exportCoverAsDoc(data: CoverData, filename: string): void {
  const docType = getDisplayDocType(data);
  const studentRows = data.isGroup
    ? data.groupMembers
        .map(
          (m, idx) =>
            `<p style="margin:0 0 4pt 0;"><b>${escapeHtml(m.name.trim() || `Member ${idx + 1}`)}</b>${m.studentId ? `<br/>ID: ${escapeHtml(m.studentId)}` : ""}</p>`
        )
        .join("")
    : `<p style="margin:0 0 4pt 0;font-size:12pt;"><b>${escapeHtml(data.studentName)}</b></p>
       ${data.studentId ? `<p style="margin:0 0 3pt 0;"><b>ID:</b> ${escapeHtml(data.studentId)}</p>` : ""}`;

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
<head><meta charset="utf-8"><title>${escapeHtml(data.reportTitle)}</title>
<style>
  @page { size: A4; margin: 18mm; }
  body { font-family: 'Times New Roman', serif; color: #111827; }
</style>
</head>
<body>
  <table width="100%" cellspacing="0" cellpadding="20" style="border: 3pt double ${escapeHtml(data.accentColor)}; width:100%; border-collapse:collapse;">
    <tr><td align="center">
      ${data.showUniversityName ? `<h2 style="margin:0;color:${escapeHtml(data.accentColor)};text-transform:uppercase;">${escapeHtml(data.universityName)}</h2>` : ""}
      ${data.universitySubtitle ? `<p style="margin:4pt 0;color:#4b5563;font-style:italic;">${escapeHtml(data.universitySubtitle)}</p>` : ""}
      ${data.departmentHeader ? `<p style="margin:8pt 0 0 0;font-weight:bold;text-transform:uppercase;">${escapeHtml(data.departmentHeader)}</p>` : ""}
      <hr style="margin:14pt 0;border:0;border-top:1pt solid #d1d5db;"/>
      <p style="margin:12pt 0 4pt 0;font-weight:bold;color:${escapeHtml(data.accentColor)};text-transform:uppercase;">${escapeHtml(docType)}</p>
      ${data.reportSubtitle ? `<p style="margin:0 0 6pt 0;color:#6b7280;font-weight:bold;">${escapeHtml(data.reportSubtitle)}</p>` : ""}
      <h1 style="margin:8pt 0 18pt 0;font-size:18pt;">${escapeHtml(data.reportTitle)}</h1>
      ${data.courseCode ? `<p style="margin:0 0 4pt 0;font-size:12pt;"><b>Course Code:</b> ${escapeHtml(data.courseCode)}</p>` : ""}
      ${data.courseTitle ? `<p style="margin:0 0 12pt 0;font-size:12pt;"><b>Course Title:</b> ${escapeHtml(data.courseTitle)}</p>` : ""}
      <table width="100%" cellspacing="0" cellpadding="12" style="margin-top:28pt;border-top:1pt solid ${escapeHtml(data.accentColor)};border-bottom:1pt solid ${escapeHtml(data.accentColor)};border-collapse:collapse;">
        <tr>
          <td width="50%" valign="top" style="border-right:1pt solid #d1d5db;">
            <p style="margin:0 0 6pt 0;font-weight:bold;color:${escapeHtml(data.accentColor)};">SUBMITTED BY</p>
            ${studentRows}
            ${data.studentDept ? `<p style="margin:2pt 0;">Dept: ${escapeHtml(data.studentDept)}</p>` : ""}
            ${data.levelTerm ? `<p style="margin:2pt 0;">${escapeHtml(data.levelTerm)}</p>` : ""}
            ${data.section ? `<p style="margin:2pt 0;">Section: ${escapeHtml(data.section)}</p>` : ""}
            ${data.session ? `<p style="margin:2pt 0;">Session: ${escapeHtml(data.session)}</p>` : ""}
          </td>
          <td width="50%" valign="top">
            <p style="margin:0 0 6pt 0;font-weight:bold;color:${escapeHtml(data.accentColor)};">SUBMITTED TO</p>
            <p style="margin:0 0 4pt 0;font-size:12pt;"><b>${escapeHtml(data.instructorName)}</b></p>
            ${data.instructorTitle ? `<p style="margin:0 0 3pt 0;">${escapeHtml(data.instructorTitle)}</p>` : ""}
            ${data.instructorDept ? `<p style="margin:0;color:#4b5563;">${escapeHtml(data.instructorDept)}</p>` : ""}
            ${
              data.docType === "Lab Report" &&
              data.hasSecondInstructor &&
              data.instructor2Name.trim()
                ? `<hr style="margin:8pt 0;border:0;border-top:1pt solid #e5e7eb;"/>
                   <p style="margin:0 0 4pt 0;font-size:12pt;"><b>${escapeHtml(data.instructor2Name)}</b></p>
                   ${data.instructor2Title ? `<p style="margin:0 0 3pt 0;">${escapeHtml(data.instructor2Title)}</p>` : ""}
                   ${data.instructor2Dept ? `<p style="margin:0;color:#4b5563;">${escapeHtml(data.instructor2Dept)}</p>` : ""}`
                : ""
            }
          </td>
        </tr>
      </table>
      ${data.submissionDate ? `<p style="margin:28pt 0 0 0;font-size:11pt;"><b>Date of Submission:</b> ${escapeHtml(data.submissionDate)}</p>` : ""}
    </td></tr>
  </table>
</body></html>`;

  const blob = new Blob(["\ufeff", html], { type: "application/msword" });
  downloadBlob(blob, filename.replace(/\.pdf$/i, ".doc"));
}
