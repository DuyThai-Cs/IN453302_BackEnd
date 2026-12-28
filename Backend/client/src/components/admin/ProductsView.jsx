import { useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  MoreHorizontal,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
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
import { Textarea } from '@/components/ui/textarea'
import { sendAdmin } from './adminUtils'

const PAGE_SIZE = 15

export function ProductsView() {
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [catFilter, setCatFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  const query = useMemo(() => {
    const p = new URLSearchParams({ size: String(PAGE_SIZE), page: String(page) })
    if (q.trim()) p.set('q', q.trim())
    if (catFilter !== 'all') p.set('categoryId', catFilter)
    if (statusFilter !== 'all') p.set('status', statusFilter)
    return 'products?' + p.toString()
  }, [page, q, catFilter, statusFilter])

  const [data, reload] = useLoad(query)
  const [cats] = useLoad('categories')

  const [editItem, setEditItem] = useState(null)
  const [form, setForm] = useState({})
  const [deleteTarget, setDeleteTarget] = useState(null)

  const openCreate = () => {
    setEditItem({})
    setForm({
      categoryId: String(cats?.[0]?.category_id || ''),
      sku: '',
      name: '',
      price: '',
      conditionNote: '',
      imageUrl: '',
      description: '',
      status: 'còn hàng',
    })
  }

  const openEdit = (p) => {
    setEditItem(p)
    setForm({
      categoryId: String(p.category_id || ''),
      sku: p.sku || '',
      name: p.name || '',
      price: String(p.price ?? ''),
      conditionNote: p.condition_note || '',
      imageUrl: p.image_url || '',
      description: p.description || '',
      status: p.status || 'còn hàng',
    })
  }

  const handleSave = (e) => {
    e.preventDefault()
    const payload = {
      categoryId: Number(form.categoryId),
      sku: form.sku.trim(),
      name: form.name.trim(),
      price: Number(form.price),
      conditionNote: form.conditionNote.trim() || null,
      imageUrl: form.imageUrl.trim() || null,
      description: form.description.trim() || null,
      status: form.status,
    }
    const isEdit = Boolean(editItem?.product_id)
    sendAdmin(
      isEdit ? 'admin/products/' + editItem.product_id : 'admin/products',
      isEdit ? 'PUT' : 'POST',
      payload,
      () => {
        setEditItem(null)
        reload()
      },
      isEdit ? 'Đã cập nhật sản phẩm' : 'Đã thêm sản phẩm mới',
    )
  }

  const confirmDelete = () => {
    if (!deleteTarget) return
    sendAdmin(
      'admin/products/' + deleteTarget.product_id,
      'DELETE',
      undefined,
      () => {
        setDeleteTarget(null)
        reload()
      },
      'Đã xóa sản phẩm',
    )
  }

  const total = Number(data?.total || 0)
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-muted-foreground">KHO HÀNG</p>
          <h1 className="admin-display mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Quản lý sản phẩm
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Hiển thị {data?.items?.length ?? 0} trên tổng số {total} sản phẩm
          </p>
        </div>
        <Button onClick={openCreate} className="rounded-xl h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20">
          <Plus className="h-4 w-4" /> Thêm sản phẩm
        </Button>
      </div>

      {/* Filters Card */}
      <div className="admin-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Tìm theo tên sản phẩm hoặc mã SKU..."
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setPage(1)
            }}
            className="pl-9"
          />
        </div>

        <Select
          value={catFilter}
          onValueChange={(v) => {
            setCatFilter(v)
            setPage(1)
          }}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Danh mục" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả danh mục</SelectItem>
            {(cats || []).map((c) => (
              <SelectItem key={c.category_id} value={String(c.category_id)} className="capitalize">
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={statusFilter}
          onValueChange={(v) => {
            setStatusFilter(v)
            setPage(1)
          }}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            <SelectItem value="còn hàng">Còn hàng</SelectItem>
            <SelectItem value="hết hàng">Hết hàng</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Products Data Table */}
      <div className="admin-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead>Sản phẩm</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Danh mục</TableHead>
              <TableHead>Độ mới</TableHead>
              <TableHead className="text-right">Giá bán</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right w-[80px]">Tác vụ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data?.items || []).map((p) => (
              <TableRow key={p.product_id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/50">
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                      ) : (
                        <Package className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate max-w-[240px]">{p.name}</p>
                      {p.description && (
                        <p className="text-[11px] text-muted-foreground truncate max-w-[240px]">{p.description}</p>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{p.sku}</TableCell>
                <TableCell className="capitalize text-sm text-foreground">{p.category_name || '—'}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{p.condition_note || '—'}</TableCell>
                <TableCell className="text-right font-semibold text-foreground">{vnd(p.price)}</TableCell>
                <TableCell>
                  <Badge variant={p.status === 'còn hàng' ? 'success' : 'secondary'}>
                    {p.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label="Thao tác">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEdit(p)}>
                        <Pencil /> Chỉnh sửa
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => setDeleteTarget(p)}
                        className="text-rose-600 focus:text-rose-600 focus:bg-rose-50 dark:focus:bg-rose-500/15"
                      >
                        <Trash2 /> Xóa sản phẩm
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
            {data && data.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-12 text-center text-sm text-muted-foreground">
                  Không tìm thấy sản phẩm phù hợp.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {/* Pagination Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-border/70 px-5 py-3.5 text-xs text-muted-foreground">
          <span>
            Trang <b className="text-foreground">{page}</b> / {totalPages} ({total} sản phẩm)
          </span>
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="sm" className="h-8" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-3.5 w-3.5" /> Trước
            </Button>
            <Button variant="outline" size="sm" className="h-8" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Sau <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Add / Edit Product Dialog */}
      <Dialog open={Boolean(editItem)} onOpenChange={(open) => !open && setEditItem(null)}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editItem?.product_id ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm mới'}</DialogTitle>
            <DialogDescription>Nhập thông tin chi tiết sản phẩm 2hand để hiển thị trên cửa hàng.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Danh mục</Label>
                <Select value={form.categoryId || ''} onValueChange={(v) => setForm({ ...form, categoryId: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn danh mục" />
                  </SelectTrigger>
                  <SelectContent>
                    {(cats || []).map((c) => (
                      <SelectItem key={c.category_id} value={String(c.category_id)} className="capitalize">
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-sku">Mã SKU</Label>
                <Input
                  id="p-sku"
                  required
                  placeholder="MTK-AO-001"
                  value={form.sku || ''}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-name">Tên sản phẩm</Label>
              <Input
                id="p-name"
                required
                placeholder="VD: Áo khoác denim vintage"
                value={form.name || ''}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="p-price">Giá bán (đ)</Label>
                <Input
                  id="p-price"
                  type="number"
                  min="0"
                  required
                  value={form.price || ''}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-cond">Độ mới</Label>
                <Input
                  id="p-cond"
                  placeholder="95%"
                  value={form.conditionNote || ''}
                  onChange={(e) => setForm({ ...form, conditionNote: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Trạng thái</Label>
                <Select value={form.status || 'còn hàng'} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="còn hàng">Còn hàng</SelectItem>
                    <SelectItem value="hết hàng">Hết hàng</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-img">Đường dẫn ảnh</Label>
              <div className="flex gap-3 items-center">
                <Input
                  id="p-img"
                  placeholder="images/ten-anh.jpg"
                  value={form.imageUrl || ''}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="flex-1"
                />
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40">
                  {form.imageUrl ? (
                    <img src={form.imageUrl} alt="Preview" className="h-full w-full object-cover" />
                  ) : (
                    <ImageIcon className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-desc">Mô tả chi tiết</Label>
              <Textarea
                id="p-desc"
                placeholder="Chất liệu, form dáng, tình trạng thực tế..."
                value={form.description || ''}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditItem(null)}>
                Hủy
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">
                {editItem?.product_id ? 'Lưu thay đổi' : 'Tạo sản phẩm'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm Delete Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Xác nhận xóa sản phẩm</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa <b className="text-foreground">{deleteTarget?.name}</b> ({deleteTarget?.sku})? Hành động này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Hủy
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Xóa sản phẩm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
