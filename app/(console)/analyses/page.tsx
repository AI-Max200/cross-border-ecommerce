import Link from "next/link"
import { PageHeader, Section, StateBadge } from "@/components/console/bits"
import { analyses, AS_OF, products, RULE_VERSION } from "@/lib/platform/data"

const th = "px-4 py-2.5 text-left text-xs font-medium text-muted-foreground whitespace-nowrap"
const td = "px-4 py-3 text-sm whitespace-nowrap tabular-nums"

export default function AnalysesPage() {
  return (
    <main>
      <PageHeader
        title="分析记录"
        description="每次分析都保存输入快照、规则版本和结果，之后重新打开不会被新数据改写。下表为基于 2026-11-12 快照生成的演示记录。"
      />
      <div className="p-4 sm:p-6">
        <Section title="补货分析历史">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b bg-secondary/60">
                <tr>
                  <th className={th}>分析编号</th>
                  <th className={th}>SKU</th>
                  <th className={th}>快照日期</th>
                  <th className={th}>规则版本</th>
                  <th className={th}>日均需求</th>
                  <th className={th}>建议量</th>
                  <th className={th}>状态</th>
                  <th className={th}>
                    <span className="sr-only">操作</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {analyses.map((a, i) => (
                  <tr key={a.sku_id}>
                    <td className={`${td} font-mono text-xs`}>{`AN-${AS_OF.replaceAll("-", "")}-${a.sku_id.slice(-3)}`}</td>
                    <td className={td}>
                      <span className="font-medium">{a.sku_id}</span>
                      <span className="ml-2 text-muted-foreground">{products[i].product_name}</span>
                    </td>
                    <td className={td}>{AS_OF}</td>
                    <td className={`${td} font-mono text-xs`}>{RULE_VERSION}</td>
                    <td className={td}>{a.suggested === null ? "—" : a.dailyDemand.toFixed(2)}</td>
                    <td className={`${td} font-semibold`}>{a.suggested === null ? "未生成" : `${a.suggested} 件`}</td>
                    <td className={td}>
                      <StateBadge state={a.status} />
                    </td>
                    <td className={td}>
                      <Link href={`/replenishment?sku=${a.sku_id}`} className="text-sm font-medium text-primary hover:underline">
                        查看
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </div>
    </main>
  )
}
