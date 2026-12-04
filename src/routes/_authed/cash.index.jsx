import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Banknote, Loader2, Plus } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { StatusPill } from "@/components/shell/StatusPill";
import { EmptyState } from "@/components/common/EmptyState";
import { Panel } from "@/components/common/Panel";
import { useApiMutation, useApiQuery } from "@/lib/api-hooks";
import { listCashCollections, listDrivers, listShipments } from "@/lib/server-data";
import { createCashCollection, reconcileEntry } from "@/lib/server-actions";
import { useSession } from "@/lib/SessionContext";
import { PAYMENT_MODES } from "@/lib/roles";
import { formatDate, formatPaise, rupeesToPaise, titleCase } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/cash/")({
  head: () => ({ meta: [{ title: "Cash collection — LoadSaathi AI" }] }),
  component: CashPage,
});

function NewCashDialog({ isDriver }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ amount: "", paymentMode: "cash", shipmentId: "none", driverId: "none", reference: "", collectionDate: new Date().toISOString().slice(0, 10) });
  const [error, setError] = useState("");
  const drivers = useApiQuery(["drivers"], listDrivers, undefined, { enabled: open && !isDriver });
  const shipments = useApiQuery(["shipments", "", "all"], listShipments, { search: "" }, { enabled: open });

  const mutation = useApiMutation(createCashCollection, {
    invalidate: [["cash"], ["dashboard"], ["analytics"], ["audit"]],
    onDone: () => {
      setOpen(false);
      setForm({ amount: "", paymentMode: "cash", shipmentId: "none", driverId: "none", reference: "", collectionDate: new Date().toISOString().slice(0, 10) });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="mr-1.5 h-4 w-4" /> Record collection</Button></DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Record cash collected</DialogTitle></DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            setError("");
            const amountPaise = rupeesToPaise(form.amount);
            if (!amountPaise || amountPaise <= 0) return setError("Enter the amount collected in rupees.");
            mutation.mutate(
              {
                amountPaise,
                paymentMode: form.paymentMode,
                shipmentId: form.shipmentId === "none" ? null : form.shipmentId,
                driverId: isDriver || form.driverId === "none" ? null : form.driverId,
                reference: form.reference,
                collectionDate: form.collectionDate,
              },
              { onError: (err) => setError(err?.message || "Could not record the collection.") }
            );
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cash-amount">Amount (₹)</Label>
              <Input id="cash-amount" inputMode="decimal" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="3000" />
            </div>
            <div className="space-y-1.5">
              <Label>Payment mode</Label>
              <Select value={form.paymentMode} onValueChange={(value) => setForm({ ...form, paymentMode: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PAYMENT_MODES.map((mode) => <SelectItem key={mode.value} value={mode.value}>{mode.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          {!isDriver ? (
            <div className="space-y-1.5">
              <Label>Driver</Label>
              <Select value={form.driverId} onValueChange={(value) => setForm({ ...form, driverId: value })}>
                <SelectTrigger><SelectValue placeholder="Select driver" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Select driver</SelectItem>
                  {(drivers.data || []).map((driver) => <SelectItem key={driver.id} value={driver.id}>{driver.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          <div className="space-y-1.5">
            <Label>Shipment</Label>
            <Select value={form.shipmentId} onValueChange={(value) => setForm({ ...form, shipmentId: value })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Not linked to a shipment</SelectItem>
                {(shipments.data || []).slice(0, 40).map((shipment) => (
                  <SelectItem key={shipment.id} value={shipment.id}>{shipment.shipmentId} · {shipment.customerName}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cash-date">Date</Label>
              <Input id="cash-date" type="date" value={form.collectionDate} onChange={(event) => setForm({ ...form, collectionDate: event.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cash-ref">Reference</Label>
              <Input id="cash-ref" value={form.reference} onChange={(event) => setForm({ ...form, reference: event.target.value })} placeholder="UPI ref or receipt" />
            </div>
          </div>
          {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null} Save collection
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CashPage() {
  const { session } = useSession();
  const isDriver = session?.actor?.role === "driver";
  const canReconcile = Boolean(session?.actor?.canManage);
  const canLog = isDriver || canReconcile;

  const { data, isLoading } = useApiQuery(["cash", session?.actor?.isDemo], listCashCollections, undefined, {
    enabled: Boolean(session?.organization),
  });
  const reconcile = useApiMutation(reconcileEntry, { invalidate: [["cash"], ["dashboard"], ["audit"], ["analytics"]] });

  const items = data?.items || [];
  const totals = data?.totals || { all: 0, outstanding: 0 };

  return (
    <div>
      <PageHeader title="Cash collection" description="Every rupee collected at the door, reconciled against its shipment.">
        {canLog ? <NewCashDialog isDriver={isDriver} /> : null}
      </PageHeader>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Panel><p className="text-[12px] text-muted-foreground">Collected</p><p className="mt-2 font-display text-[22px] font-bold">{formatPaise(totals.all)}</p></Panel>
        <Panel><p className="text-[12px] text-muted-foreground">Outstanding reconciliation</p><p className="mt-2 font-display text-[22px] font-bold text-amber-600">{formatPaise(totals.outstanding)}</p></Panel>
        <Panel><p className="text-[12px] text-muted-foreground">Entries</p><p className="mt-2 font-display text-[22px] font-bold">{items.length}</p></Panel>
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-20"><Loader2 className="h-6 w-6 animate-spin text-accent" /></div>
      ) : items.length === 0 ? (
        <EmptyState icon={Banknote} title="No cash recorded" description="Drivers record collections here after each delivery.">
          {canLog ? <NewCashDialog isDriver={isDriver} /> : null}
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border/80 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Driver</th>
                  <th className="px-4 py-3 font-medium">Shipment</th>
                  <th className="px-4 py-3 font-medium">Mode</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  {canReconcile ? <th className="px-4 py-3 font-medium text-right">Action</th> : null}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-border/70 last:border-0">
                    <td className="px-4 py-3 text-[12px] text-muted-foreground">{formatDate(item.collectionDate)}</td>
                    <td className="px-4 py-3 text-[12px] text-muted-foreground">{item.driverName}</td>
                    <td className="px-4 py-3 text-[12px] text-muted-foreground">{item.shipmentNumber || "—"}</td>
                    <td className="px-4 py-3 text-[12px] capitalize text-muted-foreground">{titleCase(item.paymentMode)}</td>
                    <td className="px-4 py-3 text-[12.5px] font-semibold tabular-nums">{formatPaise(item.amountPaise)}</td>
                    <td className="px-4 py-3"><StatusPill value={item.reconciliationStatus} /></td>
                    {canReconcile ? (
                      <td className="px-4 py-3 text-right">
                        {item.reconciliationStatus === "pending" ? (
                          <div className="flex justify-end gap-1.5">
                            <Button size="sm" variant="outline" disabled={reconcile.isPending} onClick={() => reconcile.mutate({ entity: "CashCollection", id: item.id, decision: "reconcile" })}>
                              Reconcile
                            </Button>
                            <Button size="sm" variant="ghost" disabled={reconcile.isPending} onClick={() => reconcile.mutate({ entity: "CashCollection", id: item.id, decision: "dispute" })}>
                              Dispute
                            </Button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-muted-foreground">Processed</span>
                        )}
                      </td>
                    ) : null}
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