import { Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles, AlertTriangle, Users, Car, Clock, Activity } from "lucide-react";
import DashboardKpis from "@/components/dashboard/DashboardKpis";
import ShipmentTrendChart from "@/components/dashboard/ShipmentTrendChart";
import StatusDonut from "@/components/dashboard/StatusDonut";
import ExpenseBars from "@/components/dashboard/ExpenseBars";
import FleetPanel from "@/components/dashboard/FleetPanel";
import RecentShipments from "@/components/dashboard/RecentShipments";

function Panel({ title, subtitle, action, children, className = "" }) {
  return (
    <section
      className={`min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-white p-5 shadow-[0_1px_2px_rgba(10,26,51,0.04)] ${className}`}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[14px] font-semibold tracking-tight text-foreground">{title}</h2>
          {subtitle ? <p className="mt-0.5 text-[11.5px] text-muted-foreground">{subtitle}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function MiniStat({ icon: Icon, label, value, tone }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/70 px-3 py-2.5">
      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${tone}`}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] text-muted-foreground">{label}</p>
        <p className="text-[13px] font-semibold text-foreground">{value}</p>
      </div>
    </div>
  );
}

export default function DashboardView({ data }) {
  const k = data.kpis;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-accent">Operations</p>
          <h1 className="mt-1 font-display text-[24px] font-bold tracking-tight text-foreground sm:text-[28px]">
            Good to see you back
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Your local delivery network across the district, at a glance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/assistant"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-[13px] font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            <Sparkles className="h-4 w-4 text-accent" /> Ask LoadSaathi
          </Link>
          <Link
            to="/shipments"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:border-accent/40"
          >
            All shipments <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <DashboardKpis kpis={k} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title="Shipment trend"
          subtitle="Booked against delivered, last 14 days"
          className="lg:col-span-2"
          action={
            <div className="flex items-center gap-3 text-[10.5px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-3 rounded-full bg-accent" /> Booked
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-3 rounded-full bg-emerald-500" /> Delivered
              </span>
            </div>
          }
        >
          <ShipmentTrendChart data={data.trend} />
        </Panel>

        <Panel title="Delivery status" subtitle="Where every consignment stands">
          <StatusDonut items={data.statusMix} />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Expense categories" subtitle="Logged by drivers this period">
          <ExpenseBars items={data.expenseMix} />
        </Panel>

        <Panel title="Fleet" subtitle="Vehicles and their current state">
          <FleetPanel vehicles={data.vehicles} utilisationPct={k.utilisationPct} />
        </Panel>

        <Panel title="At a glance" subtitle="People and capacity right now">
          <div className="grid gap-2">
            <MiniStat icon={Users} label="Drivers" value={`${k.activeDrivers} active of ${k.drivers}`} tone="bg-accent/10 text-accent" />
            <MiniStat icon={Car} label="Vehicles free" value={`${k.availableVehicles} available`} tone="bg-emerald-50 text-emerald-600" />
            <MiniStat icon={Clock} label="Delayed shipments" value={`${k.delayed} need attention`} tone="bg-amber-50 text-amber-600" />
            <MiniStat icon={Activity} label="Reconciliation" value={`${k.pendingReconciliations} pending`} tone="bg-primary/10 text-primary" />
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title="Recent shipments"
          subtitle="Latest activity on your routes"
          className="lg:col-span-2"
          action={
            <Link to="/shipments" className="inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:underline">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          }
        >
          <RecentShipments shipments={data.recent} />
        </Panel>

        <Panel title="Open vehicle issues" subtitle="Reported by drivers">
          <ul className="space-y-2.5">
            {data.issues.map((issue) => (
              <li key={issue.id} className="flex items-start gap-3 rounded-xl border border-border/70 px-3 py-2.5">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-rose-50 text-rose-600">
                  <AlertTriangle className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-medium text-foreground">{issue.issueType}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {issue.vehicle} · {issue.severity} severity
                  </p>
                </div>
              </li>
            ))}
            {data.issues.length === 0 ? (
              <li className="rounded-xl border border-dashed border-border px-3 py-6 text-center text-[12px] text-muted-foreground">
                No open issues. Fleet is healthy.
              </li>
            ) : null}
          </ul>
        </Panel>
      </div>
    </div>
  );
}