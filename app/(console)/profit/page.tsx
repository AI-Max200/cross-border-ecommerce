import { PageHeader, Section, Stat } from "@/components/console/bits"
import { ProfitChart } from "@/components/console/charts"
import { money, profit, profitComponents } from "@/lib/platform/data"

const chartData = [
  ...profitComponents.map((c) => ({
    name: c.kind,
    value: c.amount,
    negative: c.sign < 0,
    estimated: c.status === "ESTIMATED",
  })),
  { name: "经营利润", value: profit.operating, negative: false, estimated: false },
]

export default function ProfitPage() {
  return (
    <main>
      <PageHeader
        title="利润分析"
        description="按销售、退款、成本和费用拆解店铺利润。估算成本会被明确标注，不与实际金额混为一谈。"
      />
      <div className="flex flex-col gap-4 p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Stat label="净销售额" value={money(profit.netSales)} hint="销售额 − 退款" />
          <Stat label="毛利" value={money(profit.gross)} />
          <Stat label="经营利润" value={money(profit.operating)} tone="success" />
          <Stat label="经营利润率" value={`${(profit.margin * 100).toFixed(1)}%`} hint="相对净销售额" />
        </div>

        <div className="rounded-lg border border-warning/50 bg-warning/10 px-4 py-3 text-sm">
          利润含估算成本 {money(profit.estimatedCost)}，占成本及费用的 {(profit.estimatedShare * 100).toFixed(1)}%。实际成本入账前，该利润仅作参考。
        </div>

        <Section title="利润构成" description="货币 USD · 演示店铺 northwind-demo">
          <div className="p-4">
            <ProfitChart data={chartData} />
          </div>
        </Section>

        <Section title="明细">
          <ul className="divide-y">
            {profitComponents.map((c) => (
              <li key={c.ref} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div>
                  <p className="text-sm font-medium">{c.kind}</p>
                  <p className="font-mono text-xs text-muted-foreground">{c.ref}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${c.status === "ESTIMATED" ? "bg-warning/20 text-[oklch(0.45_0.1_70)]" : "bg-success/10 text-success"}`}
                  >
                    {c.status === "ESTIMATED" ? "估算" : "实际"}
                  </span>
                  <span className="w-24 text-right text-sm font-medium tabular-nums">
                    {c.sign < 0 ? "−" : ""}
                    {money(c.amount)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </main>
  )
}
