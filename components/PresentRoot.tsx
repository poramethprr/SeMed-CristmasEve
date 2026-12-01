"use client";

import dynamic from "next/dynamic";

const PresentApp = dynamic(() => import("./PresentApp"), {
  ssr: false,
  loading: () => (
    <div className="grid h-dvh place-items-center bg-slate-900 text-white">
      <div className="text-center">
        <div className="animate-bounce text-5xl">🎄</div>
        <p className="mt-2 text-sm text-white/70">กำลังเตรียมหน้านำเสนอ...</p>
      </div>
    </div>
  ),
});

export default function PresentRoot() {
  return <PresentApp />;
}
