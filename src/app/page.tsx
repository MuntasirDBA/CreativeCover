import { Suspense } from "react";
import { CoverStudio } from "@/components/CoverStudio";

function StudioFallback() {
  return (
    <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-6">
      <div className="rounded-2xl border border-neutral-200 bg-white px-6 py-4 text-sm font-semibold text-neutral-600 shadow-xs">
        Loading Creative Cover...
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<StudioFallback />}>
      <CoverStudio />
    </Suspense>
  );
}
