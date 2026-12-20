import catalogJson from "./demo-catalog.json"

export const AS_OF = "2026-11-12"
export const RULE_VERSION = "demo-policy-v6"
export const REVIEW_DAYS = 7
export const SAFETY_DAYS = 3

export type QualityState = "READY" | "DEGRADED" | "BLOCKED"

export type DemandDay = {
  date: string
  units: number
  stockout: boolean
  promotion_flag?: boolean
  order_count?: number
}

export type SupplyEvent = {
  event_id: string
  status: string
  remaining_quantity: number
  available_date: string
}

export type Product = {
  sku_id: string
  product_name: string
  mapping_status: string
  mapping_id: string
  mapping_version: string
  mapping_reviewed_by?: string | null
  shop_name: string
  warehouse_name: string
  as_of: string
  available_stock: number
  lead_time_days: number
  case_id: string
  demand: DemandDay[]
  supply_events: SupplyEvent[]
  constraints: { moq: number; pack_size: number; purchase_unit: string }
  inventory: {
    on_hand_units: number
    reserved_units: number
    frozen_units: number
    unavailable_units: number
    available_units: number
    in_transfer_units: number
    source_system: string
    snapshot_id: string
  }
  evidence: { evidence_id: string; type: string; source: string; as_of: string; summary: string }[]
  governance: { dataset_id: string; batch_id: string; owner_id: string; access_state: string }
}

export const products = catalogJson as unknown as Product[]

export const REASON_LABELS: Record<string, { title: string; detail: string }> = {
  MAPPING_NOT_APPROVED: {
    title: "SKU 映射未审核",
    detail: "SKU 与仓库的映射仍处于待审核状态，门禁不允许生成建议。需数据负责人审核映射后重新分析。",
  },
  DEMAND_COVERAGE_LOW: {
    title: "需求覆盖不足",
    detail: "30 天窗口内有需求记录的天数过少，无法代表真实销量。",
  },
  DEMAND_OBSERVABLE_DAYS_LOW: {
    title: "可观测需求天数不足",
    detail: "剔除缺货日后，可用于计算日均需求的天数低于 21 天，新品或短历史商品需人工判断。",
  },
  DEMAND_STOCKOUT_CENSORED: {
    title: "需求窗口含缺货日",
    detail: "缺货日的销量被库存截断，已从日均需求中剔除，不按 0 计入；建议量可能偏保守，需人工复核。",
  },
}

const MS_PER_DAY = 86_400_000

export function addDays(date: string, days: number) {
  return new Date(new Date(`${date}T00:00:00Z`).getTime() + days * MS_PER_DAY).toISOString().slice(0, 10)
}

export type Analysis = {
  sku_id: string
  status: QualityState
  reasonCodes: string[]
  dailyDemand: number
  observableDays: number
  windowDays: number
  stockoutDate: string | null
  coverDays: number | null
  countedSupply: number
  ignoredSupply: SupplyEvent[]
  countedEvents: SupplyEvent[]
  position: number
  leadTime: number
  horizonDays: number
  targetStock: number
  rawGap: number
  suggested: number | null
}

export function analyze(product: Product, delayDays = 0): Analysis {
  const windowDays = product.demand.length
  const valid = product.demand.filter((d) => !d.stockout)
  const reasonCodes: string[] = []
  if (product.mapping_status !== "APPROVED") reasonCodes.push("MAPPING_NOT_APPROVED")
  if (windowDays < 24) reasonCodes.push("DEMAND_COVERAGE_LOW")
  if (valid.length < 21) reasonCodes.push("DEMAND_OBSERVABLE_DAYS_LOW")

  const blocked = reasonCodes.length > 0
  if (product.demand.some((d) => d.stockout)) reasonCodes.push("DEMAND_STOCKOUT_CENSORED")

  const base: Analysis = {
    sku_id: product.sku_id,
    status: blocked ? "BLOCKED" : reasonCodes.length ? "DEGRADED" : "READY",
    reasonCodes,
    dailyDemand: 0,
    observableDays: valid.length,
    windowDays,
    stockoutDate: null,
    coverDays: null,
    countedSupply: 0,
    ignoredSupply: product.supply_events,
    countedEvents: [],
    position: product.available_stock,
    leadTime: product.lead_time_days + delayDays,
    horizonDays: 0,
    targetStock: 0,
    rawGap: 0,
    suggested: null,
  }
  if (blocked || !valid.length) return base

  const dailyDemand = valid.reduce((sum, d) => sum + d.units, 0) / valid.length
  const coverDays = dailyDemand > 0 ? Math.ceil(product.available_stock / dailyDemand) : null
  const stockoutDate = coverDays === null ? null : addDays(AS_OF, coverDays)
  const countedEvents = product.supply_events.filter(
    (e) => e.status === "CONFIRMED" && (!stockoutDate || e.available_date <= stockoutDate),
  )
  const countedSupply = countedEvents.reduce((sum, e) => sum + e.remaining_quantity, 0)
  const position = product.available_stock + countedSupply
  const leadTime = product.lead_time_days + delayDays
  const horizonDays = leadTime + REVIEW_DAYS + SAFETY_DAYS
  const targetStock = Math.ceil(dailyDemand * horizonDays)
  const rawGap = Math.max(0, targetStock - position)
  const { moq, pack_size } = product.constraints
  const suggested = rawGap === 0 ? 0 : Math.ceil(Math.max(rawGap, moq) / pack_size) * pack_size

  return {
    ...base,
    dailyDemand,
    stockoutDate,
    coverDays,
    countedSupply,
    countedEvents,
    ignoredSupply: product.supply_events.filter((e) => !countedEvents.includes(e)),
    position,
    leadTime,
    horizonDays,
    targetStock,
    rawGap,
    suggested,
  }
}

export const analyses = products.map((p) => analyze(p))
export const analysisBySku = (sku: string) => analyses.find((a) => a.sku_id === sku)!

export const STATE_LABEL: Record<QualityState, string> = {
  READY: "可用",
  DEGRADED: "降级",
  BLOCKED: "阻断",
}

export const SUPPLY_STATUS_LABEL: Record<string, string> = {
  CONFIRMED: "已确认",
  APPROVED: "已审批",
  PLANNED: "计划中",
}

export const MAPPING_LABEL: Record<string, string> = {
  APPROVED: "已审核",
  PENDING: "待审核",
  REJECTED: "已驳回",
  AMBIGUOUS: "存在歧义",
  EXPIRED: "已过期",
  MISSING: "缺失",
}

export const summary = {
  total: products.length,
  ready: analyses.filter((a) => a.status === "READY").length,
  degraded: analyses.filter((a) => a.status === "DEGRADED").length,
  blocked: analyses.filter((a) => a.status === "BLOCKED").length,
  totalSuggested: analyses.reduce((s, a) => s + (a.suggested ?? 0), 0),
  demandRows: products.reduce((s, p) => s + p.demand.length, 0),
  supplyRows: products.reduce((s, p) => s + p.supply_events.length, 0),
}

export const dailyTotalDemand = (() => {
  const map = new Map<string, number>()
  for (const p of products) {
    if (p.mapping_status !== "APPROVED") continue
    for (const d of p.demand) map.set(d.date, (map.get(d.date) ?? 0) + d.units)
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, units]) => ({ date: date.slice(5), units }))
})()

/* ------------------------------ 平台元数据 ------------------------------ */

export type Dataset = {
  id: string
  name: string
  domain: string
  source: string
  owner: string
  rows: number
  freshness: string
  state: QualityState
  consumers: string[]
}

export const sources = [
  { id: "erp", name: "ERP 商品与订单", system: "DEMO-ERP", type: "商品主数据 / 订单", lastSync: "2026-11-12 00:00", state: "READY" as QualityState, note: "按店铺与 SKU 增量同步" },
  { id: "wms", name: "WMS 库存快照", system: "DEMO-WMS-A", type: "仓库库存", lastSync: "2026-11-12 00:00", state: "READY" as QualityState, note: "单仓：演示海外仓" },
  { id: "proc", name: "采购与在途", system: "DEMO-PROC", type: "采购单 / 在途供给", lastSync: "2026-11-12 00:00", state: "DEGRADED" as QualityState, note: "含计划中供给，不计入确认供给" },
  { id: "fin", name: "结算与回款", system: "DEMO-FIN", type: "平台结算 / 打款", lastSync: "2026-01-11 12:00", state: "DEGRADED" as QualityState, note: "批次 B 未完整，仅供参考" },
]

export const datasets: Dataset[] = [
  { id: "demo.replenishment.daily_sku_demand", name: "逐日 SKU 需求", domain: "销售", source: "ERP", owner: "DEMO-DATA-OWNER", rows: summary.demandRows, freshness: "2026-11-12", state: "DEGRADED", consumers: ["补货工作台", "数据质量"] },
  { id: "demo.replenishment.inventory_snapshot", name: "库存快照", domain: "库存", source: "WMS", owner: "DEMO-DATA-OWNER", rows: products.length, freshness: "2026-11-12", state: "READY", consumers: ["补货工作台", "SKU 与库存"] },
  { id: "demo.replenishment.supply_events", name: "在途与计划供给", domain: "供应链", source: "采购", owner: "DEMO-DATA-OWNER", rows: summary.supplyRows, freshness: "2026-11-12", state: "DEGRADED", consumers: ["补货工作台"] },
  { id: "demo.master.sku_mapping", name: "SKU / 仓库映射", domain: "主数据", source: "ERP + WMS", owner: "DEMO-DATA-OWNER", rows: products.length, freshness: "2026-11-12", state: "BLOCKED", consumers: ["数据质量", "补货工作台"] },
  { id: "demo.policy.replenishment", name: "补货参数与约束", domain: "策略", source: "采购", owner: "DEMO-DATA-OWNER", rows: products.length, freshness: "2026-01-01", state: "READY", consumers: ["补货工作台"] },
  { id: "demo.finance.profit_components", name: "利润构成", domain: "财务", source: "ERP + FIN", owner: "DEMO-FIN-OWNER", rows: 5, freshness: "2026-01", state: "DEGRADED", consumers: ["利润分析"] },
  { id: "demo.finance.settlement_payout", name: "结算与打款明细", domain: "财务", source: "FIN", owner: "DEMO-FIN-OWNER", rows: 14, freshness: "2026-01-11", state: "DEGRADED", consumers: ["对账历史"] },
]

export const syncJobs = [
  { id: "JOB-20261112-001", name: "ERP 商品与订单增量", at: "2026-11-12 00:00", duration: "42s", rows: summary.demandRows, state: "READY" as QualityState },
  { id: "JOB-20261112-002", name: "WMS 库存快照", at: "2026-11-12 00:00", duration: "18s", rows: products.length, state: "READY" as QualityState },
  { id: "JOB-20261112-003", name: "采购在途同步", at: "2026-11-12 00:00", duration: "11s", rows: summary.supplyRows, state: "DEGRADED" as QualityState },
  { id: "JOB-20260111-009", name: "结算批次 A", at: "2026-01-11 12:00", duration: "6s", rows: 13, state: "READY" as QualityState },
  { id: "JOB-20260111-010", name: "结算批次 B", at: "2026-01-11 12:05", duration: "3s", rows: 2, state: "DEGRADED" as QualityState },
]

export const gateRules = [
  { code: "MAPPING_NOT_APPROVED", rule: "SKU 与仓库映射必须为“已审核”", effect: "阻断" },
  { code: "DEMAND_COVERAGE_LOW", rule: "30 天窗口内至少 24 天有需求记录", effect: "阻断" },
  { code: "DEMAND_OBSERVABLE_DAYS_LOW", rule: "剔除缺货日后至少 21 天可观测", effect: "阻断" },
  { code: "DEMAND_STOCKOUT_CENSORED", rule: "存在缺货日时剔除并提示，不按 0 计入", effect: "降级" },
]

/* ------------------------------ 利润与对账 ------------------------------ */

export const profitComponents = [
  { kind: "销售额", ref: "sale-001", amount: 1250, status: "ACTUAL", sign: 1 },
  { kind: "退款", ref: "refund-001", amount: 75, status: "ACTUAL", sign: -1 },
  { kind: "商品成本", ref: "cost-001", amount: 410, status: "ESTIMATED", sign: -1 },
  { kind: "渠道费", ref: "fee-001", amount: 95.5, status: "ACTUAL", sign: -1 },
  { kind: "履约费", ref: "fulfillment-001", amount: 82.25, status: "ACTUAL", sign: -1 },
]

export const profit = (() => {
  const get = (k: string) => profitComponents.find((c) => c.kind === k)!.amount
  const netSales = get("销售额") - get("退款")
  const gross = netSales - get("商品成本")
  const operating = gross - get("渠道费") - get("履约费")
  const estimatedCost = profitComponents.filter((c) => c.status === "ESTIMATED").reduce((s, c) => s + c.amount, 0)
  const totalCost = profitComponents.filter((c) => c.sign < 0 && c.kind !== "退款").reduce((s, c) => s + c.amount, 0)
  return { netSales, gross, operating, margin: operating / netSales, estimatedCost, estimatedShare: estimatedCost / totalCost }
})()

type Rec = { id: string; ref: string; amount: number; status?: string }
const settlements: Rec[] = [
  { id: "stl-001", ref: "TX-1001", amount: 125 },
  { id: "stl-002", ref: "TX-1002", amount: 89 },
  { id: "stl-003", ref: "TX-1003", amount: 50 },
  { id: "stl-004", ref: "TX-1004", amount: 24 },
  { id: "stl-005", ref: "TX-DUP", amount: 12 },
  { id: "stl-006", ref: "TX-MAP", amount: 8, status: "PENDING" },
]
const payouts: Rec[] = [
  { id: "pay-001", ref: "TX-1001", amount: 125 },
  { id: "pay-002", ref: "TX-1002", amount: 87.5 },
  { id: "pay-003", ref: "TX-1003-extra", amount: 50 },
  { id: "pay-004", ref: "TX-1005", amount: 19 },
  { id: "pay-005", ref: "TX-DUP", amount: 6 },
  { id: "pay-006", ref: "TX-DUP", amount: 6 },
  { id: "pay-007", ref: "TX-MAP", amount: 8 },
]

export type ReconKind = "MATCHED" | "AMOUNT_DIFF" | "MISSING_PAYOUT" | "UNMATCHED_PAYOUT" | "DUPLICATE" | "PENDING_MAPPING"
export const RECON_LABEL: Record<ReconKind, string> = {
  MATCHED: "已匹配",
  AMOUNT_DIFF: "金额差异",
  MISSING_PAYOUT: "缺少打款",
  UNMATCHED_PAYOUT: "无对应结算",
  DUPLICATE: "重复打款",
  PENDING_MAPPING: "待映射确认",
}

export type ReconRow = { ref: string; settlement: number | null; payout: number | null; diff: number; kind: ReconKind }

export const batches = [
  { id: "SETTLE-DEMO-2026-01-A", label: "1 月结算批次 A", complete: true },
  { id: "SETTLE-DEMO-2026-01-B", label: "1 月结算批次 B", complete: false },
]

export function reconcile(batchId: string): ReconRow[] {
  if (batchId.endsWith("-B")) return [{ ref: "TX-B-1001", settlement: 330, payout: 330, diff: 0, kind: "MATCHED" }]
  const refs = [...new Set([...settlements.map((s) => s.ref), ...payouts.map((p) => p.ref)])]
  return refs.map((ref) => {
    const s = settlements.filter((x) => x.ref === ref)
    const p = payouts.filter((x) => x.ref === ref)
    const sAmt = s.reduce((t, x) => t + x.amount, 0)
    const pAmt = p.reduce((t, x) => t + x.amount, 0)
    const settlement = s.length ? sAmt : null
    const payout = p.length ? pAmt : null
    let kind: ReconKind = "MATCHED"
    if (s.some((x) => x.status === "PENDING")) kind = "PENDING_MAPPING"
    else if (p.length > 1) kind = "DUPLICATE"
    else if (!p.length) kind = "MISSING_PAYOUT"
    else if (!s.length) kind = "UNMATCHED_PAYOUT"
    else if (Math.abs(sAmt - pAmt) > 0.005) kind = "AMOUNT_DIFF"
    return { ref, settlement, payout, diff: Number(((payout ?? 0) - (settlement ?? 0)).toFixed(2)), kind }
  })
}

export const reconSummary = (batchId: string) => {
  const rows = reconcile(batchId)
  return {
    rows,
    total: rows.length,
    matched: rows.filter((r) => r.kind === "MATCHED").length,
    exceptions: rows.filter((r) => r.kind !== "MATCHED").length,
    settlementTotal: rows.reduce((t, r) => t + (r.settlement ?? 0), 0),
    payoutTotal: rows.reduce((t, r) => t + (r.payout ?? 0), 0),
  }
}

export const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
