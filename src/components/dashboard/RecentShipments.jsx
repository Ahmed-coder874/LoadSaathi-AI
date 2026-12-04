import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { StatusPill } from "@/components/shell/StatusPill";
import { formatDate } from "@/lib/format";

export default function RecentShipments({ shipments }) {
  if (!shipments.length) {
    return (
      <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
        <p className="text-[13px] font-medium text-foreground">No shipments yet</p>
        <p className="mt-1 text-[12px] text-muted-foreground">Create your first shipment to see it here.</p>
      </div>
    );
  }

  return (
    <div className="-mx-1 overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse">
        <thead>
          <tr className="text-left text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
            <th className="px-1 pb-2 font-medium">Shipment</th>
            <th className="px-1 pb-2 font-medium">Route</th>
            <th className="px-1 pb-2 font-medium">Scheduled</th>
            <th className="px-1 pb-2 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {shipments.map((shipment) => (
            <tr key={shipment.id} className="border-t border-border/70">
              <td className="px-1 py-3">
                <Link
                  to="/shipments/$shipmentId"
                  params={{ shipmentId: shipment.id }}
                  className="block text-[12.5px] font-semibold text-foreground hover:text-accent"
                >
                  {shipment.shipmentId}
                </Link>
                <p className="truncate text-[11px] text-muted-foreground">{shipment.customerName}</p>
              </td>
              <td className="px-1 py-3 text-[12px] text-muted-foreground">
                {shipment.pickupAddress} <ArrowRight className="mx-1 inline h-3 w-3" /> {shipment.deliveryAddress}
              </td>
              <td className="px-1 py-3 text-[12px] text-muted-foreground">{formatDate(shipment.scheduledDate)}</td>
              <td className="px-1 py-3 text-right">
                <StatusPill value={shipment.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}