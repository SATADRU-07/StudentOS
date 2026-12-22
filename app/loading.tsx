import { AppShell } from "@/components/layout/app-shell";
import { LoadingSkeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <AppShell>
      <LoadingSkeleton cards={6} />
    </AppShell>
  );
}
