import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

export default function StatusDonut({ items }) {
  const total = items.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative h-[150px] w-[150px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={items} dataKey="value" nameKey="label" innerRadius={48} outerRadius={70} paddingAngle={2} strokeWidth={0}>
              {items.map((item) => (
                <Cell key={item.label} fill={item.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ borderRadius: 10, border: "1px solid #E3E9F2", fontSize: 12 }}
              formatter={(value, name) => [`${value} shipments`, name]}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-[20px] font-bold leading-none">{total}</span>
          <span className="mt-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">total</span>
        </div>
      </div>
      <ul className="grid w-full grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-1">
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-2 text-[12px]">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
            <span className="truncate text-muted-foreground">{item.label}</span>
            <span className="ml-auto font-medium text-foreground">{item.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}