"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  Layers,
  RotateCcw,
  Share2,
  Smartphone,
  WifiOff,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  DEFAULT_TEXT_SIZES,
  formatTodayDate,
  getDefaultCoverData,
  UNIVERSITIES,
} from "@/data/universities";
import {
  buildPdfFilename,
  downloadBlob,
  exportCoverAsDoc,
  exportCoverAsPng,
  generateCoverPdfBytes,
  mergeCoverWithPdf,
} from "@/lib/exporters";
import {
  decodeSharePayload,
  deleteHistoryItem,
  encodeSharePayload,
  exportWorkspaceBackup,
  extractProfileFromCover,
  importWorkspaceBackup,
  incrementLocalCoversCount,
  loadCourses,
  loadDraft,
  loadHistory,
  loadLocalCoversCount,
  loadProfile,
  pushHistory,
  saveCourses,
  saveDraft,
  saveProfile,
} from "@/lib/storage";
import type {
  CoursePreset,
  CoverData,
  HistoryItem,
  StudentProfile,
} from "@/types/cover";
import { CoverForm } from "@/components/CoverForm";
import { CoverPages } from "@/components/CoverPreview";
import { Footer } from "@/components/Footer";
import { SavedAndToolsPanel } from "@/components/SavedAndToolsPanel";

type MobileTab = "edit" | "preview" | "tools";

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOfflineSnapshot() {
  return !navigator.onLine;
}

function getOfflineServerSnapshot() {
  return false;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function CoverStudio() {
  const searchParams = useSearchParams();
  const [data, setData] = useState<CoverData>(() => getDefaultCoverData());
  const [hydrated, setHydrated] = useState(false);

  const [mobileTab, setMobileTab] = useState<MobileTab>("edit");
  const [desktopToolsOpen, setDesktopToolsOpen] = useState(false);

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [courses, setCourses] = useState<CoursePreset[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const [liveVisitors, setLiveVisitors] = useState(1);
  const [totalVisits, setTotalVisits] = useState(1);
  const [totalCovers, setTotalCovers] = useState(0);
  const [myCoversCount, setMyCoversCount] = useState(0);

  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const [exporting, setExporting] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const isOffline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOfflineSnapshot,
    getOfflineServerSnapshot
  );

  // Preview auto-fit scaling
  const previewWrapRef = useRef<HTMLDivElement>(null);
  const sessionIdRef = useRef<string>("");
  const [fitScale, setFitScale] = useState(0.45);
  const [zoomMultiplier, setZoomMultiplier] = useState(1);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Register offline Service Worker & capture PWA install prompt
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  // Track visits, live visitors heartbeat, and cover creation stats
  useEffect(() => {
    let sid = "";
    try {
      sid = window.sessionStorage.getItem("cc_sid") || "";
      if (!sid) {
        sid = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        window.sessionStorage.setItem("cc_sid", sid);
      }
    } catch {
      sid = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    }
    sessionIdRef.current = sid;

    const sendStat = async (action: "visit" | "heartbeat") => {
      if (!navigator.onLine) return;
      try {
        const res = await fetch("/api/stats", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, sid }),
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          liveVisitors?: number;
          totalVisits?: number;
          totalCovers?: number;
        };
        if (typeof json.liveVisitors === "number")
          setLiveVisitors(json.liveVisitors);
        if (typeof json.totalVisits === "number")
          setTotalVisits(json.totalVisits);
        if (typeof json.totalCovers === "number")
          setTotalCovers(json.totalCovers);
      } catch {
        // Offline or network unreachable — keep existing numbers silently
      }
    };

    const alreadyVisited = (() => {
      try {
        const flag = window.sessionStorage.getItem("cc_visited");
        if (!flag) {
          window.sessionStorage.setItem("cc_visited", "1");
          return false;
        }
        return true;
      } catch {
        return false;
      }
    })();

    void sendStat(alreadyVisited ? "heartbeat" : "visit");
    const timer = window.setInterval(() => {
      void sendStat("heartbeat");
    }, 30_000);

    return () => window.clearInterval(timer);
  }, []);

  // Hydrate draft, profile, courses, history, and URL parameters (?univ=..., ?data=...)
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const savedProfile = loadProfile();
      const savedCourses = loadCourses();
      const savedHistory = loadHistory();
      const savedDraft = loadDraft();

      setProfile(savedProfile);
      setCourses(savedCourses);
      setHistory(savedHistory);
      setMyCoversCount(loadLocalCoversCount());

      const univParam = searchParams.get("univ");
      const dataParam = searchParams.get("data");

      let initial = getDefaultCoverData(univParam ?? undefined, formatTodayDate());

      if (savedDraft) {
        initial = {
          ...initial,
          ...savedDraft,
          textSizes: {
            ...DEFAULT_TEXT_SIZES,
            ...(savedDraft.textSizes ?? {}),
          },
        };
      }

      if (univParam) {
        const matched = UNIVERSITIES.find((u) => u.slug === univParam);
        if (matched) {
          initial = {
            ...initial,
            universitySlug: matched.slug,
            universityName: matched.name,
            universitySubtitle: matched.subtitle,
            accentColor: matched.defaultColor,
          };
        }
      }

      if (dataParam) {
        const shared = decodeSharePayload(dataParam);
        if (shared) {
          initial = {
            ...initial,
            ...shared,
            textSizes: {
              ...DEFAULT_TEXT_SIZES,
              ...(initial.textSizes ?? {}),
              ...(shared.textSizes ?? {}),
            },
            // Keep user's own saved personal info if available!
            studentName: savedProfile?.studentName ?? initial.studentName,
            studentId: savedProfile?.studentId ?? initial.studentId,
            studentDept: savedProfile?.studentDept ?? initial.studentDept,
            levelTerm: savedProfile?.levelTerm ?? initial.levelTerm,
            section: savedProfile?.section ?? initial.section,
            session: savedProfile?.session ?? initial.session,
          };
        }
      }

      setData(initial);
      setHydrated(true);
    });

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  // Auto-save draft whenever data changes
  useEffect(() => {
    if (!hydrated) return;
    saveDraft(data);
  }, [data, hydrated]);

  // Auto-fit A4 preview scale to container width
  useEffect(() => {
    const el = previewWrapRef.current;
    if (!el) return;

    const updateScale = () => {
      const availableW = Math.max(el.clientWidth - 24, 240);
      const next = Math.min(availableW / 794, 0.85);
      setFitScale(next);
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [mobileTab, desktopToolsOpen]);

  const effectiveScale = Math.max(0.28, Math.min(fitScale * zoomMultiplier, 1.25));
  const pageCount = data.includeDeclaration ? 2 : 1;
  const scaledHeight = Math.round(
    (pageCount * 1123 + (pageCount > 1 ? 24 : 0)) * effectiveScale
  );

  // Actions
  const handleSaveProfile = () => {
    const p = extractProfileFromCover(data);
    saveProfile(p);
    setProfile(p);
    showToast("Student profile saved! Tap 'Fill My Profile' anytime.");
  };

  const handleLoadProfile = () => {
    if (!profile) return;
    setData((prev) => ({
      ...prev,
      universitySlug: profile.universitySlug,
      universityName: profile.universityName,
      universitySubtitle: profile.universitySubtitle,
      departmentHeader: profile.departmentHeader,
      studentName: profile.studentName,
      studentId: profile.studentId,
      studentDept: profile.studentDept,
      levelTerm: profile.levelTerm,
      section: profile.section,
      session: profile.session,
      customLogoDataUrl: profile.customLogoDataUrl ?? prev.customLogoDataUrl,
    }));
    showToast("Loaded your saved student profile.");
  };

  const handleSaveCourse = () => {
    if (!data.courseCode.trim() && !data.courseTitle.trim()) {
      showToast("Enter a Course Code or Course Title first.");
      return;
    }
    const preset: CoursePreset = {
      id: `c-${Date.now()}`,
      courseCode: data.courseCode.trim(),
      courseTitle: data.courseTitle.trim(),
      instructorName: data.instructorName.trim(),
      instructorTitle: data.instructorTitle.trim(),
      instructorDept: data.instructorDept.trim(),
      hasSecondInstructor: data.hasSecondInstructor,
      instructor2Name: data.instructor2Name.trim(),
      instructor2Title: data.instructor2Title.trim(),
      instructor2Dept: data.instructor2Dept.trim(),
      createdAt: Date.now(),
    };
    const next = [
      preset,
      ...courses.filter(
        (c) =>
          c.courseCode.toLowerCase() !== preset.courseCode.toLowerCase() ||
          c.courseTitle.toLowerCase() !== preset.courseTitle.toLowerCase()
      ),
    ];
    saveCourses(next);
    setCourses(next);
    showToast(`Saved ${preset.courseCode || "course"} for 1-tap fill!`);
  };

  const handleApplyCourse = (c: CoursePreset) => {
    setData((prev) => ({
      ...prev,
      courseCode: c.courseCode,
      courseTitle: c.courseTitle,
      instructorName: c.instructorName,
      instructorTitle: c.instructorTitle,
      instructorDept: c.instructorDept,
      hasSecondInstructor: c.hasSecondInstructor ?? prev.hasSecondInstructor,
      instructor2Name: c.instructor2Name ?? prev.instructor2Name,
      instructor2Title: c.instructor2Title ?? prev.instructor2Title,
      instructor2Dept: c.instructor2Dept ?? prev.instructor2Dept,
    }));
    showToast(`Filled ${c.courseCode || c.courseTitle}`);
  };

  const handleDeleteCourse = (id: string) => {
    const next = courses.filter((c) => c.id !== id);
    saveCourses(next);
    setCourses(next);
  };

  const recordCoverCreated = (cover: CoverData) => {
    setHistory(pushHistory(cover));
    const localCount = incrementLocalCoversCount();
    setMyCoversCount(localCount);

    if (typeof navigator !== "undefined" && navigator.onLine) {
      fetch("/api/stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "cover",
          sid: sessionIdRef.current || undefined,
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (
            json: {
              liveVisitors?: number;
              totalVisits?: number;
              totalCovers?: number;
            } | null
          ) => {
            if (!json) return;
            if (typeof json.liveVisitors === "number")
              setLiveVisitors(json.liveVisitors);
            if (typeof json.totalVisits === "number")
              setTotalVisits(json.totalVisits);
            if (typeof json.totalCovers === "number")
              setTotalCovers(json.totalCovers);
          }
        )
        .catch(() => {});
    }
  };

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstallPrompt(null);
      showToast("Creative Cover installed to your device!");
    }
  };

  const handleDownloadPdf = async () => {
    setExporting("pdf");
    try {
      const { bytes, mode } = await generateCoverPdfBytes(data);
      const copy = new Uint8Array(bytes);
      const blob = new Blob([copy], { type: "application/pdf" });
      downloadBlob(blob, buildPdfFilename(data));
      recordCoverCreated(data);
      showToast(
        mode === "vector"
          ? "Crisp Vector PDF downloaded!"
          : "High-DPI Unicode PDF downloaded!"
      );
    } catch (err) {
      console.error(err);
      showToast("Failed to generate PDF. Try Print A4 instead.");
    } finally {
      setExporting(null);
    }
  };

  const handleSharePdf = async () => {
    setExporting("share");
    try {
      const { bytes } = await generateCoverPdfBytes(data);
      const filename = buildPdfFilename(data);
      const copy = new Uint8Array(bytes);
      const file = new File([copy], filename, { type: "application/pdf" });

      if (
        typeof navigator !== "undefined" &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: data.reportTitle || "Assignment Cover Page",
          text: `${data.courseCode} ${data.reportSubtitle}`.trim(),
          files: [file],
        });
        recordCoverCreated(data);
        showToast("Shared cover page PDF!");
      } else {
        downloadBlob(file, filename);
        recordCoverCreated(data);
        showToast("Share sheet unavailable here — downloaded PDF instead.");
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        showToast("Could not open share sheet.");
      }
    } finally {
      setExporting(null);
    }
  };

  const handleMergePdf = async (attachmentFile: File) => {
    setExporting("merge");
    try {
      const { bytes } = await generateCoverPdfBytes(data);
      const mergedBytes = await mergeCoverWithPdf(bytes, attachmentFile);
      const copy = new Uint8Array(mergedBytes);
      const blob = new Blob([copy], { type: "application/pdf" });
      const filename = `merged-${buildPdfFilename(data)}`;
      downloadBlob(blob, filename);
      recordCoverCreated(data);
      showToast("Merged cover page + assignment PDF downloaded!");
    } catch (err) {
      console.error(err);
      showToast(
        "Merge failed (the uploaded PDF may be encrypted/password-protected)."
      );
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPng = async () => {
    setExporting("png");
    try {
      await exportCoverAsPng(
        "a4-export-source",
        buildPdfFilename(data).replace(/\.pdf$/i, ".png")
      );
      recordCoverCreated(data);
      showToast("High-DPI PNG downloaded!");
    } catch {
      showToast("PNG export failed.");
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadDoc = () => {
    exportCoverAsDoc(data, buildPdfFilename(data));
    recordCoverCreated(data);
    showToast("Editable Word (.doc) downloaded!");
  };

  const handlePrintPdf = () => {
    recordCoverCreated(data);
    window.print();
  };

  const handleCopyShareLink = async () => {
    const encoded = encodeSharePayload(data);
    const url = `${window.location.origin}/?univ=${encodeURIComponent(
      data.universitySlug
    )}&data=${encoded}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast("Classmate template link copied! (Excludes your Name/ID)");
    } catch {
      showToast("Could not copy link automatically.");
    }
  };

  const handleReset = () => {
    const fresh = getDefaultCoverData(data.universitySlug, formatTodayDate());
    if (profile) {
      fresh.studentName = profile.studentName;
      fresh.studentId = profile.studentId;
      fresh.studentDept = profile.studentDept;
      fresh.levelTerm = profile.levelTerm;
      fresh.section = profile.section;
      fresh.session = profile.session;
    }
    setData(fresh);
    showToast("Reset fields for a new assignment.");
  };

  const handleExportBackup = () => {
    const json = exportWorkspaceBackup();
    const blob = new Blob([json], { type: "application/json" });
    downloadBlob(blob, "baust-coverpage-backup.json");
    showToast("Backup JSON exported.");
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const restored = importWorkspaceBackup(text);
      setProfile(restored.profile);
      setCourses(restored.courses);
      setHistory(restored.history);
      showToast("Restored profile, courses & history!");
    } catch {
      showToast("Invalid backup JSON file.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-neutral-100 text-neutral-900">
      {/* TOP BAR */}
      <header className="no-print sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-[1440px] px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand-logo.jpg"
              alt="Creative Cover"
              className="h-9 w-9 rounded-xl border border-neutral-200 object-cover shrink-0 shadow-xs"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm sm:text-base font-bold tracking-tight text-neutral-900 truncate">
                  Creative Cover
                </h1>
                <span className="hidden sm:inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                  by Memes Dept. of BAUST
                </span>
                {isOffline && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    <WifiOff className="h-2.5 w-2.5" /> Offline
                  </span>
                )}
              </div>
              <p className="text-[11px] text-neutral-500 truncate">
                by Memes Dept. of BAUST • Vector A4 PDF &amp; Offline Ready
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallApp}
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-700/30 bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                title="Install Creative Cover App"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Install</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-xl border border-neutral-200 bg-white px-2.5 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
              title="New assignment (keeps your profile)"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New</span>
            </button>

            <button
              type="button"
              onClick={() => setDesktopToolsOpen((v) => !v)}
              className={`hidden lg:inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                desktopToolsOpen
                  ? "border-emerald-800 bg-emerald-50 text-emerald-900"
                  : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Merge &amp; Saved ({history.length})
            </button>

            <button
              type="button"
              onClick={handleSharePdf}
              disabled={!!exporting}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-2.5 sm:px-3 py-2 text-xs font-semibold text-neutral-800 hover:bg-neutral-50 disabled:opacity-60"
              title="Share PDF via WhatsApp / Drive"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Share</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={!!exporting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3 sm:px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-900 disabled:opacity-60 transition"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting === "pdf" ? "Saving..." : "PDF"}
            </button>
          </div>
        </div>
      </header>

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div className="no-print fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-neutral-900 px-4 py-2 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* MAIN WORKSPACE */}
      <main className="no-print flex-1 mx-auto w-full max-w-[1440px] px-3 sm:px-6 py-4 lg:py-6">
        {!data.isGroup &&
          (!data.studentName.trim() || !data.studentId.trim()) && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2 text-xs text-amber-950">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
              <span>
                Tip: Add your <strong>Student Name</strong> &amp;{" "}
                <strong>ID</strong> once and tap <strong>Save My Info</strong>{" "}
                so you never have to retype them at the print shop.
              </span>
            </div>
          )}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT PANE: FORM OR SAVED/TOOLS */}
          <div
            className={`lg:col-span-6 xl:col-span-5 ${
              mobileTab === "preview" ? "hidden lg:block" : "block"
            }`}
          >
            {mobileTab === "tools" || desktopToolsOpen ? (
              <div className="space-y-3">
                {desktopToolsOpen && (
                  <div className="hidden lg:flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2">
                    <span className="text-xs font-bold text-emerald-900">
                      Export, PDF Merger &amp; Saved Library
                    </span>
                    <button
                      type="button"
                      onClick={() => setDesktopToolsOpen(false)}
                      className="text-xs font-semibold text-emerald-800 hover:underline"
                    >
                      Back to Editor
                    </button>
                  </div>
                )}
                <SavedAndToolsPanel
                  onDownloadPdf={handleDownloadPdf}
                  onSharePdf={handleSharePdf}
                  onDownloadPng={handleDownloadPng}
                  onDownloadDoc={handleDownloadDoc}
                  onPrintPdf={handlePrintPdf}
                  onMergePdf={handleMergePdf}
                  onCopyShareLink={handleCopyShareLink}
                  exporting={exporting}
                  courses={courses}
                  onApplyCourse={(c) => {
                    handleApplyCourse(c);
                    setDesktopToolsOpen(false);
                    setMobileTab("edit");
                  }}
                  onDeleteCourse={handleDeleteCourse}
                  history={history}
                  onLoadHistory={(item) => {
                    setData(item.data);
                    setDesktopToolsOpen(false);
                    setMobileTab("preview");
                    showToast("Loaded cover page from history!");
                  }}
                  onDeleteHistory={(id) => setHistory(deleteHistoryItem(id))}
                  onExportBackup={handleExportBackup}
                  onImportBackup={handleImportBackup}
                />
              </div>
            ) : (
              <CoverForm
                data={data}
                onChange={setData}
                courses={courses}
                onSaveCourse={handleSaveCourse}
                onApplyCourse={handleApplyCourse}
                profile={profile}
                onSaveProfile={handleSaveProfile}
                onLoadProfile={handleLoadProfile}
              />
            )}
          </div>

          {/* RIGHT PANE: LIVE A4 PREVIEW */}
          <div
            className={`lg:col-span-6 xl:col-span-7 lg:sticky lg:top-20 ${
              mobileTab === "preview" ? "block" : "hidden lg:block"
            }`}
          >
            <div className="rounded-2xl border border-neutral-200 bg-neutral-200/70 p-3 sm:p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="text-xs font-semibold text-neutral-700">
                  Live A4 Preview ({pageCount} {pageCount === 1 ? "page" : "pages"})
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setZoomMultiplier((z) => Math.max(0.7, +(z - 0.15).toFixed(2)))
                    }
                    className="rounded-lg bg-white p-1.5 text-neutral-700 border border-neutral-200 hover:bg-neutral-50"
                    title="Zoom Out"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomMultiplier(1)}
                    className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-700 border border-neutral-200 hover:bg-neutral-50"
                  >
                    Fit ({Math.round(effectiveScale * 100)}%)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setZoomMultiplier((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))
                    }
                    className="rounded-lg bg-white p-1.5 text-neutral-700 border border-neutral-200 hover:bg-neutral-50"
                    title="Zoom In"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div
                ref={previewWrapRef}
                className="w-full overflow-x-auto flex justify-center pb-2"
              >
                <div
                  style={{
                    width: `${Math.round(794 * effectiveScale)}px`,
                    height: `${scaledHeight}px`,
                    position: "relative",
                  }}
                >
                  <div
                    className="shadow-xl"
                    style={{
                      transform: `scale(${effectiveScale})`,
                      transformOrigin: "top left",
                      width: "794px",
                    }}
                  >
                    <CoverPages data={data} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer
        liveVisitors={liveVisitors}
        totalVisits={totalVisits}
        totalCovers={totalCovers}
        myCoversCount={myCoversCount}
      />

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-neutral-200 bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-3 h-14">
          <button
            type="button"
            onClick={() => setMobileTab("edit")}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              mobileTab === "edit" ? "text-emerald-800" : "text-neutral-500"
            }`}
          >
            <Edit3 className="h-4 w-4" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("preview")}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              mobileTab === "preview" ? "text-emerald-800" : "text-neutral-500"
            }`}
          >
            <Eye className="h-4 w-4" />
            Preview A4
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("tools")}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              mobileTab === "tools" ? "text-emerald-800" : "text-neutral-500"
            }`}
          >
            <Layers className="h-4 w-4" />
            Export &amp; Saved
          </button>
        </div>
      </nav>

      {/* UN-SCALED HIDDEN EXPORT & NATIVE PRINT SOURCE */}
      <div
        id="a4-export-source"
        className="print-only fixed -left-[9999px] top-0 pointer-events-none"
        aria-hidden="true"
      >
        <CoverPages data={data} />
      </div>
    </div>
  );
}
