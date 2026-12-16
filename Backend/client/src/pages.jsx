import { useState } from 'react'
import { useStore, api, run, vnd } from './store'
import { useLoad } from './useLoad'
import { btn, ghost, box, field, STATUS } from './ui'

const toast = (m) => useStore.getState().toast(m)
const values = (e) => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)) }
const send = (path, method, body, done) => run(async () => { await api(path, { method, body }); toast('Thành công'); done?.() })
const Field = ({ label, ...p }) => <label className="block text-sm font-semibold">{label}<input className={field + ' mt-1'} {...p} /></label>
const Table = ({ head, rows }) => <div className={box + ' overflow-x-auto'}><table className="w-full text-left">
  <thead><tr>{head.map(h => <th key={h} className="p-2 text-sm text-slate-500">{h}</th>)}</tr></thead>
  <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-sky-50">{r.map((c, j) => <td key={j} className="p-2">{c}</td>)}</tr>)}</tbody>
</table></div>

async function openFile(path, name) { // tải hóa đơn / CSV kèm token
  const r = await fetch('/api/' + path, { headers: { Authorization: 'Bearer ' + useStore.getState().token } })
  if (!r.ok) return toast('Không tải được')
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(await r.blob()), download: name })
  a.click()
}

export function Profile() {
  const [me] = useLoad('auth/me')
  if (!me) return null
  return <div className="grid gap-6 md:grid-cols-2">
    <form className={box + ' space-y-3'} onSubmit={e => send('auth/me', 'PUT', values(e))}>
      <h1 className="text-xl font-bold">Thông tin cá nhân</h1><p className="text-slate-500">{me.username}, {me.email}</p>
      <Field label="Họ tên" name="fullName" defaultValue={me.full_name} required />
      <Field label="Điện thoại" name="phone" defaultValue={me.phone || ''} />
      <Field label="Địa chỉ mặc định" name="defaultAddress" defaultValue={me.default_address || ''} />
      <button className={btn}>Lưu thông tin</button>
    </form>
    <form className={box + ' space-y-3'} onSubmit={e => { const body = values(e), f = e.target; send('auth/password', 'PUT', body, () => f.reset()) }}>
      <h2 className="text-xl font-bold">Đổi mật khẩu</h2>
      <Field label="Mật khẩu cũ" name="oldPassword" type="password" required />
      <Field label="Mật khẩu mới" name="newPassword" type="password" minLength={6} required />
      <button className={btn}>Đổi mật khẩu</button>
    </form>
  </div>
}

export function OrderDetail({ id }) {
  const [d] = useLoad('orders/' + id)
  if (!d) return null
  const o = d.order
  return <div className="space-y-4">
    <a href="#/orders" className="text-sky-700">← Đơn hàng</a>
    <h1 className="text-2xl font-bold">{o.order_code} ({STATUS[o.order_status]})</h1>
    <div className={box}><p><b>{o.receiver_name}</b>, {o.receiver_phone}</p><p>{o.shipping_address}</p><p className="text-slate-500">{o.note}</p></div>
    <Table head={['Sản phẩm', 'SL', 'Đơn giá', 'Thành tiền']} rows={d.items.map(i => [i.product_name, i.quantity, vnd(i.unit_price), vnd(i.line_total)])} />
    <p className="text-right text-xl font-bold">Tổng {vnd(o.total_amount)}</p>
  </div>
}

export function ReviewForm({ id, onDone }) {
  return <form className="flex flex-wrap gap-2" onSubmit={e => { const v = values(e); send(`products/${id}/reviews`, 'POST', { rating: +v.rating, comment: v.comment }, onDone) }}>
    <select name="rating" className={ghost}>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} ★</option>)}</select>
    <input name="comment" maxLength={500} placeholder="Nhận xét (chỉ khách đã mua)" className={field + ' flex-1'} />
    <button className={btn}>Gửi đánh giá</button>
  </form>
}

function Stats() {
  const [d] = useLoad('admin/stats')
  if (!d) return null
  const max = Math.max(1, ...d.revenueByDay.map(x => +x.revenue))
  const card = (label, value) => <div key={label} className={box}><p className="text-slate-500">{label}</p><b className="text-2xl text-sky-700">{value}</b></div>
  return <div className="space-y-4">
    <div className="grid gap-4 sm:grid-cols-4">{card('Doanh thu 30 ngày', vnd(d.summary.revenue))}{card('Đơn đã thanh toán', d.summary.orders)}{d.inventory.map(i => card('Sản phẩm ' + i.status, i.products))}</div>
    <div className={box}><h2 className="mb-3 font-bold">Doanh thu theo ngày</h2><div className="flex h-36 items-end gap-1">
      {d.revenueByDay.map(x => <div key={x.day} title={`${String(x.day).slice(0, 10)}: ${vnd(x.revenue)}`} className="flex-1 rounded-t bg-sky-500" style={{ height: `${x.revenue / max * 100}%` }} />)}
    </div></div>
    <Table head={['Bán chạy', 'SL', 'Doanh thu']} rows={d.topProducts.map(p => [p.product_name, p.qty, vnd(p.revenue)])} />
    <Table head={['Danh mục', 'Doanh thu']} rows={d.revenueByCategory.map(c => [c.category, vnd(c.revenue)])} />
    <button className={ghost} onClick={() => openFile('admin/reports/sales.csv', 'bao-cao-doanh-thu.csv')}>Xuất báo cáo CSV</button>
  </div>
}

function Products() {
  const [page, setPage] = useState(1)
  const [d, reload] = useLoad(`products?size=20&page=${page}`)
  const [cats] = useLoad('categories')
  const [edit, setEdit] = useState(null)
  const save = (e) => { const v = values(e); send(edit.product_id ? 'admin/products/' + edit.product_id : 'admin/products', edit.product_id ? 'PUT' : 'POST',
    { ...v, categoryId: +v.categoryId, price: +v.price, imageUrl: v.imageUrl || null }, () => { setEdit(null); reload() }) }
  if (!d || !cats) return null
  if (edit) return <form onSubmit={save} className={box + ' mx-auto max-w-lg space-y-3'}>
    <h2 className="text-xl font-bold">{edit.product_id ? 'Sửa' : 'Thêm'} sản phẩm</h2>
    <select name="categoryId" defaultValue={edit.category_id} className={field}>{cats.map(c => <option key={c.category_id} value={c.category_id}>{c.name}</option>)}</select>
    <Field label="SKU" name="sku" defaultValue={edit.sku} required />
    <Field label="Tên" name="name" defaultValue={edit.name} required />
    <Field label="Giá (đ)" name="price" type="number" min="0" defaultValue={edit.price} required />
    <Field label="Độ mới" name="conditionNote" defaultValue={edit.condition_note || ''} />
    <Field label="Link ảnh" name="imageUrl" defaultValue={edit.image_url || ''} placeholder="images/ten-anh.jpg" />
    <Field label="Mô tả" name="description" defaultValue={edit.description || ''} />
    <select name="status" defaultValue={edit.status || 'còn hàng'} className={field}><option>còn hàng</option><option>hết hàng</option></select>
    <button className={btn}>Lưu sản phẩm</button> <button type="button" className={ghost} onClick={() => setEdit(null)}>Quay lại</button>
  </form>
  return <div className="space-y-4">
    <button className={btn} onClick={() => setEdit({})}>+ Thêm sản phẩm</button>
    <Table head={['SKU', 'Tên', 'Giá', 'Trạng thái', '']} rows={d.items.map(p => [p.sku, p.name, vnd(p.price), p.status, <div className="flex gap-2">
      <button className={ghost} onClick={() => setEdit(p)}>Sửa</button>
      <button className="text-rose-600" onClick={() => confirm('Xóa sản phẩm này?') && send('admin/products/' + p.product_id, 'DELETE', undefined, reload)}>Xóa</button></div>])} />
    <div className="flex gap-2">{Array.from({ length: Math.ceil(d.total / 20) }, (_, i) => <button key={i} className={page === i + 1 ? btn : ghost} onClick={() => setPage(i + 1)}>{i + 1}</button>)}</div>
  </div>
}

function AdminOrders() {
  const [status, setStatus] = useState('')
  const [list, reload] = useLoad('admin/orders' + (status && '?status=' + status))
  const set = (id, s) => send(`admin/orders/${id}/status`, 'PUT', { status: s }, reload)
  return <div className="space-y-4">
    <select value={status} onChange={e => setStatus(e.target.value)} className={ghost}><option value="">Tất cả trạng thái</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
    <Table head={['Mã đơn', 'Người nhận', 'Trạng thái', 'Tổng', '']} rows={(list || []).map(o => [o.order_code, `${o.receiver_name} (${o.receiver_phone})`, STATUS[o.order_status], vnd(o.total_amount), <div className="flex flex-wrap gap-2">
      {o.order_status === 'paid' && <button className={ghost} onClick={() => set(o.order_id, 'shipping')}>Giao</button>}
      {['paid', 'shipping'].includes(o.order_status) && <button className={ghost} onClick={() => set(o.order_id, 'completed')}>Hoàn tất</button>}
      {['pending_payment', 'paid'].includes(o.order_status) && <button className="text-rose-600" onClick={() => set(o.order_id, 'cancelled')}>Hủy</button>}
      <button className={ghost} onClick={() => openFile(`admin/orders/${o.order_id}/invoice.html`, `hoa-don-${o.order_code}.html`)}>Hóa đơn</button></div>])} />
  </div>
}

function Users() {
  const [list] = useLoad('admin/users')
  return <Table head={['Tài khoản', 'Họ tên', 'Email', 'Vai trò']} rows={(list || []).map(u => [u.username, u.full_name, u.email, u.role])} />
}

export function Admin({ tab = 'stats' }) {
  const tabs = { stats: ['Thống kê', Stats], products: ['Sản phẩm', Products], orders: ['Đơn hàng', AdminOrders], users: ['Người dùng', Users] }
  const Tab = (tabs[tab] || tabs.stats)[1]
  return <div className="space-y-5">
    <div className="flex flex-wrap gap-2">{Object.entries(tabs).map(([k, [label]]) => <a key={k} href={'#/admin/' + k} className={k === tab ? btn : ghost}>{label}</a>)}</div>
    <Tab />
  </div>
}
