import React from "react";
import SlideShell from "./SlideShell";

export default function SlideImpact({ index, total }) {
  return (
    <SlideShell index={index} total={total} eyebrow="Impact & Future" title="Transforming Everyday Logistics Operations">
      <div className="grid gap-4 sm:grid-cols-3">
        <Block title="Expected Impact">
          {[
            "Reduce manual data entry",
            "Easier operations for field workers",
            "Better shipment & fleet visibility",
            "Informed manager decisions",
            "Financial accountability",
            "Accessible in regional languages",
          ].map((i) => (
            <li key={i} className="flex items-start gap-2 text-[13px] text-white/80">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-electric" />
              <span>{i}</span>
            </li>
          ))}
        </Block>
        <Block title="Scalability">
          <p className="text-[13px] text-white/80">
            Built around organization-based access, modular backend services and cloud-hosted
            infrastructure. The same platform can support multiple logistics organizations, subject to
            deployment and security configuration.
          </p>
        </Block>
        <Block title="Future Scope">
          {[
            "Genuine Gemini Live voice",
            "Real-time GPS tracking",
            "WhatsApp notifications",
            "Digital proof of delivery",
            "Predictive maintenance",
            "Delay prediction",
          ].map((i) => (
            <li key={i} className="flex items-start gap-2 text-[13px] text-white/80">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-electric" />
              <span>{i}</span>
            </li>
          ))}
        </Block>
      </div>
      <div className="mt-5 rounded-2xl border border-electric/30 bg-gradient-to-r from-electric/20 to-electric/5 px-6 py-5 text-center">
        <p className="text-sm text-white/75">Our long-term vision</p>
        <p className="mt-1 text-base font-medium text-white/90">
          Intelligent logistics accessible to every manager and driver, regardless of technical skill or
          language.
        </p>
        <p className="mt-4 font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
          LoadSaathi AI — Speak. Manage. Deliver.
        </p>
      </div>
    </SlideShell>
  );
}

function Block({ title, children }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
      <h3 className="font-display text-sm font-semibold text-white">{title}</h3>
      <ul className="mt-3 space-y-1.5">{children}</ul>
    </div>
  );
}