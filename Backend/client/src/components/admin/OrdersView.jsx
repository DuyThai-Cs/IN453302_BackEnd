import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Download,
  FileText,
  MoreHorizontal,
  Search,
  Truck,
  XCircle,
} from 'lucide-react'
import { vnd } from '@/store'
import { useLoad } from '@/useLoad'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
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
  ORDER_STATUS_META,
  adminToast,
  fetchAdminHtml,
  openAdminFile,
  sendAdmin,
  shortDate,
} from './adminUtils'

export function OrdersView() {
  const [statusFilter, setStatusFilter] = useState('all')
  const [q, setQ] = useState('')
  const [list, reload] = useLoad('admin/orders' + (statusFilter !== 'all' ? '?status=' + statusFilter : ''))
  const [invoiceModal, setInvoiceModal] = useState(null)

  const filtered = useMemo(() => {
    const items = list || []
    const needle = q.trim().toLowerCase()
    if (!needle) return items
    return items.filter(
      (o) =>
        String(o.order_code || '').toLowerCase().includes(needle) ||
        String(o.receiver_name || '').toLowerCase().includes(needle) ||
        String(o.receiver_phone || '').toLowerCase().includes(needle),
    )
  }, [list, q])

  const counts = useMemo(() => {
    const items = list || []
    return {
      total: items.length,
      pending: items.filter((o) => o.order_status === 'pending_payment').length,
      paid: items.filter((o) => o.order_status === 'paid').length,
      shipping: items.filter((o) => o.order_status === 'shipping').length,
      completed: items.filter((o) => o.order_status === 'completed').length,
    }
  }, [list])

  const setStatus = (id, status) =>
    sendAdmin(`admin/orders/${id}/status`, 'PUT', { status }, reload, 'Đã cập nhật trạng thái đơn hàng')

  const previewInvoice = async (o) => {
    try {
      const html = await fetchAdminHtml(`admin/orders/${o.order_id}/invoice.html`)
      setInvoiceModal({ order: o, html })
    } catch (e) {
      adminToast(e.message || 'Không tải được hóa đơn')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-muted-foreground">VẬN HÀNH</p>
          <h1 className="admin-display mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Quản lý đơn hàng
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Theo dõi thanh toán QR, chuyển giao hàng và xuất hóa đơn khách hàng
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => openAdminFile('admin/reports/sales.csv', 'bao-cao-doanh-thu.csv')}
          className="bg-card rounded-xl h-9 px-3.5"
        >
          <Download className="h-4 w-4" /> Xuất CSV đơn hàng
        </Button>
      </div>

      {/* Quick Status Strip */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        {[
          { label: 'Chờ thanh toán', val: counts.pending, color: 'text-amber-600 dark:text-amber-400', key: 'pending_payment' },
          { label: 'Đã thanh toán', val: counts.paid, color: 'text-sky-600 dark:text-sky-400', key: 'paid' },
          { label: 'Đang giao', val: counts.shipping, color: 'text-purple-600 dark:text-purple-400', key: 'shipping' },
          { label: 'Hoàn tất', val: counts.completed, color: 'text-emerald-600 dark:text-emerald-400', key: 'completed' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setStatusFilter(statusFilter === item.key ? 'all' : item.key)}
            className="admin-card p-4 text-left transition-all hover:shadow-md cursor-pointer"
          >
            <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
            <p className={`admin-display mt-1 text-2xl font-bold ${item.color}`}>{item.val}</p>
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="admin-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Tìm theo mã đơn, tên hoặc số điện thoại..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            {Object.entries(ORDER_STATUS_META).map(([k, v]) => (
              <SelectItem key={k} value={k}>
                {v.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Orders Table */}
      <div className="admin-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead>Mã đơn</TableHead>
              <TableHead>Người nhận</TableHead>
              <TableHead>Ngày đặt</TableHead>
              <TableHead>Thanh toán QR</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">Tổng tiền</TableHead>
              <TableHead className="text-right w-[80px]">Tác vụ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((o) => {
              const meta = ORDER_STATUS_META[o.order_status] || { label: o.order_status, variant: 'secondary' }
              return (
                <TableRow key={o.order_id}>
                  <TableCell className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                    {o.order_code}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-foreground">{o.receiver_name}</p>
                    <p className="text-[11px] text-muted-foreground">{o.receiver_phone}</p>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{shortDate(o.order_date)}</TableCell>
                  <TableCell>
                    <Badge variant={o.qr_status === 'paid' ? 'success' : o.qr_status === 'expired' ? 'destructive' : 'secondary'}>
                      {o.qr_status === 'paid'
                        ? 'Đã nhận tiền'
                        : o.qr_status === 'pending'
                          ? 'Đang chờ'
                          : o.qr_status === 'expired'
                            ? 'Hết hạn'
                            : o.qr_status === 'failed'
                              ? 'Thất bại'
                              : '—'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-semibold text-foreground">{vnd(o.total_amount)}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label="Thao tác">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        {o.order_status === 'paid' && (
                          <DropdownMenuItem onClick={() => setStatus(o.order_id, 'shipping')}>
                            <Truck /> Chuyển giao hàng
                          </DropdownMenuItem>
                        )}
                        {['paid', 'shipping'].includes(o.order_status) && (
                          <DropdownMenuItem onClick={() => setStatus(o.order_id, 'completed')}>
                            <CheckCircle2 /> Đánh dấu hoàn tất
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => previewInvoice(o)}>
                          <FileText /> Xem hóa đơn
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() =>
                            openAdminFile(`admin/orders/${o.order_id}/invoice.html`, `hoa-don-${o.order_code}.html`)
                          }
                        >
                          <Download /> Tải hóa đơn HTML
                        </DropdownMenuItem>
                        {['pending_payment', 'paid'].includes(o.order_status) && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setStatus(o.order_id, 'cancelled')}
                              className="text-rose-600 focus:text-rose-600 focus:bg-rose-50 dark:focus:bg-rose-500/15"
                            >
                              <XCircle /> Hủy đơn hàng
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              )
            })}
            {list && filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-12 text-center text-sm text-muted-foreground">
                  Không có đơn hàng nào khớp bộ lọc.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Invoice Preview Dialog */}
      <Dialog open={Boolean(invoiceModal)} onOpenChange={(open) => !open && setInvoiceModal(null)}>
        <DialogContent className="max-w-3xl max-h-[88vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Hóa đơn đơn hàng {invoiceModal?.order?.order_code}</DialogTitle>
            <DialogDescription>
              Khách nhận: {invoiceModal?.order?.receiver_name} · {invoiceModal?.order?.receiver_phone}
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-hidden rounded-xl border border-border bg-white min-h-[420px]">
            {invoiceModal && (
              <iframe
                title="Xem trước hóa đơn"
                srcDoc={invoiceModal.html}
                className="h-[460px] w-full border-0"
              />
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInvoiceModal(null)}>
              Đóng
            </Button>
            {invoiceModal && (
              <Button
                className="bg-blue-600 hover:bg-blue-700 text-white"
                onClick={() =>
                  openAdminFile(
                    `admin/orders/${invoiceModal.order.order_id}/invoice.html`,
                    `hoa-don-${invoiceModal.order.order_code}.html`,
                  )
                }
              >
                <Download className="h-4 w-4" /> Tải về HTML
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
