import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Search, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { useApiQuery } from "@/lib/api-hooks";
import { listAuditLogs } from "@/lib/server-data";
import { useSession } from "@/lib/SessionContext";
import { formatDateTime } from "@/lib/format";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authed/audit/")({
  head: () => ({ meta: [{ title: "Audit trail — LoadSaathi AI" }] }),
  component: AuditPage,
});

function AuditPage() {
  const { session } = useSession();
  const [search, setSearch] = useState("");
  const { data, isLoading } = useApiQuery(["audit", session?.actor?.isDemo], listAuditLogs, undefined, {
    enabled: Boolean(session?.organization),
  });

  const logs = (data || []).filter((entry) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return [entry.description, entry.actorName, entry.entityType, entry.action].some((value) =>
      String(value || "").toLowerCase().includes(term)
    );
  });

  return (
    <div>
      <PageHeader title="Audit trail" description="Append-only record of every operational and financial change.">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search actor or action" className="w-[240px] pl-9" aria-label="Search audit trail" />
        </div>
      </PageHeader>

      {isLoading ? (
        <div className="grid place-items-center py-20"><Loader2 className="h-6 w-6 animate-spin text-accent" /></div>
      ) : logs.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No audit entries yet" description="Shipment updates, expense submissions and reconciliations are recorded here automatically." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border/80 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                  <th className="px-4 py-3 font-medium">When</th>
                  <th className="px-4 py-3 font-medium">Actor</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                  <th className="px-4 py-3 font-medium">Entity</th>
                  <th className="px-4 py-3 font-medium">Detail</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((entry) => (
                  <tr key={entry.id} className="border-b border-border/70 last:border-0">
                    <td className="whitespace-nowrap px-4 py-3 text-[11.5px] text-muted-foreground">{formatDateTime(entry.timestamp)}</td>
                    <td className="px-4 py-3 text-[12px]">
                      <p className="font-medium text-foreground">{entry.actorName || "System"}</p>
                      <p className="text-[10.5px] capitalize text-muted-foreground">{String(entry.actorRole || "").replace(/_/g, " ")}</p>
                    </td>
                    <td className="px-4 py-3 text-[11.5px]">
                      <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${entry.source === "assistant" ? "bg-violet-50 text-violet-700" : "bg-slate-100 text-slate-600"}`}>
                        {entry.source === "assistant" ? "Assistant" : "Manual"}
                      </span>
                      <p className="mt-1 font-mono text-[10px] text-muted-foreground">{entry.action}</p>
                    </td>
                    <td className="px-4 py-3 text-[11.5px] text-muted-foreground">{entry.entityType || "—"}</td>
                    <td className="px-4 py-3 text-[12px] text-foreground">{entry.description}</td>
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