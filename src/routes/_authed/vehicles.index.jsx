import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Car, Loader2, Plus } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { StatusPill } from "@/components/shell/StatusPill";
import { EmptyState } from "@/components/common/EmptyState";
import { useApiMutation, useApiQuery } from "@/lib/api-hooks";
import { listDrivers, listVehicles } from "@/lib/server-data";
import { createVehicle, updateVehicle } from "@/lib/server-actions";
import { useSession } from "@/lib/SessionContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/vehicles/")({
  head: () => ({ meta: [{ title: "Vehicles — LoadSaathi AI" }] }),
  component: VehiclesPage,
});

function NewVehicleDialog() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ registrationNumber: "", vehicleType: "Tempo", model: "", capacity: "", currentLocation: "", assignedDriverId: "none" });
  const [error, setError] = useState("");
  const drivers = useApiQuery(["drivers"], listDrivers, undefined, { enabled: open });
  const mutation = useApiMutation(createVehicle, {
    invalidate: [["vehicles"], ["drivers"], ["dashboard"]],
    onDone: () => {
      setOpen(false);
      setForm({ registrationNumber: "", vehicleType: "Tempo", model: "", capacity: "", currentLocation: "", assignedDriverId: "none" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="mr-1.5 h-4 w-4" /> Add vehicle</Button></DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Add a vehicle</DialogTitle></DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            setError("");
            if (form.registrationNumber.trim().length < 4) return setError("Enter the registration number.");
            mutation.mutate(
              { ...form, assignedDriverId: form.assignedDriverId === "none" ? null : form.assignedDriverId },
              { onError: (err) => setError(err?.message || "Could not add the vehicle.") }
            );
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="reg">Registration</Label>
              <Input id="reg" value={form.registrationNumber} onChange={(event) => setForm({ ...form, registrationNumber: event.target.value })} placeholder="KA-25-AB-1234" />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={form.vehicleType} onValueChange={(value) => setForm({ ...form, vehicleType: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Tempo", "Pickup", "Mini truck", "Auto", "Van", "Truck"].map((type) => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="model">Model</Label>
              <Input id="model" value={form.model} onChange={(event) => setForm({ ...form, model: event.target.value })} placeholder="Tata Ace Gold" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="capacity">Capacity</Label>
              <Input id="capacity" value={form.capacity} onChange={(event) => setForm({ ...form, capacity: event.target.value })} placeholder="750 kg" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="location">Current location</Label>
            <Input id="location" value={form.currentLocation} onChange={(event) => setForm({ ...form, currentLocation: event.target.value })} placeholder="Hubballi depot" />
          </div>
          <div className="space-y-1.5">
            <Label>Driver</Label>
            <Select value={form.assignedDriverId} onValueChange={(value) => setForm({ ...form, assignedDriverId: value })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Unassigned</SelectItem>
                {(drivers.data || []).map((driver) => <SelectItem key={driver.id} value={driver.id}>{driver.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null} Add vehicle
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function VehiclesPage() {
  const { session } = useSession();
  const canManage = Boolean(session?.actor?.canManage);
  const { data, isLoading } = useApiQuery(["vehicles", session?.actor?.isDemo], listVehicles, undefined, {
    enabled: Boolean(session?.organization),
  });
  const mutation = useApiMutation(updateVehicle, { invalidate: [["vehicles"], ["dashboard"]] });
  const vehicles = data || [];

  return (
    <div>
      <PageHeader title="Vehicles" description="Fleet availability, capacity and maintenance status.">
        {canManage ? <NewVehicleDialog /> : null}
      </PageHeader>

      {isLoading ? (
        <div className="grid place-items-center py-20"><Loader2 className="h-6 w-6 animate-spin text-accent" /></div>
      ) : vehicles.length === 0 ? (
        <EmptyState icon={Car} title="No vehicles yet" description="Add the tempos, pickups and autos that run your routes.">
          {canManage ? <NewVehicleDialog /> : null}
        </EmptyState>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {vehicles.map((vehicle) => (
            <div key={vehicle.id} className="rounded-2xl border border-border/80 bg-white p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-[15px] font-semibold tracking-tight">{vehicle.registrationNumber}</p>
                  <p className="text-[11.5px] text-muted-foreground">{vehicle.vehicleType} · {vehicle.model || "—"}</p>
                </div>
                <StatusPill value={vehicle.status} />
              </div>
              <dl className="mt-3 space-y-1.5 text-[12px]">
                <div className="flex justify-between"><dt className="text-muted-foreground">Driver</dt><dd>{vehicle.driverName || "Unassigned"}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Capacity</dt><dd>{vehicle.capacity || "—"}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Location</dt><dd className="truncate pl-3 text-right">{vehicle.currentLocation || "—"}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Open issues</dt><dd>{vehicle.openIssues}</dd></div>
              </dl>
              {canManage ? (
                <Select value={vehicle.status} onValueChange={(value) => mutation.mutate({ id: vehicle.id, status: value })}>
                  <SelectTrigger className="mt-3 h-8 text-[12px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="on_trip">On trip</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}