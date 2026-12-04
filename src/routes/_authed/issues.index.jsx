import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Plus, Wrench } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { StatusPill } from "@/components/shell/StatusPill";
import { EmptyState } from "@/components/common/EmptyState";
import { Panel } from "@/components/common/Panel";
import { useApiMutation, useApiQuery } from "@/lib/api-hooks";
import { listIssues, listVehicles } from "@/lib/server-data";
import { createIssue, updateIssue } from "@/lib/server-actions";
import { useSession } from "@/lib/SessionContext";
import { ISSUE_TYPES } from "@/lib/roles";
import { formatDateTime, titleCase } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/issues/")({
  head: () => ({ meta: [{ title: "Vehicle issues — LoadSaathi AI" }] }),
  component: IssuesPage,
});

function ReportIssueDialog() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ vehicleId: "", issueType: "breakdown", severity: "medium", description: "" });
  const [error, setError] = useState("");
  const vehicles = useApiQuery(["vehicles"], listVehicles, undefined, { enabled: open });
  const mutation = useApiMutation(createIssue, {
    invalidate: [["issues"], ["vehicles"], ["dashboard"], ["audit"]],
    onDone: () => {
      setOpen(false);
      setForm({ vehicleId: "", issueType: "breakdown", severity: "medium", description: "" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="mr-1.5 h-4 w-4" /> Report issue</Button></DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Report a vehicle issue</DialogTitle></DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            setError("");
            if (!form.vehicleId) return setError("Choose the vehicle.");
            mutation.mutate(form, { onError: (err) => setError(err?.message || "Could not report the issue.") });
          }}
        >
          <div className="space-y-1.5">
            <Label>Vehicle</Label>
            <Select value={form.vehicleId} onValueChange={(value) => setForm({ ...form, vehicleId: value })}>
              <SelectTrigger><SelectValue placeholder="Choose vehicle" /></SelectTrigger>
              <SelectContent>
                {(vehicles.data || []).map((vehicle) => (
                  <SelectItem key={vehicle.id} value={vehicle.id}>{vehicle.registrationNumber}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Issue type</Label>
              <Select value={form.issueType} onValueChange={(value) => setForm({ ...form, issueType: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ISSUE_TYPES.map((type) => <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Severity</Label>
              <Select value={form.severity} onValueChange={(value) => setForm({ ...form, severity: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="issue-desc">What happened?</Label>
            <Textarea id="issue-desc" rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Rear tyre punctured near Navalgund" maxLength={500} />
          </div>
          {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null} Report
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function IssuesPage() {
  const { session } = useSession();
  const canManage = Boolean(session?.actor?.canManage);
  const [severity, setSeverity] = useState("all");

  const { data, isLoading } = useApiQuery(["issues", session?.actor?.isDemo], listIssues, undefined, {
    enabled: Boolean(session?.organization),
  });
  const mutation = useApiMutation(updateIssue, { invalidate: [["issues"], ["vehicles"], ["dashboard"], ["audit"]] });

  const issues = (data || []).filter((issue) => (severity === "all" ? true : issue.severity === severity));

  return (
    <div>
      <PageHeader title="Vehicle issues" description="Breakdowns, tyre trouble and maintenance requests raised by drivers.">
        <Select value={severity} onValueChange={setSeverity}>
          <SelectTrigger className="w-[170px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All severities</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
        <ReportIssueDialog />
      </PageHeader>

      {isLoading ? (
        <div className="grid place-items-center py-20"><Loader2 className="h-6 w-6 animate-spin text-accent" /></div>
      ) : issues.length === 0 ? (
        <EmptyState icon={Wrench} title="No issues reported" description="When a driver reports a breakdown or tyre problem it appears here." />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {issues.map((issue) => (
            <Panel key={issue.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-[14px] font-semibold">{titleCase(issue.issueType)} · {issue.vehicleNumber}</p>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                    {issue.driverName} · {formatDateTime(issue.reportedAt)}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusPill value={issue.severity} />
                  <StatusPill value={issue.status} />
                </div>
              </div>
              <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">{issue.description}</p>
              {issue.followUpNotes ? (
                <p className="mt-2 rounded-lg bg-muted/60 px-3 py-2 text-[11.5px] text-muted-foreground">{issue.followUpNotes}</p>
              ) : null}
              {canManage ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Select value={issue.status} onValueChange={(value) => mutation.mutate({ id: issue.id, status: value })}>
                    <SelectTrigger className="h-8 w-[150px] text-[12px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="reported">Reported</SelectItem>
                      <SelectItem value="in_repair">In repair</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              ) : null}
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}