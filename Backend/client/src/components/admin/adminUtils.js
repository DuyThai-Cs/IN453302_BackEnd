import { useStore, api, run } from '@/store'

export const adminToast = (message) => useStore.getState().toast(message)

export const sendAdmin = (path, method, body, done, successMsg = 'Đã lưu thành công') =>
  run(async () => {
    const res = await api(path, { method, body })
    if (successMsg) adminToast(successMsg)
    done?.(res)
  })

export async function openAdminFile(path, filename) {
  try {
    const r = await fetch('/api/' + path, {
      headers: { Authorization: 'Bearer ' + useStore.getState().token },
    })
    if (!r.ok) return adminToast('Không thể tải tệp')
    const blob = await r.blob()
    const url = URL.createObjectURL(blob)
    const a = Object.assign(document.createElement('a'), { href: url, download: filename })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    adminToast(`Đã tải ${filename}`)
  } catch {
    adminToast('Lỗi kết nối khi tải tệp')
  }
}

export async function fetchAdminHtml(path) {
  const r = await fetch('/api/' + path, {
    headers: { Authorization: 'Bearer ' + useStore.getState().token },
  })
  if (!r.ok) throw new Error('Không tải được hóa đơn')
  return r.text()
}

export function compactVnd(n) {
  const num = Number(n || 0)
  if (num >= 1_000_000_000) return { val: (num / 1_000_000_000).toFixed(2).replace(/\.00$/, ''), unit: 'Tỷ' }
  if (num >= 1_000_000) return { val: (num / 1_000_000).toFixed(2).replace(/\.00$/, ''), unit: 'Tr' }
  if (num >= 1_000) return { val: (num / 1_000).toFixed(num >= 100_000 ? 0 : 1).replace(/\.0$/, ''), unit: 'K' }
  return { val: num.toLocaleString('vi-VN'), unit: 'đ' }
}

export function shortDate(val) {
  if (!val) return '—'
  const d = new Date(val)
  if (Number.isNaN(d.getTime())) return String(val).slice(0, 10)
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function shortDayMonth(val) {
  if (!val) return ''
  const s = String(val).slice(0, 10)
  const parts = s.split('-')
  if (parts.length === 3) return `${parts[2]}/${parts[1]}`
  return s
}

export function formatHeroDate(date = new Date()) {
  const days = ['CHỦ NHẬT', 'THỨ HAI', 'THỨ BA', 'THỨ TƯ', 'THỨ NĂM', 'THỨ SÁU', 'THỨ BẢY']
  const dayName = days[date.getDay()]
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const yyyy = date.getFullYear()
  return `${dayName} · NGÀY ${dd} THÁNG ${mm} · ${yyyy}`
}

export function getInitials(name) {
  const parts = String(name || 'AD').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AD'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export const ORDER_STATUS_META = {
  pending_payment: { label: 'Chờ thanh toán', variant: 'warning', color: '#f59e0b' },
  paid: { label: 'Đã thanh toán', variant: 'info', color: '#0ea5e9' },
  shipping: { label: 'Đang giao', variant: 'purple', color: '#8b5cf6' },
  completed: { label: 'Hoàn tất', variant: 'success', color: '#10b981' },
  cancelled: { label: 'Đã hủy', variant: 'destructive', color: '#ef4444' },
}

export const CATEGORY_COLORS = ['#8b5cf6', '#10b981', '#0ea5e9', '#f59e0b', '#ec4899', '#6366f1']

export function isoDateInput(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
