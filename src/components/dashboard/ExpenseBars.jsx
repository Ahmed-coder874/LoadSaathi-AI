import { formatPaise } from "@/lib/format";

export default function ExpenseBars({ items }) {
  const max = Math.max(...items.map((item) => item.amountPaise), 1);
  const total = items.reduce((sum, item) => sum + item.amountPaise, 0);

  return (
    <div className="space-y-3.5">
      {items.map((item) => (
        <div key={item.label}>
          <div className="mb-1.5 flex items-baseline justify-between text-[12px]">
            <span className="font-medium capitalize text-foreground">{item.label}</span>
            <span className="tabular-nums text-muted-foreground">{formatPaise(item.amountPaise)}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent to-sky-400"
              style={{ width: `${Math.max(4, (item.amountPaise / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
      <div className="flex items-baseline justify-between border-t border-border pt-3 text-[12px]">
        <span className="text-muted-foreground">Total logged</span>
        <span className="font-semibold tabular-nums text-foreground">{formatPaise(total)}</span>
      </div>
    </div>
  );
}