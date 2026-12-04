import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Building2, Loader2 } from "lucide-react";
import { useApiMutation } from "@/lib/api-hooks";
import { createOrg } from "@/lib/server-fns";
import { useSession } from "@/lib/SessionContext";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/onboarding")({
  head: () => ({ meta: [{ title: "Set up your organisation — LoadSaathi AI" }] }),
  component: OnboardingPage,
});

function OnboardingPage() {
  const { session, isLoading, refresh } = useSession();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", address: "", contactNumber: "" });
  const [error, setError] = useState("");

  const mutation = useApiMutation(createOrg, {
    onDone: async () => {
      await refresh();
      navigate({ to: "/" });
    },
  });

  if (isLoading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-accent" />
      </div>
    );
  }

  if (!session?.needsOnboarding) return null;

  const submit = (event) => {
    event.preventDefault();
    setError("");
    if (form.name.trim().length < 2) {
      setError("Enter your business name.");
      return;
    }
    mutation.mutate(
      { name: form.name.trim(), address: form.address.trim(), contactNumber: form.contactNumber.trim() },
      { onError: (err) => setError(err?.message || "Could not create the organisation.") }
    );
  };

  return (
    <div className="mx-auto max-w-xl">
      <div className="rounded-2xl border border-border bg-white p-6 shadow-sm sm:p-8">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent/10 text-accent">
          <Building2 className="h-5 w-5" />
        </span>
        <h1 className="mt-4 font-display text-[22px] font-bold tracking-tight">Set up your delivery business</h1>
        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
          This creates your organisation workspace. Every shipment, driver, vehicle and rupee you record stays inside it.
          You will be the organisation admin.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="org-name">Business name</Label>
            <Input
              id="org-name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="e.g. Sampark Local Delivery"
              maxLength={80}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="org-address">Operating address</Label>
            <Input
              id="org-address"
              value={form.address}
              onChange={(event) => setForm({ ...form, address: event.target.value })}
              placeholder="Hubballi, Karnataka"
              maxLength={240}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="org-phone">Contact number</Label>
            <Input
              id="org-phone"
              value={form.contactNumber}
              onChange={(event) => setForm({ ...form, contactNumber: event.target.value })}
              placeholder="98450 12345"
              maxLength={30}
            />
          </div>

          {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">{error}</p> : null}

          <Button type="submit" disabled={mutation.isPending} className="w-full">
            {mutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Create organisation
          </Button>
        </form>
      </div>
      <p className="mt-4 text-center text-[11.5px] text-muted-foreground">
        Drivers, managers and auditors join later from Settings with their own accounts.
      </p>
    </div>
  );
}