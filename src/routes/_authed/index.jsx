import { createFileRoute, Link } from "@tanstack/react-router";
import { Package, Loader2, FlaskConical, Plus } from "lucide-react";
import DashboardView from "@/components/dashboard/DashboardView";
import { EmptyState } from "@/components/common/EmptyState";
import { useApiQuery, useApiMutation } from "@/lib/api-hooks";
import { getDashboard, seedDemoData } from "@/lib/server-fns";
import { useSession } from "@/lib/SessionContext";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/")({
  head: () => ({ meta: [{ title: "Operations overview — LoadSaathi AI" }] }),
  component: OverviewPage,
});

function OverviewPage() {
  const { session, refresh } = useSession();
  const enabled = Boolean(session?.organization);
  const { data, isLoading } = useApiQuery(["dashboard", session?.actor?.isDemo], getDashboard, undefined, { enabled });

  const seed = useApiMutation(seedDemoData, {
    invalidate: [["dashboard"], ["shipments"], ["drivers"], ["vehicles"]],
    onDone: async () => {
      await refresh();
    },
  });

  if (isLoading || !session) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-accent" />
      </div>
    );
  }

  if (!data?.hasData) {
    return (
      <div className="space-y-5">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-accent">Operations</p>
          <h1 className="mt-1 font-display text-[24px] font-bold tracking-tight">Your workspace is ready</h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Add your first shipment, or load a demonstration dataset to explore the platform.
          </p>
        </div>
        <EmptyState
          icon={Package}
          title="No operational data yet"
          description="Every metric on this dashboard is calculated from your own records. Load the demo dataset to see a full district delivery network, or start with a real shipment."
        >
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button asChild>
              <Link to="/shipments">
                <Plus className="mr-1.5 h-4 w-4" /> Create a shipment
              </Link>
            </Button>
            <Button variant="outline" onClick={() => seed.mutate({})} disabled={seed.isPending}>
              {seed.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <FlaskConical className="mr-1.5 h-4 w-4" />}
              Load demo data
            </Button>
          </div>
        </EmptyState>
      </div>
    );
  }

  return <DashboardView data={data} />;
}