import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, Plus, Users } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { StatusPill } from "@/components/shell/StatusPill";
import { EmptyState } from "@/components/common/EmptyState";
import { useApiMutation, useApiQuery } from "@/lib/api-hooks";
import { listDrivers, listVehicles } from "@/lib/server-data";
import { createDriver } from "@/lib/server-actions";
import { useSession } from "@/lib/SessionContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/drivers/")({
  head: () => ({ meta: [{ title: "Drivers — LoadSaathi AI" }] }),
  component: DriversPage,
});

function NewDriverDialog() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", licenseNumber: "", assignedVehicleId: "none" });
  const [error, setError] = useState("");
  const vehicles = useApiQuery(["vehicles"], listVehicles, undefined, { enabled: open });
  const mutation = useApiMutation(createDriver, {
    invalidate: [["drivers"], ["vehicles"], ["dashboard"]],
    onDone: () => {
      setOpen(false);
      setForm({ name: "", phone: "", licenseNumber: "", assignedVehicleId: "none" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="mr-1.5 h-4 w-4" /> Add driver</Button></DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Add a driver</DialogTitle></DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            setError("");
            if (form.name.trim().length < 2) return setError("Enter the driver's name.");
            mutation.mutate(
              { ...form, assignedVehicleId: form.assignedVehicleId === "none" ? null : form.assignedVehicleId },
              { onError: (err) => setError(err?.message || "Could not add the driver.") }
            );
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="driver-name">Name</Label>
            <Input id="driver-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ramesh Naik" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="driver-phone">Phone</Label>
              <Input id="driver-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="98450 12345" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="driver-license">Licence number</Label>
              <Input id="driver-license" value={form.licenseNumber} onChange={(event) => setForm({ ...form, licenseNumber: event.target.value })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Vehicle</Label>
            <Select value={form.assignedVehicleId} onValueChange={(value) => setForm({ ...form, assignedVehicleId: value })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No vehicle yet</SelectItem>
                {(vehicles.data || []).map((vehicle) => (
                  <SelectItem key={vehicle.id} value={vehicle.id}>{vehicle.registrationNumber}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null} Add driver
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DriversPage() {
  const { session } = useSession();
  const { data, isLoading } = useApiQuery(["drivers", session?.actor?.isDemo], listDrivers, undefined, {
    enabled: Boolean(session?.organization),
  });
  const drivers = data || [];

  return (
    <div>
      <PageHeader title="Drivers" description="Your driver directory, their vehicles and delivery performance.">
        {session?.actor?.canManage ? <NewDriverDialog /> : null}
      </PageHeader>

      {isLoading ? (
        <div className="grid place-items-center py-20"><Loader2 className="h-6 w-6 animate-spin text-accent" /></div>
      ) : drivers.length === 0 ? (
        <EmptyState icon={Users} title="No drivers yet" description="Add the drivers who run your village and town routes.">
          {session?.actor?.canManage ? <NewDriverDialog /> : null}
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border/80 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Driver</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Vehicle</th>
                  <th className="px-4 py-3 font-medium">Active</th>
                  <th className="px-4 py-3 font-medium">Delivered</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {drivers.map((driver) => (
                  <tr key={driver.id} className="border-b border-border/70 last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <Link to="/drivers/$driverId" params={{ driverId: driver.id }} className="text-[12.5px] font-semibold text-foreground hover:text-accent">
                        {driver.name}
                      </Link>
                      <p className="text-[11px] text-muted-foreground">{driver.licenseNumber || "No licence on file"}</p>
                    </td>
                    <td className="px-4 py-3 text-[12px] text-muted-foreground">{driver.phone || "—"}</td>
                    <td className="px-4 py-3 text-[12px] text-muted-foreground">{driver.vehicleNumber || "Unassigned"}</td>
                    <td className="px-4 py-3 text-[12px] tabular-nums">{driver.activeShipments}</td>
                    <td className="px-4 py-3 text-[12px] tabular-nums">{driver.deliveredShipments}</td>
                    <td className="px-4 py-3"><StatusPill value={driver.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <Link to="/drivers/$driverId" params={{ driverId: driver.id }} className="text-[12px] font-medium text-accent hover:underline">Profile</Link>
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