import { useState } from "react";
import { Loader2, UserPlus } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApiMutation } from "@/lib/api-hooks";
import { assignShipment } from "@/lib/server-actions";

export function AssignShipmentDialog({ shipment, drivers, vehicles }) {
  const [open, setOpen] = useState(false);
  const [driverId, setDriverId] = useState(shipment.assignedDriverId || "none");
  const [vehicleId, setVehicleId] = useState(shipment.assignedVehicleId || "none");
  const [error, setError] = useState("");

  const mutation = useApiMutation(assignShipment, {
    invalidate: [["shipment", shipment.id], ["shipments"], ["dashboard"]],
    onDone: () => setOpen(false),
  });

  const submit = () => {
    setError("");
    mutation.mutate(
      {
        shipmentId: shipment.id,
        driverId: driverId === "none" ? null : driverId,
        vehicleId: vehicleId === "none" ? null : vehicleId,
      },
      { onError: (err) => setError(err?.message || "Could not assign.") }
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm"><UserPlus className="mr-1.5 h-3.5 w-3.5" /> Assign</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign {shipment.shipmentId}</DialogTitle>
          <DialogDescription>Choose the driver and vehicle for this route.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Driver</Label>
            <Select value={driverId} onValueChange={setDriverId}>
              <SelectTrigger><SelectValue placeholder="Choose driver" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Unassigned</SelectItem>
                {drivers.map((driver) => <SelectItem key={driver.id} value={driver.id}>{driver.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Vehicle</Label>
            <Select value={vehicleId} onValueChange={setVehicleId}>
              <SelectTrigger><SelectValue placeholder="Choose vehicle" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No vehicle</SelectItem>
                {vehicles.map((vehicle) => (
                  <SelectItem key={vehicle.id} value={vehicle.id}>{vehicle.registrationNumber}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">{error}</p> : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null} Save assignment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}