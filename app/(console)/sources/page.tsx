import { PageHeader, Section, StateBadge } from "@/components/console/bits"
import { datasets, sources, syncJobs } from "@/lib/platform/data"

const th = "px-4 py-2.5 text-left text-xs font-medium text-muted-foreground whitespace-nowrap"
const td = "px-4 py-3 text-sm whitespace-nowrap"

export default function SourcesPage() {
  return (
    <main>
      <PageHeader
        title="数据接入与资产"
        description="查看来源系统、同步任务和中台数据集。每个数据集记录负责人、新鲜度、质量状态和下游消费方，便于追溯。"
      />
      <div className="flex flex-col gap-4 p-4 sm:p-6">
        <Section title="来源系统">
          <ul className="grid divide-y md:grid-cols-2 md:divide-y-0 xl:grid-cols-4 xl:divide-x">
            {sources.map((s) => (
              <li key={s.id} className="flex flex-col gap-1.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{s.name}</span>
                  <StateBadge state={s.state} />
                </div>
                <span className="font-mono text-xs text-muted-foreground">{s.system}</span>
                <span className="text-xs text-muted-foreground">{s.note}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="数据集目录" description="标准主题数据集及其血缘关系">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b bg-secondary/60">
                <tr>
                  <th className={th}>数据集</th>
                  <th className={th}>域</th>
                  <th className={th}>来源</th>
                  <th className={th}>行数</th>
                  <th className={th}>新鲜度</th>
                  <th className={th}>质量</th>
                  <th className={th}>下游消费</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {datasets.map((d) => (
                  <tr key={d.id}>
                    <td className={td}>
                      <p className="font-medium">{d.name}</p>
                      <p className="font-mono text-xs text-muted-foreground">{d.id}</p>
                    </td>
                    <td className={td}>{d.domain}</td>
                    <td className={td}>{d.source}</td>
                    <td className={`${td} tabular-nums`}>{d.rows}</td>
                    <td className={`${td} tabular-nums`}>{d.freshness}</td>
                    <td className={td}>
                      <StateBadge state={d.state} />
                    </td>
                    <td className={`${td} text-muted-foreground`}>{d.consumers.join("、")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="同步任务">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b bg-secondary/60">
                <tr>
                  <th className={th}>任务</th>
                  <th className={th}>开始时间</th>
                  <th className={th}>耗时</th>
                  <th className={th}>行数</th>
                  <th className={th}>结果</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {syncJobs.map((j) => (
                  <tr key={j.id}>
                    <td className={td}>
                      <p className="font-medium">{j.name}</p>
                      <p className="font-mono text-xs text-muted-foreground">{j.id}</p>
                    </td>
                    <td className={`${td} tabular-nums`}>{j.at}</td>
                    <td className={`${td} tabular-nums`}>{j.duration}</td>
                    <td className={`${td} tabular-nums`}>{j.rows}</td>
                    <td className={td}>
                      <StateBadge state={j.state} />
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
