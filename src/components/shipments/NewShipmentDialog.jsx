import { useState } from "react";
import { Plus, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { useApiMutation, useApiQuery } from "@/lib/api-hooks";
import { createShipment } from "@/lib/server-actions";
import { listDrivers, listVehicles } from "@/lib/server-data";
import { CONSIGNMENT_TYPES, CUSTOMER_TYPES } from "@/lib/roles";

const empty = {
  customerName: "",
  customerType: "shop_owner",
  consignmentType: "shop_stock",
  pickupAddress: "",
  deliveryAddress: "",
  scheduledDate: new Date().toISOString().slice(0, 10),
  priority: "standard",
  driverId: "none",
  vehicleId: "none",
  deliveryNotes: "",
};

export function NewShipmentDialog({ trigger }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");

  const drivers = useApiQuery(["drivers"], listDrivers, undefined, { enabled: open });
  const vehicles = useApiQuery(["vehicles"], listVehicles, undefined, { enabled: open });

  const mutation = useApiMutation(createShipment, {
    invalidate: [["shipments"], ["dashboard"], ["vehicles"], ["drivers"]],
    onDone: () => {
      setOpen(false);
      setForm(empty);
    },
  });

  const set = (patch) => setForm((current) => ({ ...current, ...patch }));

  const submit = (event) => {
    event.preventDefault();
    setError("");
    if (form.customerName.trim().length < 2) return setError("Enter the customer name.");
    if (!form.pickupAddress.trim() || !form.deliveryAddress.trim()) return setError("Both pickup and delivery towns are required.");

    mutation.mutate(
      {
        ...form,
        driverId: form.driverId === "none" ? null : form.driverId,
        vehicleId: form.vehicleId === "none" ? null : form.vehicleId,
      },
      { onError: (err) => setError(err?.message || "Could not create the shipment.") }
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger || <Button><Plus className="mr-1.5 h-4 w-4" /> New shipment</Button>}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create a shipment</DialogTitle>
          <DialogDescription>Book a consignment onto one of your district routes.</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="customer">Customer</Label>
            <Input id="customer" value={form.customerName} onChange={(event) => set({ customerName: event.target.value })} placeholder="Sri Ganesh Provision Store" maxLength={160} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Customer type</Label>
              <Select value={form.customerType} onValueChange={(value) => set({ customerType: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CUSTOMER_TYPES.map((type) => <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Consignment</Label>
              <Select value={form.consignmentType} onValueChange={(value) => set({ consignmentType: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CONSIGNMENT_TYPES.map((type) => <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="pickup">Pickup town</Label>
              <Input id="pickup" value={form.pickupAddress} onChange={(event) => set({ pickupAddress: event.target.value })} placeholder="Hubballi" maxLength={200} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="delivery">Delivery village</Label>
              <Input id="delivery" value={form.deliveryAddress} onChange={(event) => set({ deliveryAddress: event.target.value })} placeholder="Navalgund" maxLength={200} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="scheduled">Scheduled date</Label>
              <Input id="scheduled" type="date" value={form.scheduledDate} onChange={(event) => set({ scheduledDate: event.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={form.priority} onValueChange={(value) => set({ priority: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="standard">Standard</SelectItem>
                  <SelectItem value="express">Express</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Driver</Label>
              <Select value={form.driverId} onValueChange={(value) => set({ driverId: value })}>
                <SelectTrigger><SelectValue placeholder="Assign later" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Assign later</SelectItem>
                  {(drivers.data || []).map((driver) => <SelectItem key={driver.id} value={driver.id}>{driver.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Vehicle</Label>
              <Select value={form.vehicleId} onValueChange={(value) => set({ vehicleId: value })}>
                <SelectTrigger><SelectValue placeholder="Assign later" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Assign later</SelectItem>
                  {(vehicles.data || []).map((vehicle) => (
                    <SelectItem key={vehicle.id} value={vehicle.id}>{vehicle.registrationNumber}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes">Delivery notes</Label>
            <Textarea id="notes" value={form.deliveryNotes} onChange={(event) => set({ deliveryNotes: event.target.value })} placeholder="8 crates of biscuits, deliver before noon" maxLength={400} rows={2} />
          </div>

          {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">{error}</p> : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null} Create shipment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}