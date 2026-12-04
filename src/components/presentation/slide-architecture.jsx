import React from "react";
import { ChevronDown, ShieldCheck } from "lucide-react";
import SlideShell from "./SlideShell";

const LAYERS = [
  { name: "User Interface", items: ["React 18", "Vite", "Tailwind CSS", "shadcn/ui", "Recharts"] },
  { name: "Authentication", items: ["Firebase Authentication", "Role-based access control", "Organization-level authorization"] },
  { name: "Backend Services", items: ["Python", "FastAPI", "REST APIs", "WebSocket voice endpoint", "Domain + audit + idempotency"] },
  { name: "AI Intelligence", items: ["Google Gemini Live API", "Natural-language understanding", "Function calling", "Logistics tool registry", "Confirmation gate"] },
  { name: "Database & Cloud", items: ["Google Cloud Firestore", "Firebase Admin SDK", "Google Cloud Run", "Secret Manager"] },
];

export default function SlideArchitecture({ index, total }) {
  return (
    <SlideShell index={index} total={total} eyebrow="Architecture" title="How the Platform is Built">
      <div className="space-y-2">
        {LAYERS.map((layer, i) => (
          <div key={layer.name}>
            <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-3 sm:flex-row sm:items-center">
              <div className="sm:w-48 sm:shrink-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-electric">
                  Layer {i + 1}
                </p>
                <p className="font-display text-sm font-semibold text-white">{layer.name}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {layer.items.map((it) => (
                  <span key={it} className="rounded-full border border-white/10 bg-navy-950/40 px-3 py-1 text-xs text-white/80">
                    {it}
                  </span>
                ))}
              </div>
            </div>
            {i < LAYERS.length - 1 && (
              <div className="flex justify-center py-0.5 text-electric/60">
                <ChevronDown className="h-4 w-4" />
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-electric/30 bg-electric/10 px-5 py-4">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-electric-400" />
        <p className="text-[13px] text-white/85">
          Every request passes through authentication, organization isolation, role authorization and
          business validation before execution. <span className="font-semibold text-white">The AI never writes directly to the database.</span>
        </p>
      </div>
    </SlideShell>
  );
}