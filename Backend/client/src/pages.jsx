import { useState } from 'react'
import { useStore, api, run, vnd } from './store'
import { useLoad } from './useLoad'
import { btn, btnAccent, ghost, box, field, STATUS } from './ui'
import { AdminLayout } from './components/admin/AdminLayout'
import { DashboardView } from './components/admin/DashboardView'
import { ProductsView } from './components/admin/ProductsView'
import { OrdersView } from './components/admin/OrdersView'
import { UsersView } from './components/admin/UsersView'
import { ReportsView } from './components/admin/ReportsView'

const toast = (m) => useStore.getState().toast(m)
const values = (e) => {
  e.preventDefault()
  return Object.fromEntries(new FormData(e.target))
}
const send = (path, method, body, done) =>
  run(async () => {
    await api(path, { method, body })
    toast('Thành công')
    done?.()
  })

const Field = ({ label, ...p }) => (
  <label className="block text-sm font-semibold text-slate-700">
    {label}
    <input className={field + ' mt-1.5'} {...p} />
  </label>
)

const Table = ({ head, rows }) => (
  <div className={box + ' overflow-x-auto p-0'}>
    <table className="w-full text-left text-sm">
      <thead className="border-b border-slate-200 bg-slate-50/80">
        <tr>
          {head.map((h) => (
            <th key={h} className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map((r, i) => (
          <tr key={i} className="hover:bg-slate-50/70">
            {r.map((c, j) => (
              <td key={j} className="px-4 py-3 text-slate-700">
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

export function Profile() {
  const [me] = useLoad('auth/me')
  if (!me) return null
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Tài khoản</p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#1C2536]">Thông tin cá nhân</h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <form className={box + ' space-y-4'} onSubmit={(e) => send('auth/me', 'PUT', values(e))}>
          <div>
            <h2 className="text-lg font-bold text-[#1C2536]">Hồ sơ thành viên</h2>
            <p className="text-sm text-slate-500">
              {me.username} · {me.email}
            </p>
          </div>
          <Field label="Họ tên" name="fullName" defaultValue={me.full_name} required />
          <Field label="Điện thoại" name="phone" defaultValue={me.phone || ''} />
          <Field label="Địa chỉ mặc định" name="defaultAddress" defaultValue={me.default_address || ''} />
          <button className={btn}>Lưu thông tin</button>
        </form>

        <form
          className={box + ' space-y-4'}
          onSubmit={(e) => {
            const body = values(e)
            const f = e.target
            send('auth/password', 'PUT', body, () => f.reset())
          }}
        >
          <div>
            <h2 className="text-lg font-bold text-[#1C2536]">Đổi mật khẩu</h2>
            <p className="text-sm text-slate-500">Mật khẩu mới tối thiểu 6 ký tự</p>
          </div>
          <Field label="Mật khẩu cũ" name="oldPassword" type="password" required />
          <Field label="Mật khẩu mới" name="newPassword" type="password" minLength={6} required />
          <button className={btnAccent}>Đổi mật khẩu</button>
        </form>
      </div>
    </div>
  )
}

export function OrderDetail({ id }) {
  const [d] = useLoad('orders/' + id)
  if (!d) return null
  const o = d.order
  return (
    <div className="space-y-5">
      <a href="#/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#1C2536]">
        ← Quay lại đơn hàng
      </a>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Chi tiết đơn hàng</p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#1C2536]">{o.order_code}</h1>
        </div>
        <span className="rounded-full bg-amber-50 border border-amber-200 px-4 py-1.5 text-xs font-bold text-amber-800">
          {STATUS[o.order_status]}
        </span>
      </div>

      <div className={box + ' space-y-1 text-sm'}>
        <p className="font-bold text-slate-900">
          {o.receiver_name} · {o.receiver_phone}
        </p>
        <p className="text-slate-600">{o.shipping_address}</p>
        {o.note && <p className="text-slate-500">Ghi chú: {o.note}</p>}
      </div>

      <Table
        head={['Sản phẩm', 'SL', 'Đơn giá', 'Thành tiền']}
        rows={d.items.map((i) => [
          <span className="font-medium text-slate-900">{i.product_name}</span>,
          i.quantity,
          vnd(i.unit_price),
          <span className="font-bold text-[#1C2536]">{vnd(i.line_total)}</span>,
        ])}
      />

      <div className="flex justify-end">
        <div className="rounded-2xl bg-slate-50 px-6 py-4 text-right border border-slate-200">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Tổng thanh toán</p>
          <p className="mt-0.5 text-2xl font-extrabold text-red-600">{vnd(o.total_amount)}</p>
        </div>
      </div>
    </div>
  )
}

export function ReviewForm({ id, onDone }) {
  return (
    <form
      className="flex flex-wrap gap-2.5 pt-2"
      onSubmit={(e) => {
        const v = values(e)
        const form = e.target
        send(`products/${id}/reviews`, 'POST', { rating: +v.rating, comment: v.comment }, () => {
          form.reset()
          onDone?.()
        })
      }}
    >
      <select name="rating" className={ghost + ' rounded-xl'}>
        {[5, 4, 3, 2, 1].map((n) => (
          <option key={n} value={n}>
            {n} ★
          </option>
        ))}
      </select>
      <input
        name="comment"
        maxLength={500}
        placeholder="Nhận xét sản phẩm (chỉ khách đã mua)..."
        className={field + ' flex-1 min-w-[200px]'}
      />
      <button className={btn}>Gửi đánh giá</button>
    </form>
  )
}

export function Admin({ tab = 'stats' }) {
  const views = {
    stats: DashboardView,
    reports: ReportsView,
    products: ProductsView,
    orders: OrdersView,
    users: UsersView,
  }
  const activeTab = views[tab] ? tab : 'stats'
  const View = views[activeTab]
  return (
    <AdminLayout activeTab={activeTab}>
      <View />
    </AdminLayout>
  )
}
