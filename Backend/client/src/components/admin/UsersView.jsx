import { useMemo, useState } from 'react'
import { Search, ShieldCheck, UserCheck, Users } from 'lucide-react'
import { useLoad } from '@/useLoad'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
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
import { getInitials, shortDate } from './adminUtils'

const AVATAR_TONES = [
  'bg-blue-600',
  'bg-indigo-600',
  'bg-emerald-600',
  'bg-purple-600',
  'bg-rose-600',
  'bg-sky-600',
]

export function UsersView() {
  const [list] = useLoad('admin/users')
  const [q, setQ] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')

  const filtered = useMemo(() => {
    const items = list || []
    const needle = q.trim().toLowerCase()
    return items.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false
      if (!needle) return true
      return (
        String(u.username || '').toLowerCase().includes(needle) ||
        String(u.full_name || '').toLowerCase().includes(needle) ||
        String(u.email || '').toLowerCase().includes(needle)
      )
    })
  }, [list, q, roleFilter])

  const total = list?.length || 0
  const adminCount = (list || []).filter((u) => u.role === 'admin').length
  const customerCount = (list || []).filter((u) => u.role === 'customer').length

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-muted-foreground">THÀNH VIÊN</p>
        <h1 className="admin-display mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Quản lý người dùng
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Danh sách toàn bộ tài khoản khách hàng và quản trị viên trên hệ thống
        </p>
      </div>

      {/* Mini KPI strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="admin-card kpi-glow-blue p-5 flex items-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100/80 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Tổng tài khoản</p>
            <p className="admin-display text-2xl font-bold text-foreground">{total}</p>
          </div>
        </div>
        <div className="admin-card kpi-glow-emerald p-5 flex items-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100/80 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
            <UserCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Khách hàng</p>
            <p className="admin-display text-2xl font-bold text-foreground">{customerCount}</p>
          </div>
        </div>
        <div className="admin-card kpi-glow-purple p-5 flex items-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100/80 text-purple-600 dark:bg-purple-500/20 dark:text-purple-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Quản trị viên</p>
            <p className="admin-display text-2xl font-bold text-foreground">{adminCount}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="admin-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Tìm theo tên, tài khoản hoặc email..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Vai trò" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả vai trò</SelectItem>
            <SelectItem value="admin">Quản trị viên</SelectItem>
            <SelectItem value="customer">Khách hàng</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="admin-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead>Người dùng</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Điện thoại</TableHead>
              <TableHead>Vai trò</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Ngày tạo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((u, idx) => (
              <TableRow key={u.user_id || u.username}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className={`${AVATAR_TONES[idx % AVATAR_TONES.length]} text-xs font-bold text-white`}>
                        {getInitials(u.full_name || u.username)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">{u.full_name}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">@{u.username}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{u.email}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{u.phone || '—'}</TableCell>
                <TableCell>
                  <Badge variant={u.role === 'admin' ? 'purple' : 'info'}>
                    {u.role === 'admin' ? 'Admin' : 'Khách hàng'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <span className={`h-2 w-2 rounded-full ${u.is_active === false ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                    {u.is_active === false ? 'Đã khóa' : 'Hoạt động'}
                  </span>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{shortDate(u.created_at)}</TableCell>
              </TableRow>
            ))}
            {list && filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-sm text-muted-foreground">
                  Không tìm thấy tài khoản nào phù hợp.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
