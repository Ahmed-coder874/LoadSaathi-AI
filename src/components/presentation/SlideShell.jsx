import React from "react";
import { cn } from "@/lib/utils";

export default function SlideShell({ index, total, eyebrow, title, children, className }) {
  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-navy-950 via-navy-800 to-navy-700 text-white shadow-[0_24px_64px_-24px_rgba(5,15,31,0.8)]",
        className
      )}
    >
      <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-electric/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-electric/10 blur-3xl" />
      <header className="relative flex items-center justify-between px-6 pt-6 sm:px-12 sm:pt-9">
        <div className="flex items-center gap-3">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-electric text-sm font-bold text-white">
            {String(index).padStart(2, "0")}
          </span>
          {eyebrow && (
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/55">
              {eyebrow}
            </span>
          )}
        </div>
        <span className="text-xs font-medium text-white/40">
          {index} / {total}
        </span>
      </header>
      <div className="relative px-6 pb-9 pt-4 sm:px-12 sm:pb-12 sm:pt-6">
        {title && (
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-4xl">{title}</h2>
        )}
        <div className={cn(title && "mt-5 sm:mt-7")}>{children}</div>
      </div>
    </div>
  );
}