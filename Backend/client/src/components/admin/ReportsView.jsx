import { useMemo, useState } from 'react'
import { CalendarRange, Download, ShoppingBag, TrendingUp, Wallet } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { vnd } from '@/store'
import { useLoad } from '@/useLoad'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  CATEGORY_COLORS,
  compactVnd,
  isoDateInput,
  openAdminFile,
  shortDayMonth,
} from './adminUtils'

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-border bg-card px-3.5 py-2.5 shadow-lg text-xs">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="text-muted-foreground flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span>{entry.name}:</span>
          <b className="text-foreground">{vnd(entry.value)}</b>
        </p>
      ))}
    </div>
  )
}

export function ReportsView() {
  const defaultTo = useMemo(() => new Date(), [])
  const defaultFrom = useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() - 30)
    return d
  }, [])

  const [from, setFrom] = useState(isoDateInput(defaultFrom))
  const [to, setTo] = useState(isoDateInput(defaultTo))

  const qs = useMemo(() => {
    const p = new URLSearchParams()
    if (from) p.set('from', from)
    if (to) p.set('to', to + 'T23:59:59')
    return p.toString()
  }, [from, to])

  const [stats] = useLoad(`admin/stats?${qs}`)

  const chartData = useMemo(
    () =>
      (stats?.revenueByDay || []).map((x) => ({
        day: shortDayMonth(x.day),
        revenue: Number(x.revenue || 0),
      })),
    [stats],
  )

  const catData = useMemo(
    () =>
      (stats?.revenueByCategory || []).map((c, idx) => ({
        name: c.category,
        revenue: Number(c.revenue || 0),
        color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
      })),
    [stats],
  )

  const rev = Number(stats?.summary?.revenue || 0)
  const ordersCount = Number(stats?.summary?.orders || 0)
  const avg = ordersCount > 0 ? Math.round(rev / ordersCount) : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-muted-foreground">THƯƠNG MẠI</p>
          <h1 className="admin-display mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Báo cáo doanh thu
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Phân tích hiệu suất kinh doanh theo khoảng thời gian tùy chọn và xuất file CSV
          </p>
        </div>
        <Button
          onClick={() => openAdminFile(`admin/reports/sales.csv?${qs}`, `bao-cao-${from}_${to}.csv`)}
          className="rounded-xl h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20"
        >
          <Download className="h-4 w-4" /> Xuất CSV theo kỳ
        </Button>
      </div>

      {/* Date Range Filter */}
      <div className="admin-card p-4 flex flex-wrap items-end gap-4">
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground pb-2">
          <CalendarRange className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span>Khoảng thời gian</span>
        </div>
        <div className="space-y-1">
          <Label htmlFor="rep-from" className="text-xs text-muted-foreground">Từ ngày</Label>
          <Input id="rep-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="rep-to" className="text-xs text-muted-foreground">Đến ngày</Label>
          <Input id="rep-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
        </div>
        <div className="flex gap-1.5 pb-0.5">
          {[
            { label: '7 ngày', days: 7 },
            { label: '30 ngày', days: 30 },
            { label: '90 ngày', days: 90 },
          ].map((preset) => (
            <Button
              key={preset.days}
              variant="outline"
              size="sm"
              className="h-9 text-xs"
              onClick={() => {
                const end = new Date()
                const start = new Date()
                start.setDate(end.getDate() - preset.days)
                setFrom(isoDateInput(start))
                setTo(isoDateInput(end))
              }}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="admin-card kpi-glow-emerald p-5 flex items-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100/80 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Doanh thu kỳ chọn</p>
            <p className="admin-display text-2xl font-bold text-foreground">{vnd(rev)}</p>
          </div>
        </div>
        <div className="admin-card kpi-glow-blue p-5 flex items-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100/80 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Đơn đã thanh toán</p>
            <p className="admin-display text-2xl font-bold text-foreground">{ordersCount} đơn</p>
          </div>
        </div>
        <div className="admin-card kpi-glow-purple p-5 flex items-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100/80 text-purple-600 dark:bg-purple-500/20 dark:text-purple-400">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Giá trị đơn TB</p>
            <p className="admin-display text-2xl font-bold text-foreground">{vnd(avg)}</p>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="admin-card p-6">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-muted-foreground">XU HƯỚNG</p>
          <h2 className="mt-1 mb-4 text-lg font-bold text-foreground">Doanh thu theo ngày</h2>
          <div className="h-[260px] w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="reportFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                    axisLine={false}
                    tickLine={false}
                    width={54}
                    tickFormatter={(v) => compactVnd(v).val + (v >= 1000 ? compactVnd(v).unit : '')}
                  />
                  <RechartsTooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="revenue" name="Doanh thu" stroke="#2563eb" strokeWidth={2.5} fill="url(#reportFill)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center rounded-xl border border-dashed border-border bg-muted/30 text-xs text-muted-foreground">
                Không có dữ liệu doanh thu trong khoảng thời gian này
              </div>
            )}
          </div>
        </section>

        <section className="admin-card p-6">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-muted-foreground">DANH MỤC</p>
          <h2 className="mt-1 mb-4 text-lg font-bold text-foreground">Doanh thu theo danh mục</h2>
          <div className="h-[260px] w-full">
            {catData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={catData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                    axisLine={false}
                    tickLine={false}
                    width={54}
                    tickFormatter={(v) => compactVnd(v).val + (v >= 1000 ? compactVnd(v).unit : '')}
                  />
                  <RechartsTooltip content={<ChartTooltip />} />
                  <Bar dataKey="revenue" name="Doanh thu" radius={[8, 8, 0, 0]} maxBarSize={48}>
                    {catData.map((c) => (
                      <Cell key={c.name} fill={c.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center rounded-xl border border-dashed border-border bg-muted/30 text-xs text-muted-foreground">
                Chưa có doanh thu danh mục trong kỳ
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Tables */}
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="admin-card overflow-hidden">
          <div className="p-5 pb-3">
            <h2 className="text-base font-bold text-foreground">Top sản phẩm bán chạy</h2>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Sản phẩm</TableHead>
                <TableHead className="text-right">SL bán</TableHead>
                <TableHead className="text-right">Doanh thu</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(stats?.topProducts || []).map((p) => (
                <TableRow key={p.product_id}>
                  <TableCell className="font-medium text-foreground">{p.product_name}</TableCell>
                  <TableCell className="text-right text-muted-foreground">{p.qty}</TableCell>
                  <TableCell className="text-right font-semibold text-foreground">{vnd(p.revenue)}</TableCell>
                </TableRow>
              ))}
              {stats && (!stats.topProducts || stats.topProducts.length === 0) && (
                <TableRow>
                  <TableCell colSpan={3} className="py-8 text-center text-xs text-muted-foreground">
                    Chưa có dữ liệu
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </section>

        <section className="admin-card overflow-hidden">
          <div className="p-5 pb-3">
            <h2 className="text-base font-bold text-foreground">Chi tiết theo danh mục</h2>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Danh mục</TableHead>
                <TableHead className="text-right">Tỷ trọng</TableHead>
                <TableHead className="text-right">Doanh thu</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {catData.map((c) => {
                const share = rev > 0 ? ((c.revenue / rev) * 100).toFixed(1) : '0.0'
                return (
                  <TableRow key={c.name}>
                    <TableCell className="font-medium capitalize text-foreground">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                        <span>{c.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">{share}%</TableCell>
                    <TableCell className="text-right font-semibold text-foreground">{vnd(c.revenue)}</TableCell>
                  </TableRow>
                )
              })}
              {stats && catData.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="py-8 text-center text-xs text-muted-foreground">
                    Chưa có dữ liệu
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </section>
      </div>
    </div>
  )
}
