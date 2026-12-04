import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, FlaskConical, Loader2, Trash2, UserPlus, Users } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { Panel } from "@/components/common/Panel";
import { useApiMutation, useApiQuery } from "@/lib/api-hooks";
import { addMember, clearDemoData, listMembers, seedDemoData, setLanguage, updateMemberRole, updateOrg } from "@/lib/server-fns";
import { useSession } from "@/lib/SessionContext";
import { ROLE_LABELS, ROLE_OPTIONS } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/settings/")({
  head: () => ({ meta: [{ title: "Settings — LoadSaathi AI" }] }),
  component: SettingsPage,
});

function AddMemberDialog() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ email: "", role: "manager" });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const mutation = useApiMutation(addMember, {
    invalidate: [["members"]],
    onDone: (result) => setMessage(result?.message || "Member added."),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><UserPlus className="mr-1.5 h-3.5 w-3.5" /> Add member</Button></DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add a team member</DialogTitle>
          <DialogDescription>They need a LoadSaathi account. If they do not have one yet, an invitation is sent.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            setError("");
            setMessage("");
            mutation.mutate(form, { onError: (err) => setError(err?.message || "Could not add the member.") });
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="member-email">Email</Label>
            <Input id="member-email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="name@business.in" />
          </div>
          <div className="space-y-1.5">
            <Label>Role</Label>
            <Select value={form.role} onValueChange={(value) => setForm({ ...form, role: value })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {ROLE_OPTIONS.map((role) => <SelectItem key={role.value} value={role.value}>{role.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">{error}</p> : null}
          {message ? <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12.5px] text-emerald-700">{message}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Close</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null} Add member
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SettingsPage() {
  const { session, refresh } = useSession();
  const canAdmin = session?.actor?.canAdmin;
  const [form, setForm] = useState({
    name: session?.organization?.name || "",
    address: session?.organization?.address || "",
    contactNumber: session?.organization?.contactNumber || "",
    organizationCode: session?.organization?.organizationCode || "",
  });
  const [saved, setSaved] = useState(false);

  const memberList = useApiQuery(["members"], listMembers, undefined, { enabled: Boolean(session?.organization) });

  const orgMutation = useApiMutation(updateOrg, {
    onDone: async () => {
      setSaved(true);
      await refresh();
    },
  });
  const roleMutation = useApiMutation(updateMemberRole, { invalidate: [["members"]] });
  const languageMutation = useApiMutation(setLanguage, {});
  const seed = useApiMutation(seedDemoData, { invalidate: [["dashboard"], ["shipments"], ["drivers"], ["vehicles"], ["expenses"], ["cash"], ["issues"], ["audit"]] });
  const clear = useApiMutation(clearDemoData, { invalidate: [["dashboard"], ["shipments"], ["drivers"], ["vehicles"], ["expenses"], ["cash"], ["issues"], ["audit"]] });

  return (
    <div className="space-y-4">
      <PageHeader title="Settings" description="Organisation profile, team roles, language and demo data." />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Organisation profile" subtitle="Shown across the platform and on documents" className="lg:col-span-2">
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              setSaved(false);
              orgMutation.mutate(form);
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="org-name">Business name</Label>
                <Input id="org-name" value={form.name} disabled={!canAdmin} onChange={(event) => setForm({ ...form, name: event.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="org-code">Organisation code</Label>
                <Input id="org-code" value={form.organizationCode} disabled={!canAdmin} onChange={(event) => setForm({ ...form, organizationCode: event.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="org-address">Address</Label>
              <Input id="org-address" value={form.address} disabled={!canAdmin} onChange={(event) => setForm({ ...form, address: event.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="org-contact">Contact number</Label>
              <Input id="org-contact" value={form.contactNumber} disabled={!canAdmin} onChange={(event) => setForm({ ...form, contactNumber: event.target.value })} />
            </div>
            {canAdmin ? (
              <div className="flex items-center gap-3">
                <Button type="submit" disabled={orgMutation.isPending}>
                  {orgMutation.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null} Save profile
                </Button>
                {saved ? <span className="text-[12px] text-emerald-600">Saved</span> : null}
              </div>
            ) : (
              <p className="text-[12px] text-muted-foreground">Only organisation admins can edit these details.</p>
            )}
          </form>
        </Panel>

        <Panel title="Preferences" subtitle="Language and demo data">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Assistant language</Label>
              <Select defaultValue={session?.actor?.preferredLanguage || "en"} onValueChange={(value) => languageMutation.mutate({ language: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="hi">हिन्दी (Hindi)</SelectItem>
                  <SelectItem value="kn">ಕನ್ನಡ (Kannada)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
              <p className="flex items-center gap-1.5 text-[12px] font-semibold text-amber-800">
                <FlaskConical className="h-3.5 w-3.5" /> Demo dataset
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-amber-800/80">
                Demo records are tagged and never mixed into real organisation data. Toggle “Demo data” in the header to view them.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={seed.isPending} onClick={() => seed.mutate({})}>
                  {seed.isPending ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <FlaskConical className="mr-1.5 h-3.5 w-3.5" />} Load demo data
                </Button>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="sm" variant="ghost" disabled={clear.isPending}><Trash2 className="mr-1.5 h-3.5 w-3.5" /> Clear demo</Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                      <DialogTitle>Clear demo data?</DialogTitle>
                      <DialogDescription>All demo shipments, drivers, vehicles, expenses and cash entries will be removed. Real records are untouched.</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => clear.mutate({})}>Yes, clear demo data</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </div>
        </Panel>
      </div>

      <Panel
        title="Team members"
        subtitle="Roles decide what each person can see and change"
        action={canAdmin ? <AddMemberDialog /> : null}
      >
        {memberList.isLoading ? (
          <div className="grid place-items-center py-8"><Loader2 className="h-5 w-5 animate-spin text-accent" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead>
                <tr className="text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                  <th className="pb-2 font-medium">Member</th>
                  <th className="pb-2 font-medium">Email</th>
                  <th className="pb-2 font-medium">Role</th>
                </tr>
              </thead>
              <tbody>
                {(memberList.data || []).map((member) => (
                  <tr key={member.id} className="border-t border-border/70 text-[12.5px]">
                    <td className="py-2.5 font-medium">{member.full_name || "Member"}</td>
                    <td className="py-2.5 text-muted-foreground">{member.email}</td>
                    <td className="py-2.5">
                      {canAdmin ? (
                        <Select value={member.orgRole} onValueChange={(value) => roleMutation.mutate({ userId: member.id, role: value })}>
                          <SelectTrigger className="h-8 w-[190px] text-[12px]"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {ROLE_OPTIONS.map((role) => <SelectItem key={role.value} value={role.value}>{role.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className="text-muted-foreground">{ROLE_LABELS[member.orgRole] || member.orgRole}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-4 grid gap-2 border-t border-border pt-4 text-[11.5px] text-muted-foreground sm:grid-cols-2">
          <p><strong className="text-foreground">Organisation admin:</strong> full access, including users and settings.</p>
          <p><strong className="text-foreground">Logistics manager:</strong> shipments, fleet, expenses and reconciliation.</p>
          <p><strong className="text-foreground">Driver:</strong> own assigned shipments, expenses, cash and vehicle issues.</p>
          <p><strong className="text-foreground">Auditor:</strong> read-only across operations and finance.</p>
        </div>
      </Panel>
    </div>
  );
}