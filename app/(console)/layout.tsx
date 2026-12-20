import { Shell } from "@/components/console/shell"
import { summary } from "@/lib/platform/data"

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return <Shell blockedCount={summary.blocked + summary.degraded}>{children}</Shell>
}
