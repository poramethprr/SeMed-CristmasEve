"use client";

import { useEffect, useState } from "react";

/** Title card shown when the site opens: fades in, holds, then dissolves into the scene. Once per session. */
export function IntroSplash() {
  const [phase, setPhase] = useState<"in" | "out" | "gone">(() =>
    sessionStorage.getItem("xmas.intro") ? "gone" : "in",
  );

  useEffect(() => {
    if (phase === "in") {
      sessionStorage.setItem("xmas.intro", "1");
      const t = setTimeout(() => setPhase("out"), 3600);
      return () => clearTimeout(t);
    }
    if (phase === "out") {
      const t = setTimeout(() => setPhase("gone"), 1400);
      return () => clearTimeout(t);
    }
  }, [phase]);

  if (phase === "gone") return null;
  return (
    <div
      onClick={() => phase === "in" && setPhase("out")}
      className={`intro fixed inset-0 z-[80] grid cursor-pointer place-items-center ${phase === "out" ? "intro-out" : ""}`}
      aria-label="SEMed Christmas Eve"
    >
      <div className="intro-stars" />
      <div className="relative flex flex-col items-center px-6 text-center">
        <div className="intro-orb">🎄</div>
        <div className="intro-eyebrow">SEMed presents</div>
        <h1 className="intro-title">
          <span className="intro-sem">SEMed</span>
          <span className="intro-eve">Christmas Eve</span>
        </h1>
        <div className="intro-line" />
        <p className="intro-sub">ต้นคริสต์มาสออนไลน์ขององค์กร · ร่วมแต่ง ร่วมดูแล ร่วมอธิษฐาน</p>
        <p className="intro-tap">แตะเพื่อข้าม</p>
      </div>
    </div>
  );
}
