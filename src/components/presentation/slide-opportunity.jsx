import React from "react";
import SlideShell from "./SlideShell";

function Card({ step, title, children }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-electric">{step}</p>
      <h3 className="mt-1 font-display text-lg font-semibold text-white">{title}</h3>
      <div className="mt-2 text-sm leading-relaxed text-white/80">{children}</div>
    </div>
  );
}

export default function SlideOpportunity({ index, total }) {
  return (
    <SlideShell index={index} total={total} eyebrow="Opportunity" title="Why is LoadSaathi AI Different?">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card step="01" title="What makes us different">
          <p>Most platforms focus on dashboards and manual entry. We make operations conversational.</p>
          <ul className="mt-3 space-y-1.5">
            {[
              "Voice-first interaction",
              "Multilingual for India's workforce",
              "AI-assisted workflows, not just displays",
              "Confirmation-based control",
              "Unified logistics, fleet and finance",
            ].map((i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-electric" />
                <span>{i}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card step="02" title="How it solves the problem">
          <p>A driver completing a delivery can simply say:</p>
          <p className="mt-3 rounded-xl border border-white/10 bg-navy-950/40 px-3 py-2 font-mono text-[13px] text-electric-400">
            “I have delivered shipment LS1045.”
          </p>
          <p className="mt-3">
            LoadSaathi AI interprets, validates the shipment and driver, prepares an update and asks for
            confirmation before saving.
          </p>
        </Card>
        <Card step="03" title="Our USP">
          <p className="text-lg font-semibold text-white">“From conversation to confirmed action.”</p>
          <p className="mt-3">
            Multilingual voice, logistics-specific AI workflows, role-based access and auditable
            updates in one platform.
          </p>
        </Card>
      </div>
    </SlideShell>
  );
}