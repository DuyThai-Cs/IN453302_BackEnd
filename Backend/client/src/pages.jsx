import { useState } from 'react'
import { useStore, api, run, vnd } from './store'
import { useLoad } from './useLoad'
import { btn, btnAccent, ghost, box, field, STATUS } from './ui'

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

async function openFile(path, name) {
  const r = await fetch('/api/' + path, {
    headers: { Authorization: 'Bearer ' + useStore.getState().token },
  })
  if (!r.ok) return toast('Không tải được')
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(await r.blob()),
    download: name,
  })
  a.click()
}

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

function Stats() {
  const [d] = useLoad('admin/stats')
  if (!d) return null
  const max = Math.max(1, ...d.revenueByDay.map((x) => +x.revenue))
  const card = (label, value, highlight = false) => (
    <div key={label} className={box}>
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <b className={`mt-2 block text-2xl font-extrabold ${highlight ? 'text-red-600' : 'text-[#1C2536]'}`}>
        {value}
      </b>
    </div>
  )
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {card('Doanh thu 30 ngày', vnd(d.summary.revenue), true)}
        {card('Đơn đã thanh toán', d.summary.orders)}
        {d.inventory.map((i) => card('Sản phẩm ' + i.status, i.products))}
      </div>

      <div className={box}>
        <h2 className="mb-4 text-base font-extrabold uppercase tracking-wide text-[#1C2536]">
          Doanh thu theo ngày
        </h2>
        <div className="flex h-40 items-end gap-1.5 rounded-xl bg-slate-50 p-3">
          {d.revenueByDay.map((x) => (
            <div
              key={x.day}
              title={`${String(x.day).slice(0, 10)}: ${vnd(x.revenue)}`}
              className="flex-1 rounded-t-md bg-[#1C2536] transition hover:bg-[#FCAF17]"
              style={{ height: `${Math.max(4, (x.revenue / max) * 100)}%` }}
            />
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Table
          head={['Bán chạy', 'SL', 'Doanh thu']}
          rows={d.topProducts.map((p) => [p.product_name, p.qty, vnd(p.revenue)])}
        />
        <Table
          head={['Danh mục', 'Doanh thu']}
          rows={d.revenueByCategory.map((c) => [c.category, vnd(c.revenue)])}
        />
      </div>

      <button className={ghost} onClick={() => openFile('admin/reports/sales.csv', 'bao-cao-doanh-thu.csv')}>
        ⬇ Xuất báo cáo CSV
      </button>
    </div>
  )
}

function Products() {
  const [page, setPage] = useState(1)
  const [d, reload] = useLoad(`products?size=20&page=${page}`)
  const [cats] = useLoad('categories')
  const [edit, setEdit] = useState(null)
  const save = (e) => {
    const v = values(e)
    send(
      edit.product_id ? 'admin/products/' + edit.product_id : 'admin/products',
      edit.product_id ? 'PUT' : 'POST',
      { ...v, categoryId: +v.categoryId, price: +v.price, imageUrl: v.imageUrl || null },
      () => {
        setEdit(null)
        reload()
      },
    )
  }
  if (!d || !cats) return null
  if (edit)
    return (
      <form onSubmit={save} className={box + ' mx-auto max-w-lg space-y-4'}>
        <h2 className="text-xl font-extrabold text-[#1C2536]">
          {edit.product_id ? 'Cập nhật' : 'Thêm'} sản phẩm
        </h2>
        <label className="block text-sm font-semibold text-slate-700">
          Danh mục
          <select name="categoryId" defaultValue={edit.category_id} className={field + ' mt-1.5'}>
            {cats.map((c) => (
              <option key={c.category_id} value={c.category_id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <Field label="SKU" name="sku" defaultValue={edit.sku} required />
        <Field label="Tên sản phẩm" name="name" defaultValue={edit.name} required />
        <Field label="Giá (đ)" name="price" type="number" min="0" defaultValue={edit.price} required />
        <Field label="Độ mới" name="conditionNote" defaultValue={edit.condition_note || ''} />
        <Field
          label="Link ảnh"
          name="imageUrl"
          defaultValue={edit.image_url || ''}
          placeholder="images/ten-anh.jpg"
        />
        <Field label="Mô tả" name="description" defaultValue={edit.description || ''} />
        <label className="block text-sm font-semibold text-slate-700">
          Trạng thái
          <select name="status" defaultValue={edit.status || 'còn hàng'} className={field + ' mt-1.5'}>
            <option>còn hàng</option>
            <option>hết hàng</option>
          </select>
        </label>
        <div className="flex gap-2.5 pt-2">
          <button className={btn}>Lưu sản phẩm</button>
          <button type="button" className={ghost} onClick={() => setEdit(null)}>
            Quay lại
          </button>
        </div>
      </form>
    )

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-slate-500">Tổng {d.total} sản phẩm</p>
        <button className={btnAccent} onClick={() => setEdit({})}>
          + Thêm sản phẩm
        </button>
      </div>
      <Table
        head={['SKU', 'Tên', 'Giá', 'Trạng thái', '']}
        rows={d.items.map((p) => [
          <span className="font-mono text-xs">{p.sku}</span>,
          <span className="font-medium text-slate-900">{p.name}</span>,
          <span className="font-bold text-[#1C2536]">{vnd(p.price)}</span>,
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              p.status === 'còn hàng' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
            }`}
          >
            {p.status}
          </span>,
          <div className="flex gap-2 justify-end">
            <button className={ghost + ' py-1 px-3 text-xs'} onClick={() => setEdit(p)}>
              Sửa
            </button>
            <button
              className="rounded-full px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
              onClick={() =>
                confirm('Xóa sản phẩm này?') &&
                send('admin/products/' + p.product_id, 'DELETE', undefined, reload)
              }
            >
              Xóa
            </button>
          </div>,
        ])}
      />
      <div className="flex gap-2">
        {Array.from({ length: Math.ceil(d.total / 20) }, (_, i) => (
          <button
            key={i}
            className={page === i + 1 ? btn + ' px-3.5 py-1.5' : ghost + ' px-3.5 py-1.5'}
            onClick={() => setPage(i + 1)}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  )
}

function AdminOrders() {
  const [status, setStatus] = useState('')
  const [list, reload] = useLoad('admin/orders' + (status && '?status=' + status))
  const set = (id, s) => send(`admin/orders/${id}/status`, 'PUT', { status: s }, reload)
  return (
    <div className="space-y-4">
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700"
      >
        <option value="">Tất cả trạng thái</option>
        {Object.entries(STATUS).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>

      <Table
        head={['Mã đơn', 'Người nhận', 'Trạng thái', 'Tổng', '']}
        rows={(list || []).map((o) => [
          <span className="font-bold text-[#1C2536]">{o.order_code}</span>,
          `${o.receiver_name} (${o.receiver_phone})`,
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
            {STATUS[o.order_status]}
          </span>,
          <span className="font-bold">{vnd(o.total_amount)}</span>,
          <div className="flex flex-wrap gap-2 justify-end">
            {o.order_status === 'paid' && (
              <button className={ghost + ' py-1 px-3 text-xs'} onClick={() => set(o.order_id, 'shipping')}>
                Giao
              </button>
            )}
            {['paid', 'shipping'].includes(o.order_status) && (
              <button className={ghost + ' py-1 px-3 text-xs'} onClick={() => set(o.order_id, 'completed')}>
                Hoàn tất
              </button>
            )}
            {['pending_payment', 'paid'].includes(o.order_status) && (
              <button
                className="rounded-full px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                onClick={() => set(o.order_id, 'cancelled')}
              >
                Hủy
              </button>
            )}
            <button
              className={ghost + ' py-1 px-3 text-xs'}
              onClick={() => openFile(`admin/orders/${o.order_id}/invoice.html`, `hoa-don-${o.order_code}.html`)}
            >
              Hóa đơn
            </button>
          </div>,
        ])}
      />
    </div>
  )
}

function Users() {
  const [list] = useLoad('admin/users')
  return (
    <Table
      head={['Tài khoản', 'Họ tên', 'Email', 'Vai trò']}
      rows={(list || []).map((u) => [u.username, u.full_name, u.email, u.role])}
    />
  )
}

export function Admin({ tab = 'stats' }) {
  const tabs = {
    stats: ['Thống kê', Stats],
    products: ['Sản phẩm', Products],
    orders: ['Đơn hàng', AdminOrders],
    users: ['Người dùng', Users],
  }
  const Tab = (tabs[tab] || tabs.stats)[1]
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Hệ thống</p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#1C2536]">Quản trị SHOP MTK</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(tabs).map(([k, [label]]) => (
            <a key={k} href={'#/admin/' + k} className={k === tab ? btn : ghost}>
              {label}
            </a>
          ))}
        </div>
      </div>
      <Tab />
    </div>
  )
}
