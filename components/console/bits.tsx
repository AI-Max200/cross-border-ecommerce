import { cn } from "@/lib/utils"
import { STATE_LABEL, type QualityState } from "@/lib/platform/data"

const stateStyle: Record<QualityState, string> = {
  READY: "bg-success/10 text-success",
  DEGRADED: "bg-warning/20 text-[oklch(0.45_0.1_70)]",
  BLOCKED: "bg-destructive/10 text-destructive",
}

export function StateBadge({ state, className }: { state: QualityState; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium",
        stateStyle[state],
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {STATE_LABEL[state]}
    </span>
  )
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description: string
  actions?: React.ReactNode
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3 border-b bg-card px-4 py-4 sm:px-6">
      <div className="min-w-0">
        <h1 className="text-lg font-semibold tracking-tight text-balance">{title}</h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>
      </div>
      <div className="flex items-center gap-2">
        <span className="rounded-md border bg-secondary px-2 py-1 text-xs text-muted-foreground">DEMO 合成数据</span>
        {actions}
      </div>
    </header>
  )
}

export function Stat({
  label,
  value,
  hint,
  tone,
}: {
  label: string
  value: React.ReactNode
  hint?: string
  tone?: "default" | "danger" | "warning" | "success"
}) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1.5 text-2xl font-semibold tabular-nums tracking-tight",
          tone === "danger" && "text-destructive",
          tone === "success" && "text-success",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

export function Section({
  title,
  description,
  children,
  className,
}: {
  title: string
  description?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn("rounded-lg border bg-card", className)}>
      <div className="border-b px-4 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  )
}
