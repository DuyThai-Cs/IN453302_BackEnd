import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Download,
  LineChart,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react'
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
import { useStore, vnd } from '@/store'
import { useLoad } from '@/useLoad'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
  ORDER_STATUS_META,
  compactVnd,
  formatHeroDate,
  openAdminFile,
  sendAdmin,
  shortDate,
  shortDayMonth,
} from './adminUtils'

const DEFAULT_TASKS = [
  { id: 't1', title: 'Kiểm tra & đóng gói đơn đã thanh toán', assignee: 'Admin', due: 'Hôm nay', done: false },
  { id: 't2', title: 'Chụp ảnh & đăng lô áo khoác denim mới', assignee: 'Kho hàng', due: 'Ngày mai', done: false },
  { id: 't3', title: 'Đối soát giao dịch QR tuần này', assignee: 'Kế toán', due: 'Thứ 6', done: false },
  { id: 't4', title: 'Xuất báo cáo doanh thu CSV cuối tháng', assignee: 'Admin', due: 'Cuối tháng', done: true },
]

function loadSavedTasks() {
  try {
    const raw = localStorage.getItem('mtk_admin_tasks')
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore storage errors
  }
  return DEFAULT_TASKS
}

function DonutGauge({ percent, color, label, sublabel }) {
  const safe = Math.max(0, Math.min(100, Math.round(percent || 0)))
  const r = 24
  const c = 2 * Math.PI * r
  const offset = c - (safe / 100) * c
  return (
    <div className="flex items-center gap-3.5">
      <div className="relative h-14 w-14 shrink-0">
        <svg viewBox="0 0 60 60" className="h-full w-full -rotate-90">
          <circle cx="30" cy="30" r={r} fill="none" stroke="currentColor" strokeWidth="5.5" className="text-slate-200 dark:text-slate-700" />
          <motion.circle
            cx="30"
            cy="30"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={c}
            initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.75, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-foreground">
          {safe}%
        </div>
      </div>
      <div className="min-w-0 leading-tight">
        <p className="text-[13.5px] font-semibold text-foreground truncate">{label}</p>
        <p className="mt-0.5 text-xs text-muted-foreground truncate">{sublabel}</p>
      </div>
    </div>
  )
}

function KpiCard({ title, value, unit, badgeText, badgeClass, footText, icon: Icon, iconWrapClass, glowClass, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay }}
      className={cn('admin-card p-5 flex flex-col justify-between gap-4 transition-shadow hover:shadow-md', glowClass)}
    >
      <div className="flex items-center gap-3">
        <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', iconWrapClass)}>
          <Icon className="h-[18px] w-[18px]" />
        </div>
        <span className="text-[13.5px] font-medium text-muted-foreground truncate">{title}</span>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="admin-display flex items-baseline gap-1 min-w-0">
          <span className="text-[32px] font-bold leading-none tracking-tight text-foreground">{value}</span>
          {unit && <span className="text-sm font-semibold text-muted-foreground">{unit}</span>}
        </div>
        <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap', badgeClass)}>
          {badgeText}
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-xs text-muted-foreground border-t border-border/50 pt-3">
        <span className="truncate">{footText}</span>
      </div>
    </motion.div>
  )
}

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-border bg-card px-3.5 py-2.5 shadow-lg text-xs">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="text-muted-foreground flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span>{entry.name}:</span>
          <b className="text-foreground">
            {entry.dataKey === 'revenue' ? vnd(entry.value) : entry.value}
          </b>
        </p>
      ))}
    </div>
  )
}

export function DashboardView() {
  const { name } = useStore()
  const [stats] = useLoad('admin/stats')
  const [orders, reloadOrders] = useLoad('admin/orders')
  const [users] = useLoad('admin/users')
  const [cats] = useLoad('categories')

  const [tasks, setTasks] = useState(loadSavedTasks)
  const [taskFilter, setTaskFilter] = useState('all')
  const [taskDialog, setTaskDialog] = useState(false)
  const [newTask, setNewTask] = useState({ title: '', assignee: 'Admin', due: 'Hôm nay' })
  const [showOrdersChart, setShowOrdersChart] = useState(false)

  const persistTasks = (next) => {
    setTasks(next)
    try {
      localStorage.setItem('mtk_admin_tasks', JSON.stringify(next))
    } catch {
      // ignore storage errors
    }
  }

  const toggleTask = (id) =>
    persistTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))

  const removeTask = (id) => persistTasks(tasks.filter((t) => t.id !== id))

  const addTask = (e) => {
    e.preventDefault()
    if (!newTask.title.trim()) return
    persistTasks([
      { id: 't' + Date.now(), title: newTask.title.trim(), assignee: newTask.assignee.trim() || 'Admin', due: newTask.due.trim() || 'Hôm nay', done: false },
      ...tasks,
    ])
    setNewTask({ title: '', assignee: 'Admin', due: 'Hôm nay' })
    setTaskDialog(false)
  }

  const computed = useMemo(() => {
    const rev = Number(stats?.summary?.revenue || 0)
    const paidOrders = Number(stats?.summary?.orders || 0)
    const inventory = stats?.inventory || []
    const inStock = Number(inventory.find((i) => i.status === 'còn hàng')?.products || 0)
    const outStock = Number(inventory.find((i) => i.status === 'hết hàng')?.products || 0)
    const totalProducts = inStock + outStock

    const byStatus = stats?.byStatus || []
    const totalOrdersAll = byStatus.reduce((s, x) => s + Number(x.orders || 0), 0)
    const countOf = (st) => Number(byStatus.find((x) => x.order_status === st)?.orders || 0)
    const paidAndDone = countOf('paid') + countOf('shipping') + countOf('completed')
    const cancelledCount = countOf('cancelled')
    const pendingCount = countOf('pending_payment')

    const chartData = (stats?.revenueByDay || []).map((x) => ({
      day: shortDayMonth(x.day),
      revenue: Number(x.revenue || 0),
      orders: Number(x.orders || 0),
    }))

    const peakDay = chartData.reduce((best, cur) => (cur.revenue > (best?.revenue || 0) ? cur : best), null)
    const avgOrderVal = paidOrders > 0 ? Math.round(rev / paidOrders) : 0

    // Category distribution for the Adminator "Site visits" style card
    const rawCatRev = stats?.revenueByCategory || []
    const totalCatRev = rawCatRev.reduce((s, c) => s + Number(c.revenue || 0), 0)
    const catBars =
      rawCatRev.length > 0
        ? rawCatRev.slice(0, 4).map((c, idx) => ({
            name: c.category,
            value: Number(c.revenue || 0),
            display: vnd(c.revenue),
            pct: totalCatRev > 0 ? (Number(c.revenue || 0) / totalCatRev) * 100 : 0,
            color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
          }))
        : (cats || []).slice(0, 4).map((c, idx) => ({
            name: c.name,
            value: 0,
            display: 'Chưa có đơn',
            pct: 0,
            color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
          }))

    const statusBarData = ['pending_payment', 'paid', 'shipping', 'completed', 'cancelled'].map((key) => ({
      key,
      name: ORDER_STATUS_META[key].label,
      orders: countOf(key),
      color: ORDER_STATUS_META[key].color,
    }))

    return {
      rev,
      paidOrders,
      inStock,
      outStock,
      totalProducts,
      totalOrdersAll,
      paidAndDone,
      cancelledCount,
      pendingCount,
      inStockPct: totalProducts > 0 ? (inStock / totalProducts) * 100 : 0,
      paidPct: totalOrdersAll > 0 ? (paidAndDone / totalOrdersAll) * 100 : 0,
      cancelPct: totalOrdersAll > 0 ? (cancelledCount / totalOrdersAll) * 100 : 0,
      chartData,
      peakDay,
      avgOrderVal,
      catBars,
      statusBarData,
    }
  }, [stats, cats])

  const filteredTasks = tasks.filter((t) => {
    if (taskFilter === 'open') return !t.done
    if (taskFilter === 'done') return t.done
    return true
  })
  const openTasksCount = tasks.filter((t) => !t.done).length
  const doneTasksCount = tasks.filter((t) => t.done).length

  const revCompact = compactVnd(computed.rev)
  const firstName = (name || 'Admin').trim().split(/\s+/).slice(-1)[0]

  const quickUpdateStatus = (orderId, status) =>
    sendAdmin(`admin/orders/${orderId}/status`, 'PUT', { status }, reloadOrders, 'Đã cập nhật trạng thái đơn')

  if (!stats) {
    return (
      <div className="space-y-5">
        <div className="h-20 rounded-2xl bg-card border border-border animate-pulse" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-card border border-border animate-pulse" />
          ))}
        </div>
        <div className="h-56 rounded-2xl bg-card border border-border animate-pulse" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Hero Greeting Header — matching Adminator v4.5.1 */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-muted-foreground">
            {formatHeroDate()}
          </p>
          <h1 className="admin-display text-3xl font-bold tracking-tight text-foreground sm:text-[34px]">
            Chào mừng trở lại, <span className="text-blue-600 dark:text-blue-400">{firstName}</span>
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Doanh thu 30 ngày đạt <b className="text-emerald-600 dark:text-emerald-400">{vnd(computed.rev)}</b> với{' '}
            <b className="text-foreground">{computed.paidOrders}</b> đơn đã thanh toán. Hiện còn{' '}
            <b className="text-foreground">{computed.pendingCount}</b> đơn chờ thanh toán và{' '}
            <b className="text-foreground">{computed.inStock}</b> sản phẩm sẵn kho.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild className="bg-card rounded-xl h-9 px-3.5">
            <a href="#/admin/products">
              <SlidersHorizontal className="h-3.5 w-3.5" /> Quản lý kho
            </a>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => openAdminFile('admin/reports/sales.csv', 'bao-cao-doanh-thu.csv')}
            className="bg-card rounded-xl h-9 px-3.5"
          >
            <Download className="h-3.5 w-3.5" /> Xuất CSV
          </Button>
          <Button size="sm" asChild className="rounded-xl h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20">
            <a href="#/admin/reports">
              <LineChart className="h-3.5 w-3.5" /> Báo cáo doanh thu
            </a>
          </Button>
        </div>
      </section>

      {/* Row 1 — 4 KPI Cards with pastel corner glows */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Doanh thu 30 ngày"
          value={revCompact.val}
          unit={revCompact.unit}
          icon={Wallet}
          iconWrapClass="bg-emerald-100/80 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400"
          glowClass="kpi-glow-emerald"
          badgeText={<><ArrowUpRight className="h-3 w-3" /> 30 ngày</>}
          badgeClass="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
          footText={`Tổng chính xác: ${vnd(computed.rev)}`}
          delay={0}
        />
        <KpiCard
          title="Đơn đã thanh toán"
          value={computed.paidOrders}
          unit="đơn"
          icon={ShoppingBag}
          iconWrapClass="bg-rose-100/80 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400"
          glowClass="kpi-glow-rose"
          badgeText={computed.pendingCount > 0 ? `${computed.pendingCount} chờ TT` : 'Ổn định'}
          badgeClass="bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300"
          footText={`Tổng đơn phát sinh: ${computed.totalOrdersAll} đơn`}
          delay={0.05}
        />
        <KpiCard
          title="Sản phẩm còn hàng"
          value={computed.inStock}
          unit="sp"
          icon={Package}
          iconWrapClass="bg-purple-100/80 text-purple-600 dark:bg-purple-500/20 dark:text-purple-400"
          glowClass="kpi-glow-purple"
          badgeText={`${Math.round(computed.inStockPct)}% kho`}
          badgeClass="bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300"
          footText={`Hết hàng: ${computed.outStock} / ${computed.totalProducts} sản phẩm`}
          delay={0.1}
        />
        <KpiCard
          title="Tài khoản người dùng"
          value={users?.length ?? '—'}
          unit="tk"
          icon={Users}
          iconWrapClass="bg-sky-100/80 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400"
          glowClass="kpi-glow-blue"
          badgeText={<><Minus className="h-3 w-3" /> hoạt động</>}
          badgeClass="bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"
          footText={`${(users || []).filter((u) => u.role === 'customer').length} khách hàng · ${(users || []).filter((u) => u.role === 'admin').length} admin`}
          delay={0.15}
        />
      </div>

      {/* Row 2 — Full-width Category & Metrics Card (mirrors Adminator Geography · Site visits) */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.12 }}
        className="admin-card p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-muted-foreground">PHÂN TÍCH DANH MỤC</p>
            <h2 className="mt-1 text-lg font-bold text-foreground">Doanh thu theo danh mục & sức khỏe kho</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {computed.totalProducts} sản phẩm trên {cats?.length || 0} danh mục · {computed.paidOrders} đơn đã ghi nhận doanh thu
            </p>
          </div>
          <a href="#/admin/products" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">
            Xem sản phẩm <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* 4 Regional/Category Progress Bars */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 pb-6 border-b border-border/70">
          {computed.catBars.map((bar) => (
            <div key={bar.name} className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: bar.color }} />
                <span className="capitalize text-blue-600 dark:text-blue-400 truncate">{bar.name}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="admin-display text-xl font-bold text-foreground">{bar.display}</span>
                <span className="text-[11px] font-medium text-muted-foreground">{bar.pct.toFixed(1)}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(bar.pct > 0 ? 4 : 0, Math.min(100, bar.pct))}%` }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: bar.color }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* 3 Circular Donut Gauges */}
        <div className="grid gap-6 pt-6 sm:grid-cols-3">
          <DonutGauge
            percent={computed.inStockPct}
            color="#ef4444"
            label="Tỷ lệ còn hàng"
            sublabel={`${computed.inStock}/${computed.totalProducts} sản phẩm sẵn bán`}
          />
          <DonutGauge
            percent={computed.paidPct}
            color="#0ea5e9"
            label="Đơn đã thanh toán"
            sublabel={`${computed.paidAndDone}/${computed.totalOrdersAll} tổng đơn hàng`}
          />
          <DonutGauge
            percent={computed.cancelPct}
            color="#f59e0b"
            label="Tỷ lệ đơn hủy"
            sublabel={`${computed.cancelledCount} đơn đã hủy trong 30 ngày`}
          />
        </div>
      </motion.section>

      {/* Row 3 — Monthly Stats Chart (Left) & Tasks Checklist (Right) */}
      <div className="grid gap-6 xl:grid-cols-2">
        {/* Revenue Area Chart Card */}
        <section className="admin-card p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-muted-foreground">HIỆU SUẤT</p>
              <h2 className="mt-1 text-lg font-bold text-foreground">Thống kê 30 ngày</h2>
            </div>
            <Select value={showOrdersChart ? 'orders' : 'revenue'} onValueChange={(v) => setShowOrdersChart(v === 'orders')}>
              <SelectTrigger className="w-40 h-8 text-xs rounded-lg">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="revenue">Doanh thu (đ)</SelectItem>
                <SelectItem value="orders">Số đơn hàng</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="h-[230px] w-full">
            {computed.chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={computed.chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="mtkRevenueFill" x1="0" y1="0" x2="0" y2="1">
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
                    tickFormatter={(v) => (showOrdersChart ? v : compactVnd(v).val + (v >= 1000 ? compactVnd(v).unit : ''))}
                  />
                  <RechartsTooltip content={<ChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey={showOrdersChart ? 'orders' : 'revenue'}
                    name={showOrdersChart ? 'Số đơn' : 'Doanh thu'}
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    fill="url(#mtkRevenueFill)"
                    activeDot={{ r: 5, fill: '#2563eb', stroke: '#fff', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center rounded-xl border border-dashed border-border bg-muted/30 text-sm text-muted-foreground">
                Chưa có dữ liệu doanh thu trong 30 ngày gần nhất
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-border/70 pt-4">
            <div>
              <p className="text-[11px] text-muted-foreground">Tổng doanh thu</p>
              <p className="mt-0.5 text-sm font-bold text-foreground truncate">{vnd(computed.rev)}</p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Trung bình/đơn</p>
              <p className="mt-0.5 text-sm font-bold text-foreground truncate">{vnd(computed.avgOrderVal)}</p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Ngày cao nhất</p>
              <p className="mt-0.5 text-sm font-bold text-emerald-600 dark:text-emerald-400 truncate">
                {computed.peakDay ? computed.peakDay.day : '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Số ngày có đơn</p>
              <p className="mt-0.5 text-sm font-bold text-foreground">{computed.chartData.length} ngày</p>
            </div>
          </div>
        </section>

        {/* Interactive Tasks Card (mirrors Adminator Tasks widget) */}
        <section className="admin-card p-6 flex flex-col">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-foreground">Công việc</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {openTasksCount} đang mở · {doneTasksCount} hoàn tất
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setTaskDialog(true)} className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/15">
              Thêm việc <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="flex items-center justify-between gap-2 mb-3">
            <Select value={taskFilter} onValueChange={setTaskFilter}>
              <SelectTrigger className="w-40 h-8 text-xs rounded-lg">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả công việc</SelectItem>
                <SelectItem value="open">Đang mở</SelectItem>
                <SelectItem value="done">Đã hoàn tất</SelectItem>
              </SelectContent>
            </Select>
            <a href="#/admin/orders" className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
              Xem đơn hàng
            </a>
          </div>

          <div className="divide-y divide-border/70 flex-1">
            {filteredTasks.map((t) => (
              <div key={t.id} className="group flex items-center gap-3 py-3">
                <Checkbox checked={t.done} onCheckedChange={() => toggleTask(t.id)} aria-label={t.title} />
                <div className="min-w-0 flex-1">
                  <p className={cn('text-[13.5px] font-medium truncate', t.done ? 'line-through text-muted-foreground' : 'text-foreground')}>
                    {t.title}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{t.assignee}</p>
                </div>
                <span className="hidden sm:inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-600 dark:bg-blue-500/15 dark:text-blue-400 shrink-0">
                  <Calendar className="h-3 w-3" /> {t.due}
                </span>
                <button
                  type="button"
                  onClick={() => removeTask(t.id)}
                  className="opacity-0 group-hover:opacity-100 rounded-md p-1 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition cursor-pointer"
                  aria-label="Xóa việc"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {filteredTasks.length === 0 && (
              <p className="py-10 text-center text-xs text-muted-foreground">Không có công việc nào trong mục này.</p>
            )}
          </div>
        </section>
      </div>

      {/* Row 4 — Commerce Sales Report (Left) & Order Status Chart (Right) */}
      <div className="grid gap-6 xl:grid-cols-2">
        {/* Top Products / Sales Report Card */}
        <section className="admin-card overflow-hidden flex flex-col">
          <div className="p-6 pb-4">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-muted-foreground">THƯƠNG MẠI</p>
            <h2 className="mt-1 text-lg font-bold text-foreground">Báo cáo bán chạy</h2>
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-muted/60 px-4 py-3 border border-border/60">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">DOANH THU 30 NGÀY</p>
                <p className="text-xs text-muted-foreground mt-0.5">{computed.paidOrders} đơn hàng đã thanh toán</p>
              </div>
              <p className="admin-display text-xl font-bold text-foreground">{vnd(computed.rev)}</p>
            </div>
          </div>

          <div className="flex-1 px-2">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead className="text-right">SL</TableHead>
                  <TableHead className="text-right">Doanh thu</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(stats.topProducts || []).slice(0, 5).map((p) => (
                  <TableRow key={p.product_id}>
                    <TableCell className="font-medium text-blue-600 dark:text-blue-400">{p.product_name}</TableCell>
                    <TableCell className="text-right text-muted-foreground">{p.qty}</TableCell>
                    <TableCell className="text-right font-semibold text-foreground">{vnd(p.revenue)}</TableCell>
                  </TableRow>
                ))}
                {(!stats.topProducts || stats.topProducts.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center py-8 text-xs text-muted-foreground">
                      Chưa có sản phẩm bán ra trong 30 ngày qua.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <div className="border-t border-border/70 px-6 py-3.5 text-center">
            <a href="#/admin/reports" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">
              Xem báo cáo chi tiết <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </section>

        {/* Order Status Breakdown Card */}
        <section className="admin-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-muted-foreground">VẬN HÀNH</p>
              <h2 className="mt-1 text-lg font-bold text-foreground">Phân bố trạng thái đơn hàng</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Tổng hợp toàn bộ {computed.totalOrdersAll} đơn hàng trong 30 ngày</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>

          <div className="h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={computed.statusBarData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 10.5, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <RechartsTooltip content={<ChartTooltip />} />
                <Bar dataKey="orders" name="Số đơn" radius={[8, 8, 0, 0]} maxBarSize={42}>
                  {computed.statusBarData.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {computed.statusBarData.map((s) => (
              <div key={s.key} className="rounded-xl border border-border/70 bg-muted/40 px-2.5 py-2 text-center">
                <p className="text-[10px] font-medium text-muted-foreground truncate">{s.name}</p>
                <p className="admin-display mt-0.5 text-lg font-bold" style={{ color: s.color }}>
                  {s.orders}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Row 5 — Full-width Recent Orders Card */}
      <section className="admin-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-6 pb-4">
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-muted-foreground">CẬP NHẬT MỚI NHẤT</p>
            <h2 className="mt-1 text-lg font-bold text-foreground">Đơn hàng gần đây</h2>
          </div>
          <a href="#/admin/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">
            Quản lý tất cả <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead>Mã đơn</TableHead>
              <TableHead>Khách nhận</TableHead>
              <TableHead>Ngày đặt</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">Tổng tiền</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(orders || []).slice(0, 6).map((o) => {
              const meta = ORDER_STATUS_META[o.order_status] || { label: o.order_status, variant: 'secondary' }
              return (
                <TableRow key={o.order_id}>
                  <TableCell className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">{o.order_code}</TableCell>
                  <TableCell>
                    <p className="font-medium text-foreground text-sm">{o.receiver_name}</p>
                    <p className="text-[11px] text-muted-foreground">{o.receiver_phone}</p>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{shortDate(o.order_date)}</TableCell>
                  <TableCell>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-semibold text-foreground">{vnd(o.total_amount)}</TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {o.order_status === 'paid' && (
                        <Button size="sm" variant="outline" className="h-7 text-xs px-2.5" onClick={() => quickUpdateStatus(o.order_id, 'shipping')}>
                          Giao hàng
                        </Button>
                      )}
                      {o.order_status === 'shipping' && (
                        <Button size="sm" variant="outline" className="h-7 text-xs px-2.5" onClick={() => quickUpdateStatus(o.order_id, 'completed')}>
                          Hoàn tất
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="h-7 text-xs px-2.5" asChild>
                        <a href="#/admin/orders">Chi tiết</a>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
            {orders && orders.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                  Chưa có đơn hàng nào.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </section>

      {/* Add Task Dialog */}
      <Dialog open={taskDialog} onOpenChange={setTaskDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Thêm công việc mới</DialogTitle>
            <DialogDescription>Ghi chú nhanh các đầu việc vận hành cửa hàng (lưu trên trình duyệt).</DialogDescription>
          </DialogHeader>
          <form onSubmit={addTask} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="task-title">Nội dung công việc</Label>
              <Input
                id="task-title"
                required
                placeholder="VD: Kiểm tra lô hàng mới về..."
                value={newTask.title}
                onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="task-assignee">Phụ trách</Label>
                <Input
                  id="task-assignee"
                  value={newTask.assignee}
                  onChange={(e) => setNewTask({ ...newTask, assignee: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="task-due">Hạn hoàn thành</Label>
                <Input
                  id="task-due"
                  value={newTask.due}
                  onChange={(e) => setNewTask({ ...newTask, due: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTaskDialog(false)}>
                Hủy
              </Button>
              <Button type="submit">Thêm công việc</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
