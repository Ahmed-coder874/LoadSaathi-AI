import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, Loader2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/shell/PageHeader";
import { Panel } from "@/components/common/Panel";
import { EmptyState } from "@/components/common/EmptyState";
import ExpenseBars from "@/components/dashboard/ExpenseBars";
import { useApiQuery } from "@/lib/api-hooks";
import { getAnalytics } from "@/lib/server-data";
import { useSession } from "@/lib/SessionContext";
import { formatPaise } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/analytics/")({
  head: () => ({ meta: [{ title: "Analytics — LoadSaathi AI" }] }),
  component: AnalyticsPage,
});

function downloadCsv(filename, rows) {
  const csv = rows
    .map((row) => row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function AnalyticsPage() {
  const { session } = useSession();
  const [days, setDays] = useState("30");
  const { data, isLoading } = useApiQuery(["analytics", days, session?.actor?.isDemo], getAnalytics, { days: Number(days) }, {
    enabled: Boolean(session?.organization),
  });

  if (isLoading) {
    return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-accent" /></div>;
  }

  if (!data || data.shipments.total === 0) {
    return (
      <div>
        <PageHeader title="Analytics" description="Shipment, fleet and financial performance for your organisation." />
        <EmptyState title="Not enough data yet" description="Analytics are calculated from your own shipment and expense records. Add shipments or load the demo dataset." />
      </div>
    );
  }

  const series = data.series.map((point) => ({ label: point.label, shipments: point.booked, delivered: point.delivered }));

  return (
    <div className="space-y-4">
      <PageHeader title="Analytics" description={`Performance over the last ${data.days} days, calculated from live records.`}>
        <Select value={days} onValueChange={setDays}>
          <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
            <SelectItem value="180">Last 180 days</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          onClick={() =>
            downloadCsv(`loadsaathi-driver-performance-${data.days}d.csv`, [
              ["Driver", "Shipments", "Delivered", "Success rate %", "Expenses (INR)", "Cash collected (INR)"],
              ...data.driverPerformance.map((driver) => [
                driver.name,
                driver.total,
                driver.delivered,
                driver.successRate,
                (driver.expensePaise / 100).toFixed(2),
                (driver.cashPaise / 100).toFixed(2),
              ]),
            ])
          }
        >
          <Download className="mr-1.5 h-4 w-4" /> Export CSV
        </Button>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Shipments", value: data.shipments.total },
          { label: "Delivery success", value: `${data.shipments.successRate}%` },
          { label: "Expenses", value: formatPaise(data.expenseTotalPaise) },
          { label: "Outstanding cash", value: formatPaise(data.cash.outstandingPaise) },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-border/80 bg-white p-5">
            <p className="text-[12px] text-muted-foreground">{stat.label}</p>
            <p className="mt-2 font-display text-[24px] font-bold leading-none">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Shipment performance" subtitle="Booked against delivered" className="lg:col-span-2">
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDF1F7" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#7A8699" }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 10, fill: "#7A8699" }} axisLine={false} tickLine={false} allowDecimals={false} width={40} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E3E9F2", fontSize: 12 }} />
                <Bar dataKey="shipments" name="Booked" fill="#2E6BFF" radius={[4, 4, 0, 0]} maxBarSize={18} />
                <Bar dataKey="delivered" name="Delivered" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Expense summary" subtitle="By category">
          <ExpenseBars items={data.expenseByCategory.map((row) => ({ label: row.category, amountPaise: row.amountPaise }))} />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Driver performance" subtitle="Shipments, expenses and cash per driver" className="lg:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr className="text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                  <th className="pb-2 font-medium">Driver</th>
                  <th className="pb-2 font-medium">Shipments</th>
                  <th className="pb-2 font-medium">Delivered</th>
                  <th className="pb-2 font-medium">Success</th>
                  <th className="pb-2 font-medium">Expenses</th>
                </tr>
              </thead>
              <tbody>
                {data.driverPerformance.map((driver) => (
                  <tr key={driver.id} className="border-t border-border/70 text-[12px]">
                    <td className="py-2.5 font-medium">{driver.name}</td>
                    <td className="py-2.5 tabular-nums text-muted-foreground">{driver.total}</td>
                    <td className="py-2.5 tabular-nums text-muted-foreground">{driver.delivered}</td>
                    <td className="py-2.5 tabular-nums text-muted-foreground">{driver.successRate}%</td>
                    <td className="py-2.5 tabular-nums text-muted-foreground">{formatPaise(driver.expensePaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Reconciliation report" subtitle="Pending cash and expense entries">
          <div className="space-y-2 text-[12px]">
            <div className="flex justify-between"><span className="text-muted-foreground">Cash pending</span><span className="font-medium">{data.cash.pendingCount} entries</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Cash reconciled</span><span className="font-medium">{data.cash.reconciledCount} entries</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Outstanding value</span><span className="font-medium">{formatPaise(data.cash.outstandingPaise)}</span></div>
            <div className="mt-3 border-t border-border pt-3">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Fleet</p>
              <div className="mt-1.5 space-y-1.5">
                <div className="flex justify-between"><span className="text-muted-foreground">Available</span><span>{data.fleet.available}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">On trip</span><span>{data.fleet.onTrip}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">In maintenance</span><span>{data.fleet.maintenance}</span></div>
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}