import { cn } from "@/lib/utils";

const TONES = {
  navy: "bg-primary/8 text-primary",
  blue: "bg-accent/10 text-accent",
  green: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  rose: "bg-rose-50 text-rose-600",
};

export function KpiCard({ label, value, hint, icon: Icon, tone = "navy" }) {
  return (
    <div className="rounded-2xl border border-border/80 bg-white p-5 shadow-[0_1px_2px_rgba(10,26,51,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12.5px] font-medium text-muted-foreground">{label}</p>
        <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", TONES[tone] || TONES.navy)}>
          {Icon ? <Icon className="h-[17px] w-[17px]" /> : null}
        </span>
      </div>
      <p className="mt-3 font-display text-[26px] font-bold leading-none tracking-tight text-foreground">{value}</p>
      {hint ? <p className="mt-2 text-[11.5px] leading-snug text-muted-foreground">{hint}</p> : null}
    </div>
  );
}