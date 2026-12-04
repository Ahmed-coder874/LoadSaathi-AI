import React from "react";
import SlideShell from "./SlideShell";

const ROWS = [
  ["Frontend", "React 18, JavaScript, Vite"],
  ["UI Design", "Tailwind CSS, shadcn/ui"],
  ["Charts", "Recharts"],
  ["Backend", "Python 3.11+, FastAPI"],
  ["Database", "Google Cloud Firestore"],
  ["Authentication", "Firebase Authentication"],
  ["AI", "Google Gemini Live API"],
  ["AI Integration", "Function Calling, google-genai SDK"],
  ["Communication", "REST APIs, WebSockets"],
  ["Cloud Deployment", "Google Cloud Run"],
  ["Hosting", "Firebase Hosting"],
  ["Security", "RBAC, org isolation, audit logging"],
];

export default function SlideTechnologies({ index, total }) {
  return (
    <SlideShell index={index} total={total} eyebrow="Technology Stack" title="Technologies Used">
      <div className="grid gap-6 sm:grid-cols-5">
        <div className="overflow-hidden rounded-2xl border border-white/10 sm:col-span-3">
          {ROWS.map(([k, v], i) => (
            <div
              key={k}
              className={`flex items-center gap-4 px-5 py-2.5 text-sm ${
                i % 2 ? "bg-white/[0.04]" : "bg-white/[0.02]"
              }`}
            >
              <span className="w-36 shrink-0 font-medium text-white/55">{k}</span>
              <span className="text-white/90">{v}</span>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5 sm:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-electric">Why this stack?</p>
          <p className="mt-3 text-sm leading-relaxed text-white/80">
            We selected technologies that allow us to build a scalable, responsive and secure application
            while supporting AI-powered interactions and real-time communication.
          </p>
        </div>
      </div>
    </SlideShell>
  );
}