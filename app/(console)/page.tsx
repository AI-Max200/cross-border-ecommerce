import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { PageHeader, Section, Stat, StateBadge } from "@/components/console/bits"
import { TrendChart } from "@/components/console/charts"
import { analyses, dailyTotalDemand, datasets, products, REASON_LABELS, sources, summary } from "@/lib/platform/data"

export default function OverviewPage() {
  const attention = analyses.filter((a) => a.status !== "READY")
  const flow = [
    { title: "业务系统", desc: "ERP · WMS · 采购 · 结算", count: `${sources.length} 个来源` },
    { title: "数据中台", desc: "标准化 · 映射 · 血缘", count: `${datasets.length} 个数据集` },
    { title: "质量门禁", desc: "覆盖 · 映射 · 缺货日", count: `${summary.ready}/${summary.total} 通过` },
    { title: "补货 Agent", desc: "确定性规则 · 留痕", count: `${summary.totalSuggested} 件建议` },
  ]

  return (
    <main>
      <PageHeader
        title="平台总览"
        description="汇总各业务系统接入的数据资产、质量门禁结果与下游补货作业状态。所有建议只基于通过门禁的数据快照生成。"
      />
      <div className="flex flex-col gap-4 p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Stat label="接入数据源" value={sources.length} hint="含 2 个降级来源" />
          <Stat label="数据资产" value={datasets.length} hint={`${summary.demandRows} 行逐日需求`} />
          <Stat label="门禁通过 SKU" value={`${summary.ready}/${summary.total}`} hint={`${summary.degraded} 降级 · ${summary.blocked} 阻断`} tone="success" />
          <Stat label="建议补货总量" value={summary.totalSuggested} hint="单位：件，不含阻断 SKU" />
        </div>

        <Section title="数据流转" description="数据从来源系统进入中台，经门禁后才进入补货计算">
          <ol className="grid gap-px overflow-hidden rounded-b-lg bg-border sm:grid-cols-2 xl:grid-cols-4">
            {flow.map((step, i) => (
              <li key={step.title} className="flex flex-col gap-1 bg-card p-4">
                <span className="text-xs text-muted-foreground">{`0${i + 1}`}</span>
                <span className="text-sm font-semibold">{step.title}</span>
                <span className="text-xs text-muted-foreground">{step.desc}</span>
                <span className="mt-2 text-sm font-medium text-primary">{step.count}</span>
              </li>
            ))}
          </ol>
        </Section>

        <div className="grid gap-4 xl:grid-cols-5">
          <Section title="近 30 天需求趋势" description="已审核 SKU 的合计出库需求（件）" className="xl:col-span-3">
            <div className="p-4">
              <TrendChart data={dailyTotalDemand} />
            </div>
          </Section>
          <Section title="待处理事项" description="未通过或降级通过门禁的 SKU" className="xl:col-span-2">
            <ul className="divide-y">
              {attention.map((a) => {
                const p = products.find((x) => x.sku_id === a.sku_id)!
                return (
                  <li key={a.sku_id} className="flex flex-col gap-1.5 px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">
                        {p.sku_id} · {p.product_name}
                      </span>
                      <StateBadge state={a.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {a.reasonCodes.map((c) => REASON_LABELS[c]?.title ?? c).join("、")}
                    </p>
                  </li>
                )
              })}
            </ul>
            <div className="border-t px-4 py-3">
              <Link href="/quality" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                查看数据质量详情
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          </Section>
        </div>

        <Section title="数据源状态">
          <ul className="grid divide-y sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
            {sources.map((s) => (
              <li key={s.id} className="flex flex-col gap-1.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{s.name}</span>
                  <StateBadge state={s.state} />
                </div>
                <span className="text-xs text-muted-foreground">{s.type}</span>
                <span className="text-xs text-muted-foreground">最近同步 {s.lastSync}</span>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </main>
  )
}
