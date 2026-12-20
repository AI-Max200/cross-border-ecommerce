"use client"

import { Area, AreaChart, Bar, BarChart, Cell, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"

const trendConfig = { units: { label: "需求件数", color: "var(--chart-1)" } } satisfies ChartConfig

export function TrendChart({ data }: { data: { date: string; units: number }[] }) {
  return (
    <ChartContainer config={trendConfig} className="h-56 w-full">
      <AreaChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-units)" stopOpacity={0.3} />
            <stop offset="100%" stopColor="var(--color-units)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="date" tickLine={false} axisLine={false} interval={4} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} width={32} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Area dataKey="units" type="monotone" stroke="var(--color-units)" strokeWidth={2} fill="url(#trendFill)" />
      </AreaChart>
    </ChartContainer>
  )
}

const demandConfig = {
  units: { label: "需求件数", color: "var(--chart-1)" },
} satisfies ChartConfig

export function DemandChart({
  data,
  average,
}: {
  data: { date: string; units: number; stockout: boolean }[]
  average: number
}) {
  return (
    <ChartContainer config={demandConfig} className="h-52 w-full">
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="date" tickLine={false} axisLine={false} interval={4} tickMargin={8} tickFormatter={(v: string) => v.slice(5)} />
        <YAxis tickLine={false} axisLine={false} width={32} />
        <ChartTooltip content={<ChartTooltipContent />} />
        {average > 0 && <ReferenceLine y={average} stroke="var(--chart-3)" strokeDasharray="4 4" />}
        <Bar dataKey="units" radius={[2, 2, 0, 0]}>
          {data.map((d) => (
            <Cell key={d.date} fill={d.stockout ? "var(--chart-4)" : "var(--chart-1)"} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}

const profitConfig = { value: { label: "金额 (USD)", color: "var(--chart-1)" } } satisfies ChartConfig

export function ProfitChart({ data }: { data: { name: string; value: number; negative: boolean; estimated: boolean }[] }) {
  return (
    <ChartContainer config={profitConfig} className="h-64 w-full">
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} width={44} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey="value" radius={[3, 3, 0, 0]}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.negative ? (d.estimated ? "var(--chart-3)" : "var(--chart-4)") : "var(--chart-2)"} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}
