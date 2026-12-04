import { useState } from "react";
import { Loader2, Pencil } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApiMutation } from "@/lib/api-hooks";
import { updateShipment } from "@/lib/server-actions";

export function ShipmentEditDialog({ shipment, onDone }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    customerName: shipment.customerName || "",
    pickupAddress: shipment.pickupAddress || "",
    deliveryAddress: shipment.deliveryAddress || "",
    scheduledDate: shipment.scheduledDate || "",
    priority: shipment.priority || "standard",
    deliveryNotes: shipment.deliveryNotes || "",
  });
  const [error, setError] = useState("");

  const mutation = useApiMutation(updateShipment, {
    invalidate: [["shipment", shipment.id], ["shipments"], ["dashboard"]],
    onDone: () => {
      setOpen(false);
      if (onDone) onDone();
    },
  });

  const submit = (event) => {
    event.preventDefault();
    setError("");
    if (form.customerName.trim().length < 2) return setError("Customer name is required.");
    mutation.mutate({ id: shipment.id, ...form }, { onError: (err) => setError(err?.message || "Could not save.") });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm"><Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>Edit {shipment.shipmentId}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="edit-customer">Customer</Label>
            <Input id="edit-customer" value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-pickup">Pickup</Label>
              <Input id="edit-pickup" value={form.pickupAddress} onChange={(event) => setForm({ ...form, pickupAddress: event.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-delivery">Delivery</Label>
              <Input id="edit-delivery" value={form.deliveryAddress} onChange={(event) => setForm({ ...form, deliveryAddress: event.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-date">Scheduled date</Label>
              <Input id="edit-date" type="date" value={form.scheduledDate} onChange={(event) => setForm({ ...form, scheduledDate: event.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={form.priority} onValueChange={(value) => setForm({ ...form, priority: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="standard">Standard</SelectItem>
                  <SelectItem value="express">Express</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-notes">Delivery notes</Label>
            <Textarea id="edit-notes" rows={2} value={form.deliveryNotes} onChange={(event) => setForm({ ...form, deliveryNotes: event.target.value })} />
          </div>
          {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null} Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}