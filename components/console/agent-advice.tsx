"use client"

import useSWRMutation from "swr/mutation"
import { Bot, FileText, RefreshCw, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Section } from "@/components/console/bits"

type Explanation = {
  replenishment_reason: string
  quantity_analysis: string
  stockout_risk: string
  stockout_risk_date: string | null
  evidence_ids: string[]
  suggested_quantity: number | null
  unit: string
}

type ExplainResponse = {
  source: "AI" | "TEMPLATE"
  reason?: string
  model: string
  prompt_version: string
  attempts: number
  latency_ms?: number
  explanation: Explanation
}

const REASON_TEXT: Record<string, string> = {
  BLOCKED: "数据质量阻断，不调用模型",
  model_error: "模型调用失败",
  model_not_configured: "尚未配置模型（需设置 LLM_API_KEY、LLM_BASE_URL、LLM_MODEL）",
  auth_failed: "模型鉴权失败，请检查 API Key 与 Base URL",
  invalid_json: "模型未按要求输出 JSON",
  unsupported_numeric_fact: "输出含上下文之外的数字",
  unsupported_demand_trend: "输出提及无数据支撑的趋势",
  unsupported_promotion_claim: "输出提及无数据支撑的促销",
  unsupported_supplier_claim: "输出提及无数据支撑的供应商",
  unsupported_arrival_date: "输出含未确认的到货日期",
  stockout_date_mismatch: "断货日期与快照不一致",
  quantity_or_unit_mismatch: "建议量或单位与规则结果不一致",
  insufficient_data_not_disclosed: "数据不足时未如实说明",
}

async function request(url: string, { arg }: { arg: { sku: string; delay: number } }) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(arg),
  })
  if (!res.ok) throw new Error("request_failed")
  return (await res.json()) as ExplainResponse
}

export function AgentAdvice({ sku, delay, hasSuggestion }: { sku: string; delay: number; hasSuggestion: boolean }) {
  const { trigger, data, error, isMutating, reset } = useSWRMutation("/api/explain", request)
  const stale = data && (data.explanation.suggested_quantity === null) !== !hasSuggestion

  const blocks = data
    ? [
        { label: "为什么补货", text: data.explanation.replenishment_reason },
        { label: "为什么是这个数量", text: data.explanation.quantity_analysis },
        { label: "断货风险", text: data.explanation.stockout_risk },
      ]
    : []

  return (
    <Section
      title="Agent 补货建议"
      description="Agent 只解释规则引擎已算出的结果，不改数量，不写入任何系统"
    >
      <div className="flex flex-col gap-4 p-4">
        {!data && !isMutating && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              基于当前 SKU 快照与延迟假设（+{delay} 天），生成补货原因、数量依据和断货风险说明。
            </p>
            <Button onClick={() => trigger({ sku, delay })} variant="outline">
              <Bot className="size-4" aria-hidden />
              生成 Agent 解释
            </Button>
          </div>
        )}

        {isMutating && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner /> Agent 正在读取快照并生成解释，随后会逐项校验数字与断言…
          </p>
        )}

        {error && !isMutating && (
          <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm">
            <span>解释生成失败，请重试。规则计算结果不受影响。</span>
            <Button size="sm" variant="outline" onClick={() => trigger({ sku, delay })}>
              重试
            </Button>
          </div>
        )}

        {data && !isMutating && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex flex-wrap items-center gap-2 text-xs">
                {data.source === "AI" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 font-medium text-success">
                    <ShieldCheck className="size-3.5" aria-hidden />
                    模型生成 · 已通过校验
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-medium text-muted-foreground">
                    <FileText className="size-3.5" aria-hidden />
                    固定模板 · {REASON_TEXT[data.reason ?? ""] ?? data.reason}
                  </span>
                )}
                <span className="text-muted-foreground">
                  <span className="font-mono">
                    {data.model} · {data.prompt_version}
                    {data.latency_ms ? ` · ${(data.latency_ms / 1000).toFixed(1)}s` : ""}
                  </span>
                  {data.source === "AI" && data.attempts > 1 ? ` · 第 ${data.attempts} 次通过校验` : ""}
                </span>
              </span>
              <Button size="sm" variant="ghost" onClick={() => { reset(); trigger({ sku, delay }) }}>
                <RefreshCw className="size-3.5" aria-hidden />
                重新生成
              </Button>
            </div>

            <dl className="flex flex-col gap-3">
              {blocks.map((b) => (
                <div key={b.label} className="rounded-md border bg-background p-3">
                  <dt className="text-xs font-medium text-muted-foreground">{b.label}</dt>
                  <dd className="mt-1 text-sm leading-relaxed">{b.text}</dd>
                </div>
              ))}
            </dl>

            <p className="text-xs text-muted-foreground">
              {data.explanation.stockout_risk_date && <>快照断货日 {data.explanation.stockout_risk_date}　</>}
              {data.explanation.evidence_ids.length > 0 && (
                <>引用证据 <span className="font-mono">{data.explanation.evidence_ids.join("、")}</span>　</>
              )}
              {stale && "规则结果已变化，建议重新生成。"}
            </p>
          </>
        )}
      </div>
    </Section>
  )
}
