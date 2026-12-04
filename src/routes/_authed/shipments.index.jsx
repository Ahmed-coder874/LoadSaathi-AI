import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, Search, Truck, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { StatusPill } from "@/components/shell/StatusPill";
import { EmptyState } from "@/components/common/EmptyState";
import { NewShipmentDialog } from "@/components/shipments/NewShipmentDialog";
import { useApiQuery } from "@/lib/api-hooks";
import { listShipments } from "@/lib/server-data";
import { useSession } from "@/lib/SessionContext";
import { SHIPMENT_STATUSES } from "@/lib/roles";
import { formatDate } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/shipments/")({
  head: () => ({ meta: [{ title: "Shipments — LoadSaathi AI" }] }),
  component: ShipmentsPage,
});

function ShipmentsPage() {
  const { session } = useSession();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const { data, isLoading } = useApiQuery(
    ["shipments", search, status, session?.actor?.isDemo],
    listShipments,
    { search, status: status === "all" ? undefined : status },
    { enabled: Boolean(session?.organization) }
  );

  const canManage = session?.actor?.canManage;
  const shipments = data || [];

  return (
    <div>
      <PageHeader
        title="Shipments"
        description="Every consignment on your village and town routes, from booking to proof of delivery."
      >
        {canManage ? <NewShipmentDialog /> : null}
      </PageHeader>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by LS number, customer or town"
            className="pl-9"
            aria-label="Search shipments"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="sm:w-[190px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {SHIPMENT_STATUSES.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-20"><Loader2 className="h-6 w-6 animate-spin text-accent" /></div>
      ) : shipments.length === 0 ? (
        <EmptyState
          icon={Truck}
          title={search || status !== "all" ? "No shipments match that filter" : "No shipments yet"}
          description={
            search || status !== "all"
              ? "Try a different status or clear the search."
              : canManage
                ? "Create your first consignment to start tracking deliveries."
                : "Shipments assigned to you will appear here."
          }
        >
          {canManage && !search && status === "all" ? <NewShipmentDialog /> : null}
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border/80 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Shipment</th>
                  <th className="px-4 py-3 font-medium">Route</th>
                  <th className="px-4 py-3 font-medium">Driver</th>
                  <th className="px-4 py-3 font-medium">Scheduled</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {shipments.map((shipment) => (
                  <tr key={shipment.id} className="border-b border-border/70 last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <Link to="/shipments/$shipmentId" params={{ shipmentId: shipment.id }} className="text-[12.5px] font-semibold text-foreground hover:text-accent">
                        {shipment.shipmentId}
                      </Link>
                      <p className="truncate text-[11px] text-muted-foreground">{shipment.customerName}</p>
                    </td>
                    <td className="px-4 py-3 text-[12px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        {shipment.pickupAddress} <ArrowRight className="h-3 w-3" /> {shipment.deliveryAddress}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[12px] text-muted-foreground">{shipment.driverName || "Unassigned"}</td>
                    <td className="px-4 py-3 text-[12px] text-muted-foreground">{formatDate(shipment.scheduledDate)}</td>
                    <td className="px-4 py-3"><StatusPill value={shipment.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <Link to="/shipments/$shipmentId" params={{ shipmentId: shipment.id }} className="text-[12px] font-medium text-accent hover:underline">
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}