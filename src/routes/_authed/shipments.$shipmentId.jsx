import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Loader2, MapPin, Calendar, User, Truck, Phone, Banknote } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { StatusPill } from "@/components/shell/StatusPill";
import { Panel } from "@/components/common/Panel";
import { ShipmentEditDialog } from "@/components/shipments/ShipmentEditDialog";
import { AssignShipmentDialog } from "@/components/shipments/AssignShipmentDialog";
import { useApiMutation, useApiQuery } from "@/lib/api-hooks";
import { getShipmentDetail, listDrivers, listVehicles } from "@/lib/server-data";
import { transitionShipment } from "@/lib/server-actions";
import { useSession } from "@/lib/SessionContext";
import { SHIPMENT_STATUS_FLOW } from "@/lib/roles";
import { formatDate, formatDateTime, formatPaise, titleCase } from "@/lib/format";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/shipments/$shipmentId")({
  head: () => ({ meta: [{ title: "Shipment detail — LoadSaathi AI" }] }),
  component: ShipmentDetailPage,
});

function ShipmentDetailPage() {
  const params = Route.useParams();
  const shipmentId = params.shipmentId;
  const { session } = useSession();
  const canManage = Boolean(session?.actor?.canManage);

  const detail = useApiQuery(["shipment", shipmentId], getShipmentDetail, { id: shipmentId });
  const drivers = useApiQuery(["drivers"], listDrivers, undefined, { enabled: canManage });
  const vehicles = useApiQuery(["vehicles"], listVehicles, undefined, { enabled: canManage });

  const transition = useApiMutation(transitionShipment, {
    invalidate: [["shipment", shipmentId], ["shipments"], ["dashboard"], ["audit"]],
  });

  if (detail.isLoading) {
    return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-accent" /></div>;
  }

  const { shipment, driver, vehicle, deliveries, cash, history } = detail.data;
  const nextStatuses = SHIPMENT_STATUS_FLOW[shipment.status] || [];

  return (
    <div>
      <Link to="/shipments" className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> All shipments
      </Link>

      <PageHeader title={shipment.shipmentId} description={shipment.customerName}>
        <StatusPill value={shipment.status} />
        <span className="rounded-full border border-border px-2 py-0.5 text-[11px] capitalize text-muted-foreground">{shipment.priority}</span>
        {canManage ? <ShipmentEditDialog shipment={shipment} /> : null}
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Panel title="Route" subtitle={`${titleCase(shipment.consignmentType)} consignment`}>
            <div className="space-y-3 text-[13px]">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-7 w-7 place-items-center rounded-lg bg-accent/10 text-accent"><MapPin className="h-3.5 w-3.5" /></span>
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Pickup</p>
                  <p className="font-medium text-foreground">{shipment.pickupAddress}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-emerald-600"><MapPin className="h-3.5 w-3.5" /></span>
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Deliver to</p>
                  <p className="font-medium text-foreground">{shipment.deliveryAddress}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 border-t border-border pt-3 text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>Scheduled {formatDate(shipment.scheduledDate)}</span>
              </div>
              {shipment.deliveryNotes ? (
                <p className="rounded-xl bg-muted/60 px-3 py-2 text-[12.5px] text-muted-foreground">{shipment.deliveryNotes}</p>
              ) : null}
            </div>
          </Panel>

          <Panel title="Update status" subtitle="Transitions are validated on the server and audited">
            {nextStatuses.length ? (
              <div className="flex flex-wrap gap-2">
                {nextStatuses.map((next) => (
                  <Button
                    key={next}
                    size="sm"
                    variant={next === "delivered" ? "default" : "outline"}
                    disabled={transition.isPending}
                    onClick={() => transition.mutate({ shipmentId: shipment.id, status: next })}
                  >
                    Mark {titleCase(next)}
                  </Button>
                ))}
              </div>
            ) : (
              <p className="text-[12.5px] text-muted-foreground">This shipment is closed. No further transitions are allowed.</p>
            )}
          </Panel>

          <Panel title="Delivery records" subtitle="Proof captured at the door">
            {deliveries.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">No delivery recorded yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {deliveries.map((delivery) => (
                  <li key={delivery.id} className="rounded-xl border border-border/70 px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12.5px] font-medium">{delivery.recipientName || "Recipient"}</p>
                      <StatusPill value={delivery.status} />
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">{delivery.proofOfDelivery}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{formatDateTime(delivery.deliveryDate)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="History" subtitle="Audit entries for this shipment">
            {history.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">No history recorded yet.</p>
            ) : (
              <ol className="space-y-3">
                {history.map((entry) => (
                  <li key={entry.id} className="flex gap-3">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    <div>
                      <p className="text-[12.5px] text-foreground">{entry.description}</p>
                      <p className="text-[11px] text-muted-foreground">{entry.actorName} · {formatDateTime(entry.timestamp)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel
            title="Assignment"
            action={
              canManage ? (
                <AssignShipmentDialog shipment={shipment} drivers={drivers.data || []} vehicles={vehicles.data || []} />
              ) : null
            }
          >
            <div className="space-y-2.5 text-[13px]">
              <div className="flex items-center gap-2"><User className="h-4 w-4 text-muted-foreground" /> <span>{driver?.name || "No driver"}</span></div>
              {driver?.phone ? <div className="flex items-center gap-2 text-muted-foreground"><Phone className="h-4 w-4" /> {driver.phone}</div> : null}
              <div className="flex items-center gap-2"><Truck className="h-4 w-4 text-muted-foreground" /> <span>{vehicle?.registrationNumber || "No vehicle"}</span></div>
            </div>
          </Panel>

          <Panel title="Cash collected" subtitle="Against this shipment">
            {cash.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">No cash recorded for this shipment.</p>
            ) : (
              <ul className="space-y-2">
                {cash.map((item) => (
                  <li key={item.id} className="flex items-center justify-between text-[12.5px]">
                    <span className="flex items-center gap-1.5 text-muted-foreground"><Banknote className="h-3.5 w-3.5" /> {titleCase(item.paymentMode)}</span>
                    <span className="font-medium">{formatPaise(item.amountPaise)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Record">
            <dl className="space-y-1.5 text-[12px]">
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Created</dt><dd>{formatDate(shipment.created_date)}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Delivered</dt><dd>{shipment.deliveredAt ? formatDate(shipment.deliveredAt) : "—"}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Customer type</dt><dd>{titleCase(shipment.customerType)}</dd></div>
            </dl>
          </Panel>
        </div>
      </div>
    </div>
  );
}