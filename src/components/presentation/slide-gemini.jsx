import React from "react";
import SlideShell from "./SlideShell";

const TOOLS = ["lookup_shipment", "lookup_driver", "lookup_vehicle", "create_expense", "create_delivery", "create_vehicle_issue"];

export default function SlideGemini({ index, total }) {
  return (
    <SlideShell index={index} total={total} eyebrow="Gemini Enterprise" title="The Intelligence Behind LoadSaathi AI">
      <div className="grid gap-4 sm:grid-cols-2">
        <Section n="1" title="Understanding Natural Language">
          <p>Gemini understands English, Hindi and Kannada, including code-switching.</p>
          <p className="mt-2 rounded-lg border border-white/10 bg-navy-950/40 px-3 py-2 font-mono text-[13px] text-electric-400">
            “मेरे आज के assigned shipments बताओ।”
          </p>
        </Section>
        <Section n="2" title="Understanding User Intent">
          <p>The AI identifies the goal: check status, find deliveries, record an expense, report an issue, create a delivery update.</p>
        </Section>
        <Section n="3" title="Function Calling">
          <p>Instead of generic answers, the AI calls structured logistics tools:</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {TOOLS.map((t) => (
              <span key={t} className="rounded-md bg-electric/15 px-2 py-1 font-mono text-[11px] text-electric-400">
                {t}
              </span>
            ))}
          </div>
        </Section>
        <Section n="4" title="Secure Agent Workflow">
          <p className="font-mono text-[13px] text-white/85">
            Understand → Validate → Authorize → Prepare → Confirm → Execute → Audit
          </p>
        </Section>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-electric/30 bg-electric/10 p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-electric">5 · Human-in-the-Loop Safety</p>
          <p className="mt-2 text-sm text-white/85">
            The AI does not independently complete sensitive operations. Users explicitly confirm before
            execution.
          </p>
          <p className="mt-3 text-sm font-semibold">“AI that helps complete real work, with humans in control.”</p>
        </div>
        <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300">Implementation transparency</p>
          <p className="mt-2 text-[13px] leading-relaxed text-white/80">
            Gemini Live is an intended production integration. The verified implementation covers the
            tool architecture and confirmation workflow; genuine Gemini Live connectivity and native
            audio remain blocked pending GCP configuration. Simulated TEST_MODE is not a live connection.
          </p>
        </div>
      </div>
    </SlideShell>
  );
}

function Section({ n, title, children }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-electric">Step {n}</p>
      <h3 className="mt-1 font-display text-base font-semibold text-white">{title}</h3>
      <div className="mt-2 text-sm leading-relaxed text-white/80">{children}</div>
    </div>
  );
}