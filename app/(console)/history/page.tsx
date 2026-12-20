import { PageHeader, Section, Stat } from "@/components/console/bits"
import { batches, money, RECON_LABEL, reconSummary } from "@/lib/platform/data"

const th = "px-4 py-2.5 text-left text-xs font-medium text-muted-foreground whitespace-nowrap"
const td = "px-4 py-3 text-sm whitespace-nowrap tabular-nums"

export default function HistoryPage() {
  return (
    <main>
      <PageHeader
        title="对账历史"
        description="按结算批次比对平台结算与实际打款，列出差异、重复和待映射记录。批次不完整时结果仅供参考。"
      />
      <div className="flex flex-col gap-4 p-4 sm:p-6">
        {batches.map((b) => {
          const s = reconSummary(b.id)
          return (
            <Section key={b.id} title={b.label} description={b.id}>
              <div className="flex flex-col gap-4 p-4">
                {!b.complete && (
                  <p className="rounded-md border border-warning/50 bg-warning/10 px-3 py-2 text-sm">
                    该批次数据未完整返回，以下结果不能作为最终对账结论。
                  </p>
                )}
                <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                  <Stat label="结算合计" value={money(s.settlementTotal)} />
                  <Stat label="打款合计" value={money(s.payoutTotal)} />
                  <Stat label="已匹配" value={`${s.matched}/${s.total}`} tone="success" />
                  <Stat label="异常" value={s.exceptions} tone={s.exceptions ? "danger" : "default"} />
                </div>
                <div className="overflow-x-auto rounded-md border">
                  <table className="w-full">
                    <thead className="border-b bg-secondary/60">
                      <tr>
                        <th className={th}>交易号</th>
                        <th className={th}>结算</th>
                        <th className={th}>打款</th>
                        <th className={th}>差额</th>
                        <th className={th}>结果</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {s.rows.map((r) => (
                        <tr key={r.ref}>
                          <td className={`${td} font-mono text-xs`}>{r.ref}</td>
                          <td className={td}>{r.settlement === null ? "—" : money(r.settlement)}</td>
                          <td className={td}>{r.payout === null ? "—" : money(r.payout)}</td>
                          <td className={`${td} ${r.diff !== 0 ? "text-destructive" : "text-muted-foreground"}`}>
                            {r.diff === 0 ? "0.00" : `${r.diff > 0 ? "+" : "−"}${Math.abs(r.diff).toFixed(2)}`}
                          </td>
                          <td className={td}>
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${r.kind === "MATCHED" ? "bg-success/10 text-success" : r.kind === "PENDING_MAPPING" ? "bg-warning/20 text-[oklch(0.45_0.1_70)]" : "bg-destructive/10 text-destructive"}`}
                            >
                              {RECON_LABEL[r.kind]}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Section>
          )
        })}
      </div>
    </main>
  )
}
