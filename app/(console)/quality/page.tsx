import { PageHeader, Section, Stat, StateBadge } from "@/components/console/bits"
import { analyses, gateRules, MAPPING_LABEL, products, REASON_LABELS, summary } from "@/lib/platform/data"

export default function QualityPage() {
  const issues = analyses.filter((a) => a.reasonCodes.length > 0)
  return (
    <main>
      <PageHeader
        title="数据质量"
        description="解释每个 SKU 为什么可以或不能进入补货计算。门禁只报告问题，不会替换、补齐或编造源数据。"
      />
      <div className="flex flex-col gap-4 p-4 sm:p-6">
        <div className="grid grid-cols-3 gap-3">
          <Stat label="可用" value={summary.ready} tone="success" />
          <Stat label="降级" value={summary.degraded} hint="可计算，需人工复核" />
          <Stat label="阻断" value={summary.blocked} tone="danger" hint="不生成建议" />
        </div>

        <Section title="门禁规则" description="规则版本 demo-policy-v6">
          <ul className="divide-y">
            {gateRules.map((r) => (
              <li key={r.code} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div>
                  <p className="text-sm">{r.rule}</p>
                  <p className="font-mono text-xs text-muted-foreground">{r.code}</p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${r.effect === "阻断" ? "bg-destructive/10 text-destructive" : "bg-warning/20 text-[oklch(0.45_0.1_70)]"}`}
                >
                  {r.effect}
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="问题明细" description="按 SKU 展示触发的门禁原因与处理建议">
          <ul className="divide-y">
            {issues.map((a) => {
              const p = products.find((x) => x.sku_id === a.sku_id)!
              return (
                <li key={a.sku_id} className="flex flex-col gap-3 px-4 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold">
                      {p.sku_id} · {p.product_name}
                    </p>
                    <StateBadge state={a.status} />
                  </div>
                  <ul className="flex flex-col gap-2">
                    {a.reasonCodes.map((c) => (
                      <li key={c} className="rounded-md border bg-secondary/40 p-3">
                        <p className="text-sm font-medium">{REASON_LABELS[c]?.title ?? c}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{REASON_LABELS[c]?.detail}</p>
                        <p className="mt-1 font-mono text-xs text-muted-foreground">{c}</p>
                      </li>
                    ))}
                  </ul>
                </li>
              )
            })}
          </ul>
        </Section>

        <Section title="映射审核" description="映射未审核的 SKU 不进入计算">
          <ul className="divide-y">
            {products.map((p) => (
              <li key={p.sku_id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                <span>
                  {p.sku_id} · {p.product_name}
                </span>
                <span className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="font-mono">{p.mapping_id}</span>
                  <span className={p.mapping_status === "APPROVED" ? "text-success" : "font-medium text-destructive"}>
                    {MAPPING_LABEL[p.mapping_status] ?? p.mapping_status}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </main>
  )
}
