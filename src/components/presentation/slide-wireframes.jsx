import React from "react";
import SlideShell from "./SlideShell";

const MOCKS = [
  { title: "Manager Dashboard", items: ["Total shipments", "Active drivers", "Available vehicles", "Delivery success", "Expense overview", "Shipment trend chart"] },
  { title: "AI Voice Assistant", items: ["Large microphone button", "Language selection", "Conversation transcript", "AI response", "Confirmation card"] },
  { title: "Shipment Management", items: ["Shipment ID", "Customer name", "Assigned driver", "Vehicle number", "Delivery status"] },
  { title: "Driver Dashboard", items: ["Today's assigned shipments", "Delivery status", "Expense submission", "Cash collection", "Report vehicle issue"] },
];

export default function SlideWireframes({ index, total }) {
  return (
    <SlideShell index={index} total={total} eyebrow="Wireframes" title="What Will the User Experience Look Like?">
      <div className="grid gap-4 sm:grid-cols-2">
        {MOCKS.map((m) => (
          <div key={m.title} className="overflow-hidden rounded-2xl border border-white/10 bg-white/5">
            <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-yellow-400/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-green-400/70" />
              <span className="ml-2 text-xs font-medium text-white/50">{m.title}</span>
            </div>
            <div className="p-4">
              <div className="mb-3 h-2 w-1/3 rounded-full bg-electric/50" />
              <ul className="grid grid-cols-2 gap-2">
                {m.items.map((it) => (
                  <li key={it} className="flex items-center gap-2 text-[12px] text-white/75">
                    <span className="h-1.5 w-1.5 rounded-full bg-electric" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex gap-2">
                <div className="h-10 flex-1 rounded-lg bg-white/5" />
                <div className="h-10 flex-1 rounded-lg bg-white/5" />
                <div className="h-10 w-14 rounded-lg bg-electric/30" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-5 text-center text-sm text-white/60">
        “Designed for managers who need visibility and drivers who need simplicity.”
      </p>
    </SlideShell>
  );
}