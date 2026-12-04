import React from "react";
import { ChevronDown } from "lucide-react";
import SlideShell from "./SlideShell";

const STEPS = [
  { title: "User Interaction", body: "A driver or manager speaks or types a request in their preferred language." },
  { title: "AI Understanding", body: "The AI interprets the instruction and identifies the requested logistics operation." },
  { title: "Validation & Authorization", body: "The system checks identity, role, organization and business rules." },
  { title: "Action Preparation", body: "The system prepares the operation and displays exactly what will change." },
  { title: "User Confirmation", body: "The user reviews and explicitly confirms the proposed action." },
  { title: "Secure Execution", body: "The backend executes the approved operation and stores the updated information." },
  { title: "Dashboard & Audit", body: "Managers see updated information; an audit record maintains accountability." },
];

export default function SlideProcess({ index, total }) {
  return (
    <SlideShell index={index} total={total} eyebrow="Process Flow" title="How LoadSaathi AI Works">
      <div className="grid gap-6 lg:grid-cols-2">
        <ol className="space-y-2">
          {STEPS.map((step, i) => (
            <li key={step.title}>
              <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-electric text-xs font-bold">
                  {i + 1}
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{step.title}</p>
                  <p className="text-[13px] text-white/70">{step.body}</p>
                </div>
              </div>
              {i < STEPS.length - 1 && (
                <div className="flex justify-start py-0.5 pl-4 text-electric/60">
                  <ChevronDown className="h-4 w-4" />
                </div>
              )}
            </li>
          ))}
        </ol>
        <div className="rounded-2xl border border-electric/30 bg-electric/10 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-electric">Example</p>
          <p className="mt-2 font-mono text-sm text-electric-400">
            Driver: “आज diesel के लिए 2500 रुपये खर्च हुए।”
          </p>
          <ol className="mt-4 space-y-2 text-[13px] text-white/85">
            {[
              "Understands the expense request",
              "Validates the driver",
              "Creates an expense draft for ₹2,500",
              "Requests confirmation",
              "Saves the confirmed expense",
              "Available for manager reconciliation",
            ].map((s, i) => (
              <li key={s} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-electric" />
                <span>{s}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </SlideShell>
  );
}