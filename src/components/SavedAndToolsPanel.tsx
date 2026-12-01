"use client";

import React, { useRef, useState } from "react";
import {
  BookOpen,
  Clock,
  Copy,
  Download,
  FileDown,
  FilePlus2,
  FileText,
  Image as ImageIcon,
  Layers,
  Printer,
  Share2,
  Trash2,
  Upload,
} from "lucide-react";
import type { CoursePreset, HistoryItem } from "@/types/cover";

interface SavedAndToolsPanelProps {
  onDownloadPdf: () => Promise<void>;
  onSharePdf: () => Promise<void>;
  onDownloadPng: () => Promise<void>;
  onDownloadDoc: () => void;
  onPrintPdf: () => void;
  onMergePdf: (file: File) => Promise<void>;
  onCopyShareLink: () => Promise<void>;
  exporting: string | null;
  courses: CoursePreset[];
  onApplyCourse: (course: CoursePreset) => void;
  onDeleteCourse: (id: string) => void;
  history: HistoryItem[];
  onLoadHistory: (item: HistoryItem) => void;
  onDeleteHistory: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

export function SavedAndToolsPanel({
  onDownloadPdf,
  onSharePdf,
  onDownloadPng,
  onDownloadDoc,
  onPrintPdf,
  onMergePdf,
  onCopyShareLink,
  exporting,
  courses,
  onApplyCourse,
  onDeleteCourse,
  history,
  onLoadHistory,
  onDeleteHistory,
  onExportBackup,
  onImportBackup,
}: SavedAndToolsPanelProps) {
  const mergeInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const [selectedPdfName, setSelectedPdfName] = useState<string>("");

  const handleMergeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedPdfName(file.name);
    await onMergePdf(file);
    e.target.value = "";
  };

  const handleBackupChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onImportBackup(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-4 pb-24 lg:pb-8">
      {/* EXPORT & SHARE ACTIONS */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-neutral-900">
          <FileDown className="h-4 w-4 text-emerald-800" />
          Export & Share Cover Page
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!!exporting}
            onClick={onDownloadPdf}
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white shadow-xs hover:bg-emerald-900 disabled:opacity-60 transition"
          >
            <Download className="h-4 w-4" />
            {exporting === "pdf" ? "Generating PDF..." : "Download Vector PDF"}
          </button>

          <button
            type="button"
            disabled={!!exporting}
            onClick={onSharePdf}
            className="flex items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 py-3 text-sm font-bold text-white shadow-xs hover:bg-neutral-800 disabled:opacity-60 transition"
          >
            <Share2 className="h-4 w-4" />
            {exporting === "share" ? "Preparing..." : "Send / Share PDF"}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={onPrintPdf}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
          >
            <Printer className="h-3.5 w-3.5" />
            Print A4
          </button>
          <button
            type="button"
            disabled={!!exporting}
            onClick={onDownloadPng}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            PNG Image
          </button>
          <button
            type="button"
            onClick={onDownloadDoc}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
          >
            <FileText className="h-3.5 w-3.5" />
            Word (.doc)
          </button>
          <button
            type="button"
            onClick={onCopyShareLink}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
          >
            <Copy className="h-3.5 w-3.5" />
            Course Link
          </button>
        </div>
      </section>

      {/* PDF MERGER: PREPEND COVER TO ASSIGNMENT PDF */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-neutral-900">
          <Layers className="h-4 w-4 text-emerald-800" />
          Attach Cover to Assignment PDF
        </div>
        <p className="text-xs text-neutral-600 leading-relaxed">
          Already exported your report from Google Docs or Word on your phone? Pick that PDF here to merge your cover page onto Page 1 automatically — zero laptop needed.
        </p>

        <input
          ref={mergeInputRef}
          type="file"
          accept="application/pdf"
          onChange={handleMergeChange}
          className="hidden"
        />

        <button
          type="button"
          disabled={!!exporting}
          onClick={() => mergeInputRef.current?.click()}
          className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-emerald-700/40 bg-emerald-50/50 px-4 py-3 text-xs font-bold text-emerald-900 hover:bg-emerald-50 transition"
        >
          <FilePlus2 className="h-4 w-4" />
          {exporting === "merge"
            ? "Merging PDFs..."
            : selectedPdfName
              ? `Last merged: ${selectedPdfName} (Tap to pick another)`
              : "Pick Assignment PDF & Download Combined PDF"}
        </button>
      </section>

      {/* SAVED COURSES */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-neutral-900">
          <BookOpen className="h-4 w-4 text-emerald-800" />
          Saved Courses ({courses.length})
        </div>
        {courses.length === 0 ? (
          <p className="text-xs text-neutral-500">
            No saved courses yet. Fill your course code & teacher in the Edit tab and tap &ldquo;Save Course&rdquo;.
          </p>
        ) : (
          <div className="space-y-2">
            {courses.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3"
              >
                <button
                  type="button"
                  onClick={() => onApplyCourse(c)}
                  className="text-left flex-1 min-w-0"
                >
                  <p className="text-xs font-bold text-neutral-900 truncate">
                    {c.courseCode} — {c.courseTitle}
                  </p>
                  <p className="text-[11px] text-neutral-500 truncate">
                    {c.instructorName}
                    {c.instructorTitle ? ` (${c.instructorTitle})` : ""}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCourse(c.id)}
                  className="p-1.5 text-neutral-400 hover:text-red-600"
                  title="Delete course"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* RECENT COVER HISTORY */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-neutral-900">
          <Clock className="h-4 w-4 text-emerald-800" />
          Recent Cover Pages ({history.length})
        </div>
        {history.length === 0 ? (
          <p className="text-xs text-neutral-500">
            Generated cover pages appear here automatically so you can duplicate &amp; edit next week&apos;s submission in seconds.
          </p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3"
              >
                <button
                  type="button"
                  onClick={() => onLoadHistory(item)}
                  className="text-left flex-1 min-w-0"
                >
                  <p className="text-xs font-bold text-neutral-900 truncate">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    {new Date(item.savedAt).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteHistory(item.id)}
                  className="p-1.5 text-neutral-400 hover:text-red-600"
                  title="Remove from history"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* DEVICE PORTABILITY (BACKUP / RESTORE) */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs space-y-2.5">
        <p className="text-xs font-bold uppercase tracking-wider text-neutral-600">
          Sync Across Devices (JSON Backup)
        </p>
        <p className="text-xs text-neutral-500">
          Using a campus computer or another phone? Export your saved profile &amp; courses and load them anywhere.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
          >
            <Download className="h-3.5 w-3.5" />
            Export Backup
          </button>
          <input
            ref={backupInputRef}
            type="file"
            accept="application/json"
            onChange={handleBackupChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
          >
            <Upload className="h-3.5 w-3.5" />
            Import Backup
          </button>
        </div>
      </section>
    </div>
  );
}
