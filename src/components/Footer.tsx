"use client";

import React from "react";
import { Eye, FileCheck2, Heart, Users } from "lucide-react";

interface FooterProps {
  liveVisitors: number;
  totalVisits: number;
  totalCovers: number;
  myCoversCount: number;
}

export function Footer({
  liveVisitors,
  totalVisits,
  totalCovers,
  myCoversCount,
}: FooterProps) {
  return (
    <footer className="no-print mt-auto border-t border-neutral-200 bg-white pb-20 lg:pb-6">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* BRAND & FACEBOOK CREDIT */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand-logo.jpg"
              alt="Memes Dept. of BAUST"
              className="h-9 w-9 rounded-lg border border-neutral-200 object-cover shrink-0"
            />
            <div>
              <p className="text-xs font-bold text-neutral-900 flex items-center gap-1 flex-wrap">
                Made with{" "}
                <Heart className="h-3.5 w-3.5 text-red-500 fill-red-500 inline" />{" "}
                by{" "}
                <span className="text-emerald-900">Memes Dept. of BAUST</span>
              </p>
              <p className="text-[11px] text-neutral-500">
                Creative Cover • Built for BAUST &amp; BD students on the go
              </p>
            </div>
          </div>

          <a
            href="https://www.facebook.com/MDofBAUST"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl bg-[#1877F2] px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#166fe5] transition"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5 fill-current"
              aria-hidden="true"
            >
              <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
            </svg>
            Facebook: MDofBAUST
          </a>
        </div>

        {/* LIVE STATS & COUNTERS */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-950">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
            </span>
            <Users className="h-3.5 w-3.5 text-emerald-800" />
            <span>{liveVisitors}</span>
            <span className="text-emerald-800/80 font-medium">Live</span>
          </div>

          <div
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-semibold text-neutral-800"
            title={`Total covers created globally: ${totalCovers} (You: ${myCoversCount})`}
          >
            <FileCheck2 className="h-3.5 w-3.5 text-emerald-800" />
            <span>{Math.max(totalCovers, myCoversCount)}</span>
            <span className="text-neutral-500 font-medium">Covers Created</span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-semibold text-neutral-800">
            <Eye className="h-3.5 w-3.5 text-neutral-600" />
            <span>{Math.max(totalVisits, 1)}</span>
            <span className="text-neutral-500 font-medium">Visits</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
