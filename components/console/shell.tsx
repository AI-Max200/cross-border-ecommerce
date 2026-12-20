"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Activity,
  BadgeDollarSign,
  Boxes,
  Database,
  History,
  LayoutDashboard,
  Network,
  ScrollText,
  ShieldCheck,
  Truck,
} from "lucide-react"
import { cn } from "@/lib/utils"

const groups = [
  { label: "平台", items: [{ href: "/", title: "平台总览", icon: LayoutDashboard }] },
  {
    label: "数据",
    items: [
      { href: "/sources", title: "数据接入与资产", icon: Network },
      { href: "/catalog", title: "SKU 与库存", icon: Boxes },
      { href: "/quality", title: "数据质量", icon: ShieldCheck, alert: true },
    ],
  },
  {
    label: "作业",
    items: [
      { href: "/replenishment", title: "补货工作台", icon: Truck },
      { href: "/analyses", title: "分析记录", icon: ScrollText },
    ],
  },
  {
    label: "经营分析",
    items: [
      { href: "/profit", title: "利润分析", icon: BadgeDollarSign },
      { href: "/history", title: "对账历史", icon: History },
    ],
  },
]

export function Shell({ children, blockedCount }: { children: React.ReactNode; blockedCount: number }) {
  const pathname = usePathname()
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href))

  return (
    <div className="flex min-h-svh bg-background">
      <aside className="sticky top-0 flex h-svh w-14 shrink-0 flex-col border-r bg-sidebar lg:w-60">
        <div className="flex h-14 items-center gap-2.5 border-b px-3.5 lg:px-4">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Database className="size-4" aria-hidden />
          </span>
          <div className="hidden min-w-0 lg:block">
            <p className="truncate text-sm font-semibold leading-tight">远帆智慧中台</p>
            <p className="truncate text-xs leading-tight text-muted-foreground">数据中台 · 补货 Agent</p>
          </div>
        </div>
        <nav aria-label="主导航" className="flex-1 overflow-y-auto px-2 py-3">
          {groups.map((group) => (
            <div key={group.label} className="mb-4">
              <p className="mb-1 hidden px-2 text-xs font-medium text-muted-foreground lg:block">{group.label}</p>
              <ul className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const active = isActive(item.href)
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        title={item.title}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "relative flex h-9 items-center justify-center gap-2.5 rounded-md text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:justify-start lg:px-2.5",
                          active && "bg-primary/10 font-medium text-primary hover:bg-primary/10 hover:text-primary",
                        )}
                      >
                        <item.icon className="size-4 shrink-0" aria-hidden />
                        <span className="hidden lg:inline">{item.title}</span>
                        {"alert" in item && item.alert && blockedCount > 0 && (
                          <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-medium text-white lg:static lg:ml-auto lg:size-auto lg:min-w-5 lg:px-1.5">
                            {blockedCount}
                          </span>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="hidden border-t p-3 lg:block">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Activity className="size-3.5 text-success" aria-hidden />
            <span>DEMO 合成数据 · 截至 2026-11-12</span>
          </div>
        </div>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
