import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Truck,
  Users,
  Receipt,
  Banknote,
  Wrench,
  Mic,
  BarChart3,
  ShieldCheck,
  Settings,
  Car,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/shipments", label: "Shipments", icon: Truck },
  { to: "/drivers", label: "Drivers", icon: Users },
  { to: "/vehicles", label: "Vehicles", icon: Car },
  { to: "/expenses", label: "Expenses", icon: Receipt },
  { to: "/cash", label: "Cash collection", icon: Banknote },
  { to: "/issues", label: "Vehicle issues", icon: Wrench },
  { to: "/assistant", label: "Voice assistant", icon: Mic, accent: true },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/audit", label: "Audit trail", icon: ShieldCheck },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function SidebarNav({ onNavigate }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <nav className="space-y-1">
      {NAV.map((item) => {
        const Icon = item.icon;
        const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={cn(
              "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors",
              active ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
            )}
          >
            {active ? <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-accent" /> : null}
            <Icon className={cn("h-[17px] w-[17px] shrink-0", active ? "text-accent" : "text-slate-500")} />
            <span className="truncate">{item.label}</span>
            {item.accent ? (
              <span className="ml-auto rounded-full bg-accent/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-accent">
                AI
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}