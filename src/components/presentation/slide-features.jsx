import React from "react";
import { Truck, UserRound, Car, IndianRupee, Mic, BarChart3 } from "lucide-react";
import SlideShell from "./SlideShell";

const FEATURES = [
  { icon: Truck, title: "Smart Shipment Management", points: ["Create, assign & track", "Monitor delivery progress", "Spot delayed & pending deliveries"] },
  { icon: UserRound, title: "Driver Management", points: ["Driver profiles & assignments", "Assigned shipment visibility", "Activity & history"] },
  { icon: Car, title: "Fleet Management", points: ["Vehicle availability & assignments", "Status monitoring", "Breakdown reporting"] },
  { icon: IndianRupee, title: "Expense & Cash Management", points: ["Record fuel & expenses", "Track cash collections", "Manager reconciliation"] },
  { icon: Mic, title: "Multilingual AI Assistant", points: ["English, Hindi & Kannada", "Natural-language commands", "Confirmation before actions"] },
  { icon: BarChart3, title: "Manager Analytics", points: ["Shipment performance", "Fleet utilization", "Outstanding collections"] },
];

export default function SlideFeatures({ index, total }) {
  return (
    <SlideShell index={index} total={total} eyebrow="Features" title="One Platform. Complete Logistics Management.">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, points }) => (
          <div key={title} className="group rounded-2xl border border-white/10 bg-white/5 p-5 transition hover:border-electric/40 hover:bg-white/[0.07]">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-electric/15 text-electric-400">
              <Icon className="h-6 w-6" />
            </div>
            <h3 className="mt-3 font-display text-base font-semibold text-white">{title}</h3>
            <ul className="mt-2 space-y-1 text-[13px] text-white/75">
              {points.map((p) => (
                <li key={p} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-white/40" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </SlideShell>
  );
}