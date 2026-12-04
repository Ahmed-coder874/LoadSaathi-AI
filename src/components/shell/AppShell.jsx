import { useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { LogOut, Menu, X, Mic, Building2, FlaskConical } from "lucide-react";
import { SidebarNav } from "@/components/shell/SidebarNav";
import { useAuth } from "@/lib/AuthContext";
import { useSession } from "@/lib/SessionContext";
import { ROLE_LABELS } from "@/lib/roles";
import { DemoModeToggle } from "@/components/shell/DemoModeToggle";
import { useQueryClient } from "@tanstack/react-query";

export default function AppShell({ children }) {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { session, isLoading } = useSession();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const queryClient = useQueryClient();

  useEffect(() => {
    if (isLoading || !session) return;
    if (session.needsOnboarding && pathname !== "/onboarding") {
      navigate({ to: "/onboarding" });
    }
    if (!session.needsOnboarding && pathname === "/onboarding") {
      navigate({ to: "/" });
    }
  }, [isLoading, session, pathname, navigate]);

  const organizationName = session?.organization?.name;
  const roleLabel = session?.actor?.role ? ROLE_LABELS[session.actor.role] : null;

  const handleDemoChange = () => {
    queryClient.invalidateQueries();
  };

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col bg-gradient-to-b from-[#0A1A32] to-[#05101F] lg:flex">
        <div className="flex items-center gap-2.5 px-6 pb-6 pt-6">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-accent to-sky-400 font-display text-[12px] font-extrabold text-white shadow-lg shadow-accent/30">
            LS
          </span>
          <span className="font-display text-[15px] font-bold tracking-tight text-white">
            LoadSaathi <span className="text-accent">AI</span>
          </span>
        </div>
        <div className="flex-1 overflow-y-auto px-3">
          <SidebarNav />
        </div>
        <div className="border-t border-white/10 px-4 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-semibold text-white">
              {(user?.full_name || user?.email || "U").slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-white">{user?.full_name || "Signed in"}</p>
              <p className="truncate text-[11px] text-slate-400">{roleLabel || user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-[13px] text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open navigation"
          className="grid h-9 w-9 place-items-center rounded-lg border border-border"
        >
          <Menu className="h-4 w-4" />
        </button>
        <span className="font-display text-[15px] font-bold tracking-tight">
          LoadSaathi <span className="text-accent">AI</span>
        </span>
        {session?.actor?.isDemo ? (
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
            <FlaskConical className="h-3 w-3" /> Demo
          </span>
        ) : null}
      </header>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[280px] flex-col bg-[#08162C] p-4">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-[15px] font-bold text-white">
                LoadSaathi <span className="text-accent">AI</span>
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close navigation"
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <SidebarNav onNavigate={() => setOpen(false)} />
            </div>
            <button
              type="button"
              onClick={() => logout()}
              className="mt-4 flex items-center gap-2 rounded-lg px-2 py-2 text-[13px] text-slate-400 hover:text-white"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      ) : null}

      <div className="lg:pl-[264px]">
        <div className="hidden items-center justify-between border-b border-border bg-white/70 px-8 py-3 backdrop-blur lg:flex">
          <div className="flex items-center gap-2 text-[13px]">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium text-foreground">{organizationName || "Your organisation"}</span>
            {session?.actor?.isDemo ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                <FlaskConical className="h-3 w-3" /> Demo data
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-3">
            <DemoModeToggle onChange={handleDemoChange} />
            <Link
              to="/assistant"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1.5 text-[12px] font-medium transition-colors hover:border-accent/40 hover:text-accent"
            >
              <Mic className="h-3.5 w-3.5 text-accent" /> Voice assistant
            </Link>
          </div>
        </div>
        <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 pt-5 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </div>
    </div>
  );
}