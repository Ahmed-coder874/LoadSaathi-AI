import { useApiMutation } from "@/lib/api-hooks";
import { setDemoMode } from "@/lib/server-fns";
import { useSession } from "@/lib/SessionContext";
import { Switch } from "@/components/ui/switch";

export function DemoModeToggle({ onChange }) {
  const { session, refresh } = useSession();
  const isDemo = Boolean(session?.actor?.isDemo);

  const mutation = useApiMutation(setDemoMode, {
    onDone: async () => {
      await refresh();
      if (onChange) onChange();
    },
  });

  return (
    <label className="flex cursor-pointer items-center gap-2 text-[12px] text-muted-foreground">
      <Switch
        checked={isDemo}
        disabled={mutation.isPending}
        onCheckedChange={(checked) => mutation.mutate({ enabled: checked })}
        aria-label="Toggle demo data"
      />
      <span className={isDemo ? "font-medium text-amber-700" : ""}>Demo data</span>
    </label>
  );
}