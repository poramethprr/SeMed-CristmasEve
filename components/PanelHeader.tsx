"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";

/** Festive header used by every window (sits under the candy-cane ribbon). */
export function PanelHeader({
  icon,
  title,
  subtitle,
  onClose,
  children,
}: {
  icon: string;
  title: string;
  subtitle?: string;
  onClose?: () => void;
  children?: ReactNode;
}) {
  return (
    <header className="relative z-[1] flex items-center gap-3 px-4 pb-3 pt-8">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-rose-500 to-amber-400 text-2xl shadow-lg shadow-rose-950/50">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="title-gradient truncate text-lg font-extrabold">{title}</h3>
        {subtitle && <p className="truncate text-xs text-white/65">{subtitle}</p>}
      </div>
      {children}
      {onClose && (
        <button
          onClick={onClose}
          aria-label="ปิด"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 transition hover:rotate-90 hover:bg-white/25"
        >
          <X size={18} />
        </button>
      )}
    </header>
  );
}

