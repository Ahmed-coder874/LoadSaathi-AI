import React from "react";
import SlideShell from "./SlideShell";

export default function SlideBrief({ index, total }) {
  return (
    <SlideShell index={index} total={total} eyebrow="The Idea" title="LoadSaathi AI — Making Logistics Smarter Through Voice">
      <div className="grid gap-6 sm:grid-cols-5">
        <p className="text-sm leading-relaxed text-white/80 sm:col-span-3 sm:text-base">
          In India's logistics industry, managers and drivers spend significant time handling shipment
          updates, coordinating vehicles, tracking expenses and managing deliveries manually.
          <br />
          <br />
          LoadSaathi AI simplifies these everyday operations through a multilingual AI-powered logistics
          assistant. Instead of navigating multiple screens or repeated phone calls, users simply speak
          or type instructions in English, Hindi or Kannada.
        </p>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5 sm:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-electric">The platform helps manage</p>
          <ul className="mt-3 space-y-2 text-sm text-white/85">
            {[
              "Shipments and delivery tracking",
              "Driver and vehicle assignments",
              "Fuel expenses and cash collections",
              "Vehicle breakdowns and operational issues",
              "Real-time operational insights for managers",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-electric" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-6 rounded-2xl border border-electric/30 bg-electric/10 px-5 py-4">
        <p className="text-base font-semibold sm:text-lg">
          Our vision:{" "}
          <span className="text-white/80">Make logistics management as simple as having a conversation.</span>
        </p>
      </div>
    </SlideShell>
  );
}