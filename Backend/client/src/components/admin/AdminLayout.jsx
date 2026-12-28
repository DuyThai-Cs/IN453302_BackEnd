import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Download,
  ExternalLink,
  Home,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShoppingBag,
  Store,
  Sun,
  UserCircle,
  Users,
  X,
} from 'lucide-react'
import { useStore, vnd } from '@/store'
import { useLoad } from '@/useLoad'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { getInitials, openAdminFile } from './adminUtils'

const NAV_GROUPS = [
  {
    label: 'QUẢN TRỊ',
    items: [
      { id: 'stats', title: 'Tổng quan', icon: LayoutDashboard, href: '#/admin/stats' },
      { id: 'reports', title: 'Báo cáo doanh thu', icon: LineChart, href: '#/admin/reports', badge: 'CSV', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30' },
    ],
  },
  {
    label: 'VẬN HÀNH',
    items: [
      { id: 'products', title: 'Sản phẩm', icon: Package, href: '#/admin/products' },
      { id: 'orders', title: 'Đơn hàng', icon: ShoppingBag, href: '#/admin/orders' },
      { id: 'users', title: 'Người dùng', icon: Users, href: '#/admin/users' },
    ],
  },
  {
    label: 'CỬA HÀNG',
    items: [
      { id: 'storefront', title: 'Xem trang bán hàng', icon: Store, href: '#/', external: true, badge: 'SHOP', badgeClass: 'bg-blue-600 text-white border-blue-600' },
      { id: 'profile', title: 'Hồ sơ cá nhân', icon: UserCircle, href: '#/profile', external: true },
    ],
  },
]

const TAB_LABELS = {
  stats: 'Tổng quan',
  reports: 'Báo cáo doanh thu',
  products: 'Sản phẩm',
  orders: 'Đơn hàng',
  users: 'Người dùng',
}

export function AdminLayout({ activeTab, children }) {
  const { name, logout } = useStore()
  const [orders] = useLoad('admin/orders')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [moreOpen, setMoreOpen] = useState(true)
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('mtk_admin_theme') === 'dark'
    } catch {
      return false
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('mtk_admin_theme', dark ? 'dark' : 'light')
    } catch {
      // ignore storage errors
    }
  }, [dark])

  // Keyboard shortcut Ctrl+K / Cmd+K for Adminator command palette
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const pendingOrders = useMemo(
    () => (orders || []).filter((o) => o.order_status === 'pending_payment' || o.order_status === 'paid'),
    [orders],
  )

  const quickCommands = useMemo(() => {
    const base = [
      { label: 'Tổng quan (Dashboard)', desc: 'KPI, biểu đồ doanh thu & công việc', href: '#/admin/stats', icon: LayoutDashboard },
      { label: 'Báo cáo doanh thu', desc: 'Phân tích theo khoảng thời gian & xuất CSV', href: '#/admin/reports', icon: LineChart },
      { label: 'Quản lý sản phẩm', desc: 'Thêm, sửa, xóa & cập nhật tồn kho', href: '#/admin/products', icon: Package },
      { label: 'Quản lý đơn hàng', desc: 'Xử lý giao hàng, hoàn tất & hóa đơn', href: '#/admin/orders', icon: ShoppingBag },
      { label: 'Quản lý người dùng', desc: 'Danh sách tài khoản khách hàng & admin', href: '#/admin/users', icon: Users },
      { label: 'Xuất báo cáo CSV', desc: 'Tải bao-cao-doanh-thu.csv về máy', action: () => openAdminFile('admin/reports/sales.csv', 'bao-cao-doanh-thu.csv'), icon: Download },
      { label: 'Về trang bán hàng', desc: 'Quay lại giao diện SHOP MTK', href: '#/', icon: Home },
    ]
    const q = searchQuery.trim().toLowerCase()
    if (!q) return base
    return base.filter((item) => item.label.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q))
  }, [searchQuery])

  const initials = getInitials(name)
  const firstLetter = (name || 'A').trim().slice(0, 1).toUpperCase()

  const SidebarContent = ({ isMobile = false }) => {
    const compact = !isMobile && collapsed
    return (
      <div className="flex h-full flex-col bg-[var(--sidebar)] text-[var(--sidebar-foreground)] border-r border-border">
        {/* Brand Header */}
        <div className={cn('flex h-16 shrink-0 items-center justify-between px-4 border-b border-border/60', compact && 'justify-center px-2')}>
          <a href="#/admin/stats" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white font-extrabold text-lg shadow-sm shadow-blue-600/25">
              M
            </div>
            {!compact && (
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[15px] font-bold tracking-tight text-foreground">SHOP MTK</p>
                <p className="truncate font-mono text-[10px] text-muted-foreground">v4.5.1 · admin</p>
              </div>
            )}
          </a>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted cursor-pointer"
              aria-label="Đóng menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 no-scrollbar">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!compact && (
                <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.09em] text-muted-foreground/80">
                  {group.label}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon
                  const isActive = !item.external && activeTab === item.id
                  const linkEl = (
                    <a
                      key={item.id}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium transition-colors',
                        compact && 'justify-center px-2',
                        isActive
                          ? 'bg-blue-50 text-blue-600 font-semibold dark:bg-blue-500/15 dark:text-blue-400'
                          : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground',
                      )}
                    >
                      {isActive && (
                        <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-blue-600 dark:bg-blue-400" />
                      )}
                      <Icon className={cn('h-[18px] w-[18px] shrink-0', isActive ? 'text-blue-600 dark:text-blue-400' : 'text-muted-foreground group-hover:text-foreground')} />
                      {!compact && (
                        <>
                          <span className="truncate flex-1">{item.title}</span>
                          {item.badge && (
                            <span className={cn('rounded-md border px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase leading-none', item.badgeClass)}>
                              {item.badge}
                            </span>
                          )}
                          {item.id === 'orders' && pendingOrders.length > 0 && (
                            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[10px] font-bold text-white">
                              {pendingOrders.length}
                            </span>
                          )}
                        </>
                      )}
                    </a>
                  )

                  if (compact) {
                    return (
                      <Tooltip key={item.id} delayDuration={100}>
                        <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                        <TooltipContent side="right">{item.title}</TooltipContent>
                      </Tooltip>
                    )
                  }
                  return linkEl
                })}
              </div>
            </div>
          ))}

          {/* Collapsible quick export / system links matching Adminator style */}
          {!compact && (
            <div>
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                className="flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.09em] text-muted-foreground/80 hover:text-foreground cursor-pointer"
              >
                <span>TIỆN ÍCH NHANH</span>
                {moreOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
              </button>
              <AnimatePresence initial={false}>
                {moreOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="overflow-hidden mt-1 space-y-1"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false)
                        openAdminFile('admin/reports/sales.csv', 'bao-cao-doanh-thu.csv')
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground cursor-pointer"
                    >
                      <Download className="h-4 w-4 shrink-0" />
                      <span className="truncate">Xuất CSV doanh thu</span>
                    </button>
                    <a
                      href="classic.html"
                      target="_blank"
                      rel="noreferrer"
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground"
                    >
                      <ExternalLink className="h-4 w-4 shrink-0" />
                      <span className="truncate">Giao diện cổ điển</span>
                    </a>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </nav>

        {/* Pinned Bottom User Profile Switcher */}
        <div className="border-t border-border/70 p-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-xl p-2 text-left transition-colors hover:bg-muted/80 cursor-pointer',
                  compact && 'justify-center p-1.5',
                )}
              >
                <Avatar className="h-8 w-8 rounded-lg shrink-0">
                  <AvatarFallback className="rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-[11px] font-bold text-white">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                {!compact && (
                  <>
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="truncate text-[13px] font-semibold text-foreground">{name || 'Quản trị viên'}</p>
                      <p className="truncate text-[11px] text-muted-foreground">Owner · Admin</p>
                    </div>
                    <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <p className="text-sm font-semibold text-foreground truncate">{name || 'Quản trị viên'}</p>
                <p className="text-xs text-muted-foreground">Quản trị hệ thống SHOP MTK</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <a href="#/profile">
                  <UserCircle /> Hồ sơ cá nhân
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href="#/">
                  <Store /> Về cửa hàng
                </a>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout} className="text-rose-600 focus:text-rose-600 focus:bg-rose-50 dark:focus:bg-rose-500/15">
                <LogOut /> Đăng xuất
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    )
  }

  return (
    <TooltipProvider>
      <div className={cn('admin-shell min-h-screen flex w-full', dark && 'dark')}>
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            'hidden lg:flex flex-col shrink-0 sticky top-0 h-screen transition-[width] duration-200 z-30',
            collapsed ? 'w-[72px]' : 'w-[248px]',
          )}
        >
          <SidebarContent />
        </aside>

        {/* Mobile Drawer Sidebar */}
        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={() => setMobileOpen(false)}
                className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px] lg:hidden"
              />
              <motion.aside
                initial={{ x: -268 }}
                animate={{ x: 0 }}
                exit={{ x: -268 }}
                transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                className="fixed inset-y-0 left-0 z-50 w-[264px] lg:hidden shadow-2xl"
              >
                <SidebarContent isMobile />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main Column */}
        <div className="flex flex-1 flex-col min-w-0">
          {/* Top Navbar */}
          <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-[var(--card)]/90 px-4 backdrop-blur-md lg:px-7">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden cursor-pointer"
                aria-label="Mở menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => setCollapsed((v) => !v)}
                className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                title={collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
                aria-label="Thu gọn/mở rộng sidebar"
              >
                {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              </button>

              <nav className="flex items-center gap-1.5 text-[13.5px] min-w-0">
                <a href="#/admin/stats" className="text-muted-foreground hover:text-foreground hidden sm:inline">
                  Workspace
                </a>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 hidden sm:inline" />
                <span className="truncate font-semibold text-foreground">{TAB_LABELS[activeTab] || 'Tổng quan'}</span>
              </nav>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Search Pill (Ctrl+K) */}
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setSearchOpen(true)
                }}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-muted/60 px-3 text-[13px] text-muted-foreground transition-colors hover:border-slate-300 hover:bg-muted md:w-56 lg:w-64 cursor-pointer"
              >
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden md:inline flex-1 text-left truncate">Tìm kiếm nhanh...</span>
                <kbd className="hidden md:inline-flex items-center rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                  Ctrl K
                </kbd>
              </button>

              {/* Notifications */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Thông báo"
                    className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                  >
                    <Bell className="h-[18px] w-[18px]" />
                    {pendingOrders.length > 0 && (
                      <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-card" />
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80">
                  <DropdownMenuLabel className="flex items-center justify-between">
                    <span>Đơn hàng cần xử lý</span>
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                      {pendingOrders.length}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {pendingOrders.length === 0 ? (
                    <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                      Không có đơn hàng đang chờ xử lý.
                    </div>
                  ) : (
                    <div className="max-h-64 overflow-y-auto">
                      {pendingOrders.slice(0, 6).map((o) => (
                        <DropdownMenuItem key={o.order_id} asChild>
                          <a href="#/admin/orders" className="flex items-start justify-between gap-2 py-2.5">
                            <div className="min-w-0">
                              <p className="font-semibold text-foreground text-xs truncate">{o.order_code}</p>
                              <p className="text-[11px] text-muted-foreground truncate">
                                {o.receiver_name} · {o.order_status === 'paid' ? 'Sẵn sàng giao' : 'Chờ thanh toán'}
                              </p>
                            </div>
                            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                              {vnd(o.total_amount)}
                            </span>
                          </a>
                        </DropdownMenuItem>
                      ))}
                    </div>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild className="justify-center text-xs font-semibold text-blue-600 dark:text-blue-400">
                    <a href="#/admin/orders">Xem tất cả đơn hàng →</a>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Storefront shortcut */}
              <Tooltip delayDuration={150}>
                <TooltipTrigger asChild>
                  <a
                    href="#/"
                    aria-label="Về cửa hàng"
                    className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <Store className="h-[18px] w-[18px]" />
                  </a>
                </TooltipTrigger>
                <TooltipContent>Về cửa hàng</TooltipContent>
              </Tooltip>

              {/* Theme Toggle */}
              <Tooltip delayDuration={150}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => setDark((v) => !v)}
                    aria-label="Đổi giao diện sáng/tối"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                  >
                    {dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
                  </button>
                </TooltipTrigger>
                <TooltipContent>{dark ? 'Giao diện sáng' : 'Giao diện tối'}</TooltipContent>
              </Tooltip>

              {/* User Avatar Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Menu tài khoản"
                    className="ml-0.5 rounded-full focus:outline-none focus:ring-2 focus:ring-ring/40 cursor-pointer"
                  >
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white">
                        {firstLetter}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel className="font-normal">
                    <p className="text-sm font-semibold text-foreground truncate">{name || 'Quản trị viên'}</p>
                    <p className="text-xs text-muted-foreground">Quản trị viên</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <a href="#/profile">
                      <UserCircle /> Hồ sơ cá nhân
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href="#/">
                      <Store /> Xem cửa hàng
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="text-rose-600 focus:text-rose-600 focus:bg-rose-50 dark:focus:bg-rose-500/15">
                    <LogOut /> Đăng xuất
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          {/* Main Scroll Area */}
          <main className="flex-1 px-4 py-6 lg:px-7 lg:py-7">
            <div className="mx-auto w-full max-w-[1440px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                >
                  {children}
                </motion.div>
              </AnimatePresence>
            </div>
          </main>

          {/* Adminator Footer */}
          <footer className="mt-auto border-t border-border/70 px-4 py-4 lg:px-7">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <p>
                © 2026 · <span className="font-semibold text-foreground">SHOP MTK</span> · Giao diện theo{' '}
                <a href="https://preview.colorlib.com/theme/adminator/index.html" target="_blank" rel="noreferrer" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
                  Adminator
                </a>
              </p>
              <p className="font-mono text-[11px]">React · Tailwind · shadcn/ui · Lucide · Framer Motion</p>
            </div>
          </footer>
        </div>

        {/* Command Palette Dialog (Ctrl+K) */}
        <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
          <DialogContent className="p-0 overflow-hidden max-w-md gap-0" hideClose>
            <DialogHeader className="sr-only">
              <DialogTitle>Tìm kiếm nhanh</DialogTitle>
              <DialogDescription>Chuyển nhanh giữa các trang quản trị SHOP MTK</DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
              <Search className="h-4 w-4 text-muted-foreground shrink-0" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Gõ tên trang hoặc tác vụ..."
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
              />
              <Button variant="ghost" size="icon-sm" onClick={() => setSearchOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2 space-y-1">
              {quickCommands.map((cmd) => {
                const Icon = cmd.icon
                return (
                  <button
                    key={cmd.label}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false)
                      if (cmd.action) cmd.action()
                      else if (cmd.href) location.hash = cmd.href
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-muted cursor-pointer"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{cmd.label}</p>
                      <p className="text-xs text-muted-foreground truncate">{cmd.desc}</p>
                    </div>
                  </button>
                )
              })}
              {quickCommands.length === 0 && (
                <p className="py-6 text-center text-xs text-muted-foreground">Không tìm thấy kết quả phù hợp.</p>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  )
}
