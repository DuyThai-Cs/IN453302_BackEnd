import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import QRCode from 'qrcode'
import { useStore, api, run, vnd, buyNow } from './store'
import './index.css'
import { btn, ghost, box, field, STATUS } from './ui'
import { useLoad } from './useLoad'
import { Profile, OrderDetail, ReviewForm, Admin } from './pages'

const Photo = ({ p }) => (
  <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-sky-100 grid place-items-center text-6xl">
    {p.image_url ? <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" /> : '🛍️'}
  </div>
)
async function addCart(id) {
  const { token, toast } = useStore.getState()
  if (!token) return (location.hash = '#/login')
  await run(async () => { await api('cart', { method: 'POST', body: { productId: id, quantity: 1 } }); toast('Đã thêm vào giỏ') })
}

const rack = (y, colors) => `<path d='M0 ${y}H1600' stroke='%2394a3b8' stroke-width='6'/>` + Array.from({ length: 17 }, (_, i) => `<path transform='translate(${i * 98 + 20} ${y})' d='M30 0v18L6 34l-8 34 16 6v120h44V74l16-6-8-34-24-16' fill='%23${colors[i % colors.length]}'/>`).join('')
const BG = `url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMid slice'><rect width='1600' height='900' fill='%230b2234'/>${rack(150, ['0369a1', '475569', '0e7490', '1e3a5f'])}${rack(500, ['334155', '075985', '64748b', '155e75', '1d4ed8'])}</svg>")`

function Shop() {
  const [filter, setFilter] = useState({ q: '', cat: '', status: '' }), [page, setPage] = useState(1)
  const { q, cat, status } = filter
  const [cats] = useLoad('categories')
  const [d] = useLoad(`products?q=${encodeURIComponent(q)}&categoryId=${cat}&status=${encodeURIComponent(status)}&page=${page}&size=12`)
  const toList = () => document.getElementById('list').scrollIntoView({ behavior: 'smooth' })
  const setCat = (cat) => { setFilter({ ...filter, cat }); setPage(1) }
  const search = (e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)); setFilter(v); setPage(1); toList() }
  const label = 'block text-sm font-semibold text-slate-700'
  return <>
    <section className="relative flex min-h-screen items-center bg-cover bg-center text-white" style={{ backgroundImage: `linear-gradient(90deg,#04121ff2,#04121f99),${BG}` }}>
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pt-28 pb-16 lg:grid-cols-[1fr_380px]">
        <div>
          <p className="inline-block rounded-full border border-sky-400/50 bg-sky-950/70 px-4 py-1.5 text-sm font-bold text-sky-300">♻️ Đồ 2hand tuyển chọn</p>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-6xl">Đồ cũ chất lượng,<br />phong cách mới</h1>
          <p className="mt-4 text-lg font-semibold">Mua sắm dễ dàng, sống xanh mỗi ngày</p>
          <p className="mt-3 max-w-lg text-slate-300">Áo khoác, giày, balo, mũ đã qua sử dụng, ghi rõ độ mới trên từng món và thanh toán nhanh bằng QR.</p>
          <div className="mt-6 flex flex-wrap gap-3">{['🧥 Ghi rõ độ mới', '📱 Thanh toán QR', '🌱 Tái sử dụng'].map(t => <span key={t} className="rounded-xl border border-white/20 bg-white/5 px-4 py-2 font-semibold">{t}</span>)}</div>
          <button className="mt-8 rounded-full bg-sky-500 px-7 py-3 font-bold hover:bg-sky-400" onClick={toList}>Mua sắm ngay ›</button>
        </div>
        <form onSubmit={search} className="space-y-4 rounded-2xl bg-white/95 p-6 text-slate-900 shadow-2xl">
          <h2 className="text-xl font-extrabold">Tìm sản phẩm</h2>
          <label className={label}>Tên hoặc mã SKU<input name="q" className={field + ' mt-1'} placeholder="Ví dụ: áo khoác" /></label>
          <label className={label}>Danh mục<select name="cat" className={field + ' mt-1'}><option value="">Tất cả danh mục</option>{cats?.map(c => <option key={c.category_id} value={c.category_id}>{c.name}</option>)}</select></label>
          <label className={label}>Tình trạng<select name="status" className={field + ' mt-1'}><option value="">Tất cả</option><option>còn hàng</option><option>hết hàng</option></select></label>
          <button className={btn + ' w-full py-3'}>🔍 Tìm sản phẩm</button>
        </form>
      </div>
    </section>
    <div id="list" className="mx-auto max-w-6xl px-4 py-10">
    <div className="mb-6 flex flex-wrap gap-2">
      {[{ category_id: '', name: 'Tất cả' }, ...(cats || [])].map(c =>
        <button key={c.category_id} className={cat === c.category_id ? btn : ghost} onClick={() => { setCat(c.category_id); setPage(1) }}>{c.name}</button>)}
    </div>
    <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
      {d?.items.map(p => <a key={p.product_id} href={'#/p/' + p.product_id} className="group">
        <div className="transition group-hover:-translate-y-1"><Photo p={p} /></div>
        <h3 className="mt-3 font-medium">{p.name}</h3>
        <p className="font-bold text-sky-700">{vnd(p.price)}</p>
        <p className="text-sm text-slate-500">{p.status === 'còn hàng' ? p.condition_note : 'Hết hàng'}</p>
        {p.status === 'còn hàng' && (
          <button
            type="button"
            className={btn + ' mt-2 w-full text-sm'}
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              buyNow(p.product_id)
            }}
          >
            Mua hàng
          </button>
        )}
      </a>)}
    </div>
    {d && !d.items.length && <p className="text-slate-500">Không tìm thấy sản phẩm, hãy thử từ khóa khác.</p>}
    {d && d.total > d.size && <div className="mt-8 flex justify-center gap-2">
      {Array.from({ length: Math.ceil(d.total / d.size) }, (_, i) => <button key={i} className={page === i + 1 ? btn : ghost} onClick={() => setPage(i + 1)}>{i + 1}</button>)}
    </div>}
    </div>
  </>
}

function Product({ id }) {
  const [p] = useLoad('products/' + id)
  const [reviews, reload] = useLoad(`products/${id}/reviews`)
  const role = useStore(s => s.role)
  if (!p) return null
  return <div className="grid gap-8 md:grid-cols-2">
    <Photo p={p} />
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">{p.name}</h1>
      <p className="text-3xl font-extrabold text-sky-700">{vnd(p.price)}</p>
      <p className="text-slate-500">Độ mới {p.condition_note || 'chưa rõ'}, mã {p.sku}</p>
      <p>{p.description}</p>
      {p.status !== 'còn hàng' ? <p className="font-semibold text-rose-600">Hết hàng</p> : role !== 'admin' && (
        <div className="flex flex-wrap gap-3">
          <button className={btn} onClick={() => buyNow(p.product_id)}>Mua hàng</button>
          <button className={ghost} onClick={() => addCart(p.product_id)}>Thêm vào giỏ</button>
        </div>
      )}
      <h2 className="pt-4 text-xl font-bold">Đánh giá</h2>
      {reviews?.map(r => <div key={r.review_id} className={box}><b>{r.full_name}</b> {'★'.repeat(r.rating)}<p>{r.comment}</p></div>)}
      {reviews && !reviews.length && <p className="text-slate-500">Chưa có đánh giá.</p>}
      {role === 'customer' && <ReviewForm id={id} onDone={reload} />}
    </div>
  </div>
}

function Login() {
  const [mode, setMode] = useState('in'), [f, setF] = useState({})
  const { login, toast } = useStore()
  const input = (k, label, type = 'text') => <label className="block text-sm font-medium">{label}
    <input type={type} required className={field + ' mt-1'} value={f[k] || ''} onChange={e => setF({ ...f, [k]: e.target.value })} /></label>
  const submit = (e) => { e.preventDefault(); run(async () => {
    const post = (p, body) => api('auth/' + p, { method: 'POST', body })
    if (mode === 'in') { const d = await post('login', { userOrEmail: f.user, password: f.password }); login(d); location.hash = '#/'; return }
    if (mode === 'up') { await post('register', { ...f, username: f.user }); toast('Đăng ký thành công'); setMode('in') }
    if (mode === 'forgot') { await post('forgot-password', { email: f.email }); toast('Nếu email đã đăng ký, mã đã được gửi'); setMode('reset') }
    if (mode === 'reset') { await post('reset-password', { email: f.email, code: f.code, newPassword: f.password }); toast('Đã đặt lại mật khẩu'); setMode('in') }
  }) }
  const title = { in: 'Đăng nhập', up: 'Tạo tài khoản', forgot: 'Gửi mã xác nhận', reset: 'Đặt lại mật khẩu' }[mode]
  return <form onSubmit={submit} className={box + ' mx-auto max-w-sm space-y-4'}>
    <h1 className="text-2xl font-bold">{title}</h1>
    {mode === 'up' && input('fullName', 'Họ và tên')}
    {(mode === 'in' || mode === 'up') && input('user', mode === 'in' ? 'Tên đăng nhập hoặc email' : 'Tên đăng nhập')}
    {(mode === 'up' || mode === 'forgot') && input('email', 'Email', 'email')}
    {mode === 'reset' && input('code', 'Mã 6 số trong email')}
    {mode !== 'forgot' && input('password', mode === 'reset' ? 'Mật khẩu mới' : 'Mật khẩu', 'password')}
    <button className={btn + ' w-full'}>{title}</button>
    <div className="flex justify-between text-sm text-sky-700">
      <button type="button" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>{mode === 'in' ? 'Tạo tài khoản' : 'Về đăng nhập'}</button>
      {mode === 'in' && <button type="button" onClick={() => setMode('forgot')}>Quên mật khẩu?</button>}
    </div>
  </form>
}

function Cart() {
  const [c, reload] = useLoad('cart')
  const [me] = useLoad('auth/me')
  const setPay = useStore(s => s.setPay)
  const qty = (id, quantity) => run(async () => { await api('cart/' + id, { method: 'PUT', body: { quantity } }); reload() })
  const order = (e) => { e.preventDefault(); const body = Object.fromEntries(new FormData(e.target)); run(async () => {
    const o = await api('orders', { method: 'POST', body })
    setPay({ id: o.orderId, code: o.orderCode, total: o.total, payload: o.qr.payload, expiresAt: o.qr.expiresAt }); reload()
  }) }
  if (!c) return null
  if (!c.items.length) return <p>Giỏ hàng trống. <a href="#/" className="text-sky-700 underline">Xem sản phẩm</a></p>
  return <div className="grid gap-6 md:grid-cols-3">
    <div className="space-y-3 md:col-span-2">{c.items.map(i => <div key={i.product_id} className={box + ' flex flex-wrap items-center justify-between gap-3'}>
      <div><b>{i.name}</b><p className="text-sky-700">{vnd(i.price)}{i.status !== 'còn hàng' && ' (hết hàng)'}</p></div>
      <div className="flex items-center gap-3"><button className={ghost} onClick={() => qty(i.product_id, i.quantity - 1)}>−</button>{i.quantity}<button className={ghost} onClick={() => qty(i.product_id, i.quantity + 1)}>+</button>
        <button className="text-rose-600" onClick={() => qty(i.product_id, 0)}>Xóa</button></div>
    </div>)}</div>
    <form onSubmit={order} className={box + ' space-y-3'}>
      <p className="text-xl font-bold">Tổng {vnd(c.total)}</p>
      <input name="receiverName" required placeholder="Người nhận" defaultValue={me?.full_name} key={'n' + me?.user_id} className={field} />
      <input name="receiverPhone" required placeholder="Số điện thoại" defaultValue={me?.phone || ''} key={'p' + me?.user_id} className={field} />
      <input name="shippingAddress" required placeholder="Địa chỉ" defaultValue={me?.default_address || ''} key={'a' + me?.user_id} className={field} />
      <input name="note" placeholder="Ghi chú" className={field} />
      <button className={btn + ' w-full'}>Đặt hàng và lấy mã QR</button>
    </form>
  </div>
}

function Orders() {
  const pay = useStore(s => s.pay), setPay = useStore(s => s.setPay)
  const [list, reload] = useLoad('orders', pay)
  const payNow = (o) => run(async () => {
    const q = await api(`payments/orders/${o.order_id}/qr`, { method: 'POST' })
    setPay({ id: o.order_id, code: o.order_code, total: o.total_amount, ...q })
  })
  const cancel = (id) => run(async () => { await api(`orders/${id}/cancel`, { method: 'POST' }); reload() })
  return <div className="space-y-3"><h1 className="text-2xl font-bold">Đơn hàng của tôi</h1>
    {list?.map(o => <div key={o.order_id} className={box + ' flex flex-wrap items-center justify-between gap-3'}>
      <div><a href={'#/order/' + o.order_id} className="font-bold underline">{o.order_code}</a><p className="text-slate-500">{STATUS[o.order_status]}, {vnd(o.total_amount)}</p></div>
      {o.order_status === 'pending_payment' && <div className="flex gap-2"><button className={ghost} onClick={() => cancel(o.order_id)}>Hủy đơn</button><button className={btn} onClick={() => payNow(o)}>Thanh toán</button></div>}
    </div>)}
    {list && !list.length && <p className="text-slate-500">Bạn chưa có đơn hàng nào.</p>}
  </div>
}

function PayModal() {
  const { pay, setPay, toast } = useStore()
  const [img, setImg] = useState(''), [left, setLeft] = useState(0)
  useEffect(() => {
    QRCode.toDataURL(pay.payload, { width: 240 }).then(setImg)
    let n = 0
    const tick = () => {
      setLeft(Math.max(0, Math.floor((new Date(pay.expiresAt) - Date.now()) / 1000)))
      if (++n % 3 === 0) api('payments/orders/' + pay.id).then(p => { if (p.status === 'paid') { toast('Thanh toán thành công'); setPay(null); location.hash = '#/orders' } }).catch(() => {})
    }
    tick(); const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [pay])
  const demo = () => { const s = prompt('DEMO: nhập Payment:WebhookSecret'); if (s) run(() => api('payments/confirm', { method: 'POST', body: { qrPayload: pay.payload }, headers: { 'X-Webhook-Secret': s } })) }
  const renew = () => run(async () => setPay({ ...pay, ...await api(`payments/orders/${pay.id}/qr`, { method: 'POST' }) }))
  return <div className="fixed inset-0 z-20 grid place-items-center bg-slate-900/60 p-4"><div className={box + ' w-full max-w-sm text-center'}>
    <h2 className="text-xl font-bold">Đơn {pay.code}</h2><p className="text-sky-700">{vnd(pay.total)}</p>
    <img src={img} alt="Mã QR thanh toán" className={'mx-auto ' + (left ? '' : 'opacity-20')} />
    <p className="mb-3 font-semibold">{left ? `Còn ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Mã đã hết hạn'}</p>
    <div className="flex justify-center gap-2">{left ? <button className={btn} onClick={demo}>Giả lập thanh toán</button> : <button className={btn} onClick={renew}>Tạo mã mới</button>}<button className={ghost} onClick={() => setPay(null)}>Đóng</button></div>
  </div></div>
}

function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => { const f = () => setHash(location.hash); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const { token, role, name, msg, pay, logout } = useStore()
  const [, page, id] = hash.split('/')
  const customer = role === 'customer'
  const home = !['p', 'login', 'cart', 'orders', 'order', 'profile', 'admin'].includes(page)
  const view = page === 'p' ? <Product key={id} id={id} /> : page === 'login' && !token ? <Login />
    : page === 'profile' && token ? <Profile />
    : page === 'order' && token ? <OrderDetail key={id} id={id} /> : page === 'admin' && role === 'admin' ? <Admin tab={id} />
    : page === 'cart' && customer ? <Cart /> : page === 'orders' && customer ? <Orders /> : <Shop />
  return <>
    <header className={home ? 'absolute inset-x-0 top-0 z-10 border-b border-white/10 text-white' : 'sticky top-0 z-10 border-b border-sky-100 bg-white/90 backdrop-blur'}>
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-4">
        <a href="#/" className="mr-auto text-xl font-extrabold">♻️ Secondhand MTK</a>
        {customer && <><a href="#/cart">Giỏ hàng</a><a href="#/orders">Đơn hàng</a></>}
        {role === 'admin' && <a href="#/admin">Quản trị</a>}
        {token ? <><a href="#/profile">{name}</a><button className={ghost} onClick={logout}>Đăng xuất</button></> : <a href="#/login" className={btn}>Đăng nhập</a>}
      </nav>
    </header>
    <main className={home ? '' : 'mx-auto max-w-6xl px-4 py-8'}>{view}</main>
    {pay && <PayModal />}
    {msg && <div role="status" className="fixed bottom-6 left-1/2 z-30 -translate-x-1/2 rounded-xl bg-slate-900 px-5 py-3 text-white">{msg}</div>}
  </>
}
createRoot(document.getElementById('root')).render(<App />)
