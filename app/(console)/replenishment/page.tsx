import { PageHeader } from "@/components/console/bits"
import { Workbench } from "@/components/console/workbench"

export default async function ReplenishmentPage({ searchParams }: { searchParams: Promise<{ sku?: string }> }) {
  const { sku } = await searchParams
  return (
    <main>
      <PageHeader
        title="补货工作台"
        description="选择 SKU 查看门禁结果、逐步计算过程和供给证据。可调整供应商延迟，观察建议量变化。"
      />
      <Workbench initialSku={sku ?? ""} />
    </main>
  )
}
