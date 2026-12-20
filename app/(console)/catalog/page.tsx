import Link from "next/link"
import { PageHeader, Section, StateBadge } from "@/components/console/bits"
import { analyses, MAPPING_LABEL, products, SUPPLY_STATUS_LABEL } from "@/lib/platform/data"

const th = "px-3 py-2.5 text-left text-xs font-medium text-muted-foreground whitespace-nowrap"
const td = "px-3 py-3 text-sm whitespace-nowrap tabular-nums"

export default function CatalogPage() {
  return (
    <main>
      <PageHeader
        title="SKU 与库存"
        description="按店铺与仓库展示商品映射、库存构成和供给事件。可用库存不跨仓相加；计划中的供给不计入确认供给。"
      />
      <div className="flex flex-col gap-4 p-4 sm:p-6">
        <Section title="库存构成" description="库存事实时间 2026-11-12 · 演示海外仓">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b bg-secondary/60">
                <tr>
                  <th className={th}>SKU</th>
                  <th className={th}>映射</th>
                  <th className={th}>在手</th>
                  <th className={th}>预留</th>
                  <th className={th}>冻结</th>
                  <th className={th}>不可用</th>
                  <th className={th}>可用</th>
                  <th className={th}>交期</th>
                  <th className={th}>状态</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {products.map((p, i) => (
                  <tr key={p.sku_id}>
                    <td className={`${td} font-sans`}>
                      <Link href={`/replenishment?sku=${p.sku_id}`} className="font-medium hover:text-primary hover:underline">
                        {p.sku_id}
                      </Link>
                      <p className="text-xs text-muted-foreground">{p.product_name}</p>
                    </td>
                    <td className={`${td} font-sans`}>{MAPPING_LABEL[p.mapping_status] ?? p.mapping_status}</td>
                    <td className={td}>{p.inventory.on_hand_units}</td>
                    <td className={td}>{p.inventory.reserved_units}</td>
                    <td className={td}>{p.inventory.frozen_units}</td>
                    <td className={td}>{p.inventory.unavailable_units}</td>
                    <td className={`${td} font-semibold`}>{p.inventory.available_units}</td>
                    <td className={td}>{p.lead_time_days} 天</td>
                    <td className={td}>
                      <StateBadge state={analyses[i].status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="供给事件" description="仅“已确认”且在预计断货日前到达的供给会计入库存头寸">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b bg-secondary/60">
                <tr>
                  <th className={th}>SKU</th>
                  <th className={th}>事件</th>
                  <th className={th}>状态</th>
                  <th className={th}>数量</th>
                  <th className={th}>预计可用日</th>
                  <th className={th}>是否计入</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {products.flatMap((p, i) =>
                  p.supply_events.map((e) => {
                    const counted = analyses[i].countedEvents.some((c) => c.event_id === e.event_id)
                    return (
                      <tr key={e.event_id}>
                        <td className={`${td} font-sans`}>{p.sku_id}</td>
                        <td className={`${td} font-mono text-xs`}>{e.event_id}</td>
                        <td className={`${td} font-sans`}>{SUPPLY_STATUS_LABEL[e.status] ?? e.status}</td>
                        <td className={td}>{e.remaining_quantity}</td>
                        <td className={td}>{e.available_date}</td>
                        <td className={`${td} font-sans ${counted ? "text-success" : "text-muted-foreground"}`}>
                          {analyses[i].status === "BLOCKED" ? "未分析" : counted ? "计入" : "不计入"}
                        </td>
                      </tr>
                    )
                  }),
                )}
              </tbody>
            </table>
          </div>
        </Section>
      </div>
    </main>
  )
}
