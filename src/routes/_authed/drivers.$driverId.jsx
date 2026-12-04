import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Loader2, Phone, IdCard, Truck } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { StatusPill } from "@/components/shell/StatusPill";
import { Panel } from "@/components/common/Panel";
import { useApiQuery } from "@/lib/api-hooks";
import { getDriverDetail } from "@/lib/server-data";
import { formatDate, formatPaise } from "@/lib/format";

export const Route = createFileRoute("/_authed/drivers/$driverId")({
  head: () => ({ meta: [{ title: "Driver profile — LoadSaathi AI" }] }),
  component: DriverProfilePage,
});

function DriverProfilePage() {
  const params = Route.useParams();
  const { data, isLoading } = useApiQuery(["driver", params.driverId], getDriverDetail, { id: params.driverId });

  if (isLoading) {
    return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-accent" /></div>;
  }

  const { driver, vehicle, shipments, expenses, cash, issues, performance } = data;

  return (
    <div>
      <Link to="/drivers" className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> All drivers
      </Link>

      <PageHeader title={driver.name} description={`Driver since ${formatDate(driver.created_date)}`}>
        <StatusPill value={driver.status} />
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Assigned shipments", value: performance.total },
          { label: "Delivered", value: performance.delivered },
          { label: "Success rate", value: `${performance.successRate}%` },
          { label: "Active now", value: performance.active },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-border/80 bg-white p-5">
            <p className="text-[12px] text-muted-foreground">{stat.label}</p>
            <p className="mt-2 font-display text-[24px] font-bold leading-none">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Panel title="Assigned shipments" subtitle="Most recent first">
            {shipments.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">No shipments assigned yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {shipments.slice(0, 8).map((shipment) => (
                  <li key={shipment.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <Link to="/shipments/$shipmentId" params={{ shipmentId: shipment.id }} className="text-[12.5px] font-medium hover:text-accent">
                        {shipment.shipmentId}
                      </Link>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {shipment.pickupAddress} → {shipment.deliveryAddress} · {formatDate(shipment.scheduledDate)}
                      </p>
                    </div>
                    <StatusPill value={shipment.status} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Expense history" subtitle="Submitted by this driver">
            {expenses.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">No expenses logged.</p>
            ) : (
              <ul className="divide-y divide-border">
                {expenses.slice(0, 8).map((expense) => (
                  <li key={expense.id} className="flex items-center justify-between gap-3 py-2.5 text-[12.5px]">
                    <div className="min-w-0">
                      <p className="font-medium capitalize">{expense.category}</p>
                      <p className="truncate text-[11px] text-muted-foreground">{expense.description || formatDate(expense.expenseDate)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums">{formatPaise(expense.amountPaise)}</span>
                      <StatusPill value={expense.reconciliationStatus} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Cash collections" subtitle="Recorded by this driver">
            {cash.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">No cash collections recorded.</p>
            ) : (
              <ul className="divide-y divide-border">
                {cash.slice(0, 8).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-[12.5px]">
                    <div>
                      <p className="font-medium capitalize">{item.paymentMode.replace(/_/g, " ")}</p>
                      <p className="text-[11px] text-muted-foreground">{formatDate(item.collectionDate)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums">{formatPaise(item.amountPaise)}</span>
                      <StatusPill value={item.reconciliationStatus} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Profile">
            <div className="space-y-2.5 text-[13px]">
              <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" /> {driver.phone || "No phone"}</div>
              <div className="flex items-center gap-2"><IdCard className="h-4 w-4 text-muted-foreground" /> {driver.licenseNumber || "No licence"}</div>
              <div className="flex items-center gap-2"><Truck className="h-4 w-4 text-muted-foreground" /> {vehicle?.registrationNumber || "No vehicle"}</div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-3 text-[12px]">
              <div>
                <p className="text-muted-foreground">Expenses</p>
                <p className="mt-0.5 font-semibold">{formatPaise(performance.expensePaise)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Cash collected</p>
                <p className="mt-0.5 font-semibold">{formatPaise(performance.cashPaise)}</p>
              </div>
            </div>
          </Panel>

          <Panel title="Reported issues">
            {issues.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">No vehicle issues reported.</p>
            ) : (
              <ul className="space-y-2">
                {issues.map((issue) => (
                  <li key={issue.id} className="rounded-xl border border-border/70 px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12.5px] font-medium capitalize">{issue.issueType}</p>
                      <StatusPill value={issue.severity} />
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{issue.description}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}