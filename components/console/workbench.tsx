"use client"

import { useMemo, useState } from "react"
import { CheckCircle2, TriangleAlert } from "lucide-react"
import { Slider } from "@/components/ui/slider"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { DemandChart } from "@/components/console/charts"
import { Section, StateBadge } from "@/components/console/bits"
import { AgentAdvice } from "@/components/console/agent-advice"
import {
  analyze,
  AS_OF,
  products,
  REASON_LABELS,
  REVIEW_DAYS,
  RULE_VERSION,
  SAFETY_DAYS,
  SUPPLY_STATUS_LABEL,
} from "@/lib/platform/data"

export function Workbench({ initialSku }: { initialSku: string }) {
  const [sku, setSku] = useState(products.some((p) => p.sku_id === initialSku) ? initialSku : products[0].sku_id)
  const [delay, setDelay] = useState(0)
  const [confirmed, setConfirmed] = useState<string[]>([])

  const product = products.find((p) => p.sku_id === sku)!
  const result = useMemo(() => analyze(product, delay), [product, delay])
  const base = useMemo(() => analyze(product, 0), [product])
  const isConfirmed = confirmed.includes(`${sku}:${delay}`)

  const steps = [
    { label: "日均需求", value: result.suggested === null ? "—" : `${result.dailyDemand.toFixed(2)} 件`, note: `${result.observableDays} 个非缺货日均值` },
    { label: "预计断货日", value: result.stockoutDate ?? "—", note: result.coverDays ? `可售 ${result.coverDays} 天` : "" },
    { label: "库存头寸", value: `${result.position} 件`, note: `可用 ${product.available_stock} + 确认供给 ${result.countedSupply}` },
    { label: "目标库存", value: result.suggested === null ? "—" : `${result.targetStock} 件`, note: `${result.horizonDays} 天 = 交期 ${result.leadTime} + 复核 ${REVIEW_DAYS} + 安全 ${SAFETY_DAYS}` },
    { label: "缺口", value: result.suggested === null ? "—" : `${result.rawGap} 件`, note: "目标库存 − 库存头寸" },
  ]

  return (
    <div className="grid gap-4 p-4 sm:p-6 xl:grid-cols-[18rem_1fr]">
      <Section title="SKU 列表" className="self-start">
        <ul className="divide-y" role="listbox" aria-label="选择 SKU">
          {products.map((p) => {
            const a = analyze(p)
            return (
              <li key={p.sku_id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={p.sku_id === sku}
                  onClick={() => {
                    setSku(p.sku_id)
                    setDelay(0)
                  }}
                  className={cn(
                    "flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-accent/60",
                    p.sku_id === sku && "bg-primary/5 shadow-[inset_2px_0_0_var(--primary)]",
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{p.sku_id}</span>
                    <StateBadge state={a.status} />
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {p.product_name} · {a.suggested === null ? "未生成建议" : `建议 ${a.suggested} 件`}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </Section>

      <div className="flex min-w-0 flex-col gap-4">
        <section className="rounded-lg border bg-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">
                {product.shop_name} · {product.warehouse_name} · 快照 {AS_OF}
              </p>
              <h2 className="mt-1 text-base font-semibold">
                {product.sku_id} {product.product_name}
              </h2>
            </div>
            <StateBadge state={result.status} />
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-3">
            <div>
              <p className="text-xs text-muted-foreground">建议补货量</p>
              <p className="text-4xl font-semibold tabular-nums tracking-tight">
                {result.suggested === null ? "未生成" : result.suggested}
                {result.suggested !== null && <span className="ml-1 text-base font-normal text-muted-foreground">件</span>}
              </p>
            </div>
            {result.suggested !== null && delay > 0 && (
              <p className="pb-1 text-sm text-muted-foreground">
                较无延迟 <span className="font-medium text-foreground">+{(result.suggested ?? 0) - (base.suggested ?? 0)} 件</span>
              </p>
            )}
          </div>

          {result.reasonCodes.length > 0 && (
            <ul className="mt-4 flex flex-col gap-2">
              {result.reasonCodes.map((c) => (
                <li
                  key={c}
                  className={cn(
                    "flex gap-2 rounded-md border px-3 py-2 text-sm",
                    result.status === "BLOCKED" ? "border-destructive/30 bg-destructive/5" : "border-warning/50 bg-warning/10",
                  )}
                >
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>
                    <span className="font-medium">{REASON_LABELS[c]?.title ?? c}</span>
                    <span className="block text-xs text-muted-foreground">{REASON_LABELS[c]?.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {result.suggested !== null && (
          <Section title="计算过程" description={`规则版本 ${RULE_VERSION}，同一份快照结果可重复复算`}>
            <div className="border-b p-4">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="delay" className="text-sm font-medium">
                  供应商延迟假设
                </label>
                <span className="text-sm tabular-nums text-muted-foreground">+{delay} 天</span>
              </div>
              <Slider id="delay" className="mt-3" min={0} max={14} step={1} value={[delay]} onValueChange={([v]) => setDelay(v)} />
            </div>
            <dl className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-5">
              {steps.map((s, i) => (
                <div key={s.label} className={cn("bg-card p-4", i === steps.length - 1 && "sm:col-span-2 xl:col-span-1")}>
                  <dt className="text-xs text-muted-foreground">{s.label}</dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums">{s.value}</dd>
                  <p className="mt-1 text-xs text-muted-foreground">{s.note}</p>
                </div>
              ))}
            </dl>
            <p className="border-t px-4 py-3 text-xs text-muted-foreground">
              MOQ {product.constraints.moq} 件，按 {product.constraints.pack_size} 件包装倍数向上取整后得到建议量。
            </p>
          </Section>
        )}

        <AgentAdvice key={`${sku}:${delay}`} sku={sku} delay={delay} hasSuggestion={result.suggested !== null} />

        <Section title="逐日需求" description="红色为缺货日，已从日均需求中剔除；虚线为日均值">
          <div className="p-4">
            <DemandChart data={product.demand} average={result.dailyDemand} />
          </div>
        </Section>

        <Section title="供给与证据">
          <ul className="divide-y">
            {product.supply_events.map((e) => {
              const counted = result.countedEvents.some((c) => c.event_id === e.event_id)
              return (
                <li key={e.event_id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                  <span>
                    <span className="font-mono text-xs">{e.event_id}</span>
                    <span className="ml-2 text-muted-foreground">
                      {SUPPLY_STATUS_LABEL[e.status] ?? e.status} · {e.remaining_quantity} 件 · {e.available_date}
                    </span>
                  </span>
                  <span className={counted ? "text-success" : "text-muted-foreground"}>
                    {result.suggested === null ? "未分析" : counted ? "计入头寸" : "不计入"}
                  </span>
                </li>
              )
            })}
            {product.evidence.map((e) => (
              <li key={e.evidence_id} className="px-4 py-2.5 text-xs text-muted-foreground">
                <span className="font-mono">{e.evidence_id}</span>　{e.summary}
              </li>
            ))}
          </ul>
        </Section>

        {result.suggested !== null && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
            <p className="text-sm text-muted-foreground">
              {isConfirmed ? "已保存为分析记录。演示版不会向 ERP 写入任何数据。" : "确认后保存本次分析的输入快照与结果，需人工复核后才会进入后续流程。"}
            </p>
            <Button
              disabled={isConfirmed}
              onClick={() => setConfirmed((c) => [...c, `${sku}:${delay}`])}
            >
              {isConfirmed && <CheckCircle2 className="size-4" aria-hidden />}
              {isConfirmed ? "已保存" : "确认并保存分析"}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
