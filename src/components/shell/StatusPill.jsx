import { cn } from "@/lib/utils";

const TONES = {
  created: "bg-slate-100 text-slate-600 border-slate-200",
  assigned: "bg-indigo-50 text-indigo-700 border-indigo-200",
  picked_up: "bg-sky-50 text-sky-700 border-sky-200",
  in_transit: "bg-amber-50 text-amber-700 border-amber-200",
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  failed: "bg-rose-50 text-rose-700 border-rose-200",
  cancelled: "bg-slate-100 text-slate-500 border-slate-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  reconciled: "bg-emerald-50 text-emerald-700 border-emerald-200",
  disputed: "bg-rose-50 text-rose-700 border-rose-200",
  available: "bg-emerald-50 text-emerald-700 border-emerald-200",
  on_trip: "bg-sky-50 text-sky-700 border-sky-200",
  maintenance: "bg-amber-50 text-amber-700 border-amber-200",
  inactive: "bg-slate-100 text-slate-500 border-slate-200",
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  on_leave: "bg-slate-100 text-slate-500 border-slate-200",
  low: "bg-slate-100 text-slate-600 border-slate-200",
  medium: "bg-amber-50 text-amber-700 border-amber-200",
  high: "bg-orange-50 text-orange-700 border-orange-200",
  critical: "bg-rose-50 text-rose-700 border-rose-200",
  reported: "bg-amber-50 text-amber-700 border-amber-200",
  in_repair: "bg-sky-50 text-sky-700 border-sky-200",
  resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

const LABELS = {
  created: "Created",
  assigned: "Assigned",
  picked_up: "Picked up",
  in_transit: "In transit",
  delivered: "Delivered",
  failed: "Failed",
  cancelled: "Cancelled",
  pending: "Pending",
  reconciled: "Reconciled",
  disputed: "Disputed",
  available: "Available",
  on_trip: "On trip",
  maintenance: "Maintenance",
  inactive: "Inactive",
  active: "Active",
  on_leave: "On leave",
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
  reported: "Reported",
  in_repair: "In repair",
  resolved: "Resolved",
};

export function StatusPill({ value, className }) {
  const tone = TONES[value] ?? "border-slate-200 bg-slate-100 text-slate-600";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize",
        tone,
        className
      )}
    >
      {LABELS[value] || String(value || "—").replace(/_/g, " ")}
    </span>
  );
}