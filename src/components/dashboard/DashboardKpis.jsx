import { Package, CheckCircle2, Wallet, IndianRupee } from "lucide-react";
import { formatPaise } from "@/lib/format";

function Card({ label, value, hint, icon: Icon, tone }) {
  return (
    <div className="rounded-2xl border border-border/80 bg-white p-5 shadow-[0_1px_2px_rgba(10,26,51,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12.5px] font-medium text-muted-foreground">{label}</p>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${tone}`}>
          <Icon className="h-[17px] w-[17px]" />
        </span>
      </div>
      <p className="mt-3 font-display text-[26px] font-bold leading-none tracking-tight text-foreground">{value}</p>
      <p className="mt-2 text-[11.5px] text-muted-foreground">{hint}</p>
    </div>
  );
}

export default function DashboardKpis({ kpis }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Card
        label="Total shipments"
        value={kpis.totalShipments}
        hint={`${kpis.activeShipments} active · ${kpis.delayed} delayed`}
        icon={Package}
        tone="bg-accent/10 text-accent"
      />
      <Card
        label="Delivered"
        value={kpis.delivered}
        hint={`${kpis.successRate}% delivery success rate`}
        icon={CheckCircle2}
        tone="bg-emerald-50 text-emerald-600"
      />
      <Card
        label="Cash to reconcile"
        value={formatPaise(kpis.outstandingPaise)}
        hint={`${kpis.pendingReconciliations} entries awaiting approval`}
        icon={Wallet}
        tone="bg-amber-50 text-amber-600"
      />
      <Card
        label="Expenses logged"
        value={formatPaise(kpis.expensesPaise)}
        hint={`Cash collected ${formatPaise(kpis.cashCollectedPaise)}`}
        icon={IndianRupee}
        tone="bg-primary/10 text-primary"
      />
    </div>
  );
}