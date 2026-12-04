import { StatusPill } from "@/components/shell/StatusPill";

export default function FleetPanel({ vehicles, utilisationPct }) {
  const pct = Math.round(utilisationPct || 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <div
          className="relative grid h-[124px] w-[124px] shrink-0 place-items-center rounded-full"
          style={{ background: `conic-gradient(#2E6BFF ${pct}%, #E8EDF5 0)` }}
        >
          <div className="grid h-[98px] w-[98px] place-items-center rounded-full bg-white">
            <div className="text-center">
              <p className="font-display text-[22px] font-bold leading-none text-foreground">{pct}%</p>
              <p className="mt-1 text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">in use</p>
            </div>
          </div>
        </div>
        <div className="min-w-0 space-y-1">
          <p className="text-[12.5px] font-medium text-foreground">Fleet utilisation</p>
          <p className="text-[11.5px] leading-relaxed text-muted-foreground">
            Share of your vehicles currently assigned to a live route or under maintenance.
          </p>
        </div>
      </div>

      <ul className="divide-y divide-border">
        {vehicles.slice(0, 4).map((vehicle) => (
          <li key={vehicle.id} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-medium text-foreground">{vehicle.registrationNumber}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {vehicle.vehicleType}
                {vehicle.driverName ? ` · ${vehicle.driverName}` : " · unassigned"}
              </p>
            </div>
            <StatusPill value={vehicle.status} />
          </li>
        ))}
        {vehicles.length === 0 ? (
          <li className="py-3 text-[12px] text-muted-foreground">No vehicles added yet.</li>
        ) : null}
      </ul>
    </div>
  );
}