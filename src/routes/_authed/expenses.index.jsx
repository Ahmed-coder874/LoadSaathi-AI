import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Plus, Receipt } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { StatusPill } from "@/components/shell/StatusPill";
import { EmptyState } from "@/components/common/EmptyState";
import { Panel } from "@/components/common/Panel";
import { useApiMutation, useApiQuery } from "@/lib/api-hooks";
import { listDrivers, listExpenses } from "@/lib/server-data";
import { createExpense, reconcileEntry } from "@/lib/server-actions";
import { useSession } from "@/lib/SessionContext";
import { EXPENSE_CATEGORIES } from "@/lib/roles";
import { formatDate, formatPaise, rupeesToPaise, titleCase } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/expenses/")({
  head: () => ({ meta: [{ title: "Expenses — LoadSaathi AI" }] }),
  component: ExpensesPage,
});

function NewExpenseDialog({ isDriver }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ category: "fuel", amount: "", description: "", expenseDate: new Date().toISOString().slice(0, 10), driverId: "none" });
  const [error, setError] = useState("");
  const drivers = useApiQuery(["drivers"], listDrivers, undefined, { enabled: open && !isDriver });
  const mutation = useApiMutation(createExpense, {
    invalidate: [["expenses"], ["dashboard"], ["analytics"], ["audit"]],
    onDone: () => {
      setOpen(false);
      setForm({ category: "fuel", amount: "", description: "", expenseDate: new Date().toISOString().slice(0, 10), driverId: "none" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="mr-1.5 h-4 w-4" /> Log expense</Button></DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Log an expense</DialogTitle></DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            setError("");
            const amountPaise = rupeesToPaise(form.amount);
            if (!amountPaise || amountPaise <= 0) return setError("Enter a valid amount in rupees.");
            mutation.mutate(
              {
                category: form.category,
                amountPaise,
                description: form.description,
                expenseDate: form.expenseDate,
                driverId: isDriver || form.driverId === "none" ? null : form.driverId,
              },
              { onError: (err) => setError(err?.message || "Could not log the expense.") }
            );
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={form.category} onValueChange={(value) => setForm({ ...form, category: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EXPENSE_CATEGORIES.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="amount">Amount (₹)</Label>
              <Input id="amount" inputMode="decimal" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="2500" />
            </div>
          </div>
          {!isDriver ? (
            <div className="space-y-1.5">
              <Label>Driver</Label>
              <Select value={form.driverId} onValueChange={(value) => setForm({ ...form, driverId: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Office / unassigned</SelectItem>
                  {(drivers.data || []).map((driver) => <SelectItem key={driver.id} value={driver.id}>{driver.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="expense-date">Date</Label>
            <Input id="expense-date" type="date" value={form.expenseDate} onChange={(event) => setForm({ ...form, expenseDate: event.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" rows={2} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Diesel for Hubballi to Gadag route" maxLength={400} />
          </div>
          {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null} Save expense
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ExpensesPage() {
  const { session } = useSession();
  const role = session?.actor?.role;
  const isDriver = role === "driver";
  const canReconcile = session?.actor?.canManage;
  const canLog = isDriver || canReconcile;

  const { data, isLoading } = useApiQuery(["expenses", session?.actor?.isDemo], listExpenses, undefined, {
    enabled: Boolean(session?.organization),
  });
  const reconcile = useApiMutation(reconcileEntry, { invalidate: [["expenses"], ["dashboard"], ["audit"], ["analytics"]] });

  const items = data?.items || [];
  const totals = data?.totals || { all: 0, pending: 0 };

  return (
    <div>
      <PageHeader title="Expenses" description="Fuel, tolls and maintenance submitted by drivers, reconciled by managers.">
        {canLog ? <NewExpenseDialog isDriver={isDriver} /> : null}
      </PageHeader>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Panel className="sm:col-span-1"><p className="text-[12px] text-muted-foreground">Total logged</p><p className="mt-2 font-display text-[22px] font-bold">{formatPaise(totals.all)}</p></Panel>
        <Panel className="sm:col-span-1"><p className="text-[12px] text-muted-foreground">Awaiting reconciliation</p><p className="mt-2 font-display text-[22px] font-bold text-amber-600">{formatPaise(totals.pending)}</p></Panel>
        <Panel className="sm:col-span-1"><p className="text-[12px] text-muted-foreground">Entries</p><p className="mt-2 font-display text-[22px] font-bold">{items.length}</p></Panel>
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-20"><Loader2 className="h-6 w-6 animate-spin text-accent" /></div>
      ) : items.length === 0 ? (
        <EmptyState icon={Receipt} title="No expenses logged" description={isDriver ? "Submit your fuel, toll and food expenses here." : "Driver expenses will appear here for reconciliation."}>
          {canLog ? <NewExpenseDialog isDriver={isDriver} /> : null}
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border/80 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Driver</th>
                  <th className="px-4 py-3 font-medium">Vehicle</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  {canReconcile ? <th className="px-4 py-3 font-medium text-right">Action</th> : null}
                </tr>
              </thead>
              <tbody>
                {items.map((expense) => (
                  <tr key={expense.id} className="border-b border-border/70 last:border-0">
                    <td className="px-4 py-3 text-[12px] text-muted-foreground">{formatDate(expense.expenseDate)}</td>
                    <td className="px-4 py-3">
                      <p className="text-[12.5px] font-medium">{titleCase(expense.category)}</p>
                      <p className="max-w-[240px] truncate text-[11px] text-muted-foreground">{expense.description || "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-[12px] text-muted-foreground">{expense.driverName}</td>
                    <td className="px-4 py-3 text-[12px] text-muted-foreground">{expense.vehicleNumber}</td>
                    <td className="px-4 py-3 text-[12.5px] font-semibold tabular-nums">{formatPaise(expense.amountPaise)}</td>
                    <td className="px-4 py-3"><StatusPill value={expense.reconciliationStatus} /></td>
                    {canReconcile ? (
                      <td className="px-4 py-3 text-right">
                        {expense.reconciliationStatus === "pending" ? (
                          <div className="flex justify-end gap-1.5">
                            <Button size="sm" variant="outline" disabled={reconcile.isPending} onClick={() => reconcile.mutate({ entity: "Expense", id: expense.id, decision: "reconcile" })}>
                              Reconcile
                            </Button>
                            <Button size="sm" variant="ghost" disabled={reconcile.isPending} onClick={() => reconcile.mutate({ entity: "Expense", id: expense.id, decision: "dispute" })}>
                              Dispute
                            </Button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-muted-foreground">Processed</span>
                        )}
                      </td>
                    ) : null}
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