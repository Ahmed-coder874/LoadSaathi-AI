import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function ShipmentTrendChart({ data }) {
  return (
    <div className="h-[228px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2E6BFF" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#2E6BFF" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#EDF1F7" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#7A8699" }} axisLine={false} tickLine={false} dy={6} />
          <YAxis tick={{ fontSize: 11, fill: "#7A8699" }} axisLine={false} tickLine={false} width={44} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #E3E9F2",
              fontSize: 12,
              boxShadow: "0 8px 24px rgba(10,26,51,0.08)",
            }}
            labelStyle={{ fontWeight: 600, color: "#0B1B33" }}
          />
          <Area
            type="monotone"
            dataKey="shipments"
            name="Booked"
            stroke="#2E6BFF"
            strokeWidth={2.4}
            fill="url(#trendFill)"
            activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
          />
          <Area
            type="monotone"
            dataKey="delivered"
            name="Delivered"
            stroke="#10B981"
            strokeWidth={2}
            fillOpacity={0}
            strokeDasharray="4 4"
            activeDot={{ r: 3 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}