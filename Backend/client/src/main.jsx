import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import QRCode from 'qrcode'
import { useStore, api, run, vnd, buyNow } from './store'
import './index.css'
import { btn, btnAccent, ghost, box, field, STATUS } from './ui'
import { useLoad } from './useLoad'
import { Profile, OrderDetail, ReviewForm, Admin } from './pages'
import { Header, Footer } from './components/Layout'
import { Shop } from './components/Shop'

const Photo = ({ p }) => (
  <div className="aspect-[3/4] overflow-hidden rounded-2xl bg-[#F4F5F7] grid place-items-center text-6xl">
    {p.image_url ? (
      <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
    ) : (
      <span>🛍️</span>
    )}
  </div>
)

async function addCart(id) {
  const { token, toast, refreshCartCount } = useStore.getState()
  if (!token) return (location.hash = '#/login')
  await run(async () => {
    await api('cart', { method: 'POST', body: { productId: id, quantity: 1 } })
    toast('Đã thêm vào giỏ hàng')
    refreshCartCount()
  })
}

function Product({ id }) {
  const [p] = useLoad('products/' + id)
  const [reviews, reload] = useLoad(`products/${id}/reviews`)
  const role = useStore((s) => s.role)
  if (!p) return null
  const available = p.status === 'còn hàng'

  return (
    <div className="space-y-10">
      <nav className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <a href="#/" className="hover:text-[#1C2536]">
          Trang chủ
        </a>
        <span>/</span>
        <span className="capitalize text-slate-700">{p.category_name || 'Sản phẩm'}</span>
        <span>/</span>
        <span className="truncate text-slate-900 font-semibold">{p.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr]">
        <div className="relative">
          <Photo p={p} />
          {available && p.condition_note && (
            <span className="absolute top-4 right-4 rounded-sm bg-red-600 px-3 py-1 text-xs font-bold text-white shadow">
              Độ mới {p.condition_note}
            </span>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
              SKU: {p.sku} · <span className="capitalize">{p.category_name}</span>
            </p>
            <h1 className="mt-1.5 text-2xl font-extrabold text-[#1C2536] sm:text-3xl">{p.name}</h1>
            <div className="mt-3 flex items-center gap-4">
              <p className="text-3xl font-extrabold text-red-600">{vnd(p.price)}</p>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  available ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {available ? 'Còn hàng sẵn' : 'Đã bán / Hết hàng'}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-100 bg-[#FFF9EC] p-4 text-sm text-slate-700 space-y-1.5">
            <p className="font-bold text-[#1C2536]">Cam kết chất lượng SHOP MTK</p>
            <p>• Độ mới thực tế: <b>{p.condition_note || 'Đã kiểm định'}</b></p>
            <p>• Kiểm tra kỹ lưỡng, vệ sinh sạch trước khi đóng gói</p>
            <p>• Hỗ trợ thanh toán QR tức thì & đổi trả trong 7 ngày</p>
          </div>

          {p.description && (
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Mô tả chi tiết</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{p.description}</p>
            </div>
          )}

          {!available ? (
            <div className="rounded-full bg-slate-100 px-6 py-3 text-center text-sm font-bold text-slate-500">
              Sản phẩm hiện đã hết hàng
            </div>
          ) : (
            role !== 'admin' && (
              <div className="flex flex-wrap gap-3 pt-1">
                <button className={btn + ' flex-1 py-3.5 text-base'} onClick={() => buyNow(p.product_id)}>
                  Mua hàng
                </button>
                <button className={btnAccent + ' flex-1 py-3.5 text-base'} onClick={() => addCart(p.product_id)}>
                  Thêm vào giỏ hàng
                </button>
                <a href="#/cart" className={ghost + ' py-3.5 px-6'}>
                  Xem giỏ hàng
                </a>
              </div>
            )
          )}

          {/* Reviews */}
          <div className="border-t border-slate-200 pt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#1C2536]">Đánh giá từ khách hàng</h2>
              {Number(p.review_count || 0) > 0 && (
                <span className="text-sm font-bold text-amber-600">
                  ★ {Number(p.avg_rating).toFixed(1)} ({p.review_count} đánh giá)
                </span>
              )}
            </div>
            <div className="space-y-3">
              {reviews?.map((r) => (
                <div key={r.review_id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between">
                    <b className="text-sm text-slate-900">{r.full_name}</b>
                    <span className="text-xs font-bold text-amber-500">{'★'.repeat(r.rating)}</span>
                  </div>
                  {r.comment && <p className="mt-1.5 text-sm text-slate-600">{r.comment}</p>}
                </div>
              ))}
              {reviews && !reviews.length && (
                <p className="text-sm text-slate-500">Chưa có đánh giá nào cho sản phẩm này.</p>
              )}
            </div>
            {role === 'customer' && <ReviewForm id={id} onDone={reload} />}
          </div>
        </div>
      </div>
    </div>
  )
}

function Login() {
  const [mode, setMode] = useState('in')
  const [f, setF] = useState({})
  const { login, toast, refreshCartCount } = useStore()
  const input = (k, label, type = 'text') => (
    <label className="block text-sm font-semibold text-slate-700">
      {label}
      <input
        type={type}
        required
        className={field + ' mt-1.5'}
        value={f[k] || ''}
        onChange={(e) => setF({ ...f, [k]: e.target.value })}
      />
    </label>
  )
  const submit = (e) => {
    e.preventDefault()
    run(async () => {
      const post = (p, body) => api('auth/' + p, { method: 'POST', body })
      if (mode === 'in') {
        const d = await post('login', { userOrEmail: f.user, password: f.password })
        login(d)
        refreshCartCount()
        location.hash = '#/'
        return
      }
      if (mode === 'up') {
        await post('register', { ...f, username: f.user })
        toast('Đăng ký thành công, hãy đăng nhập')
        setMode('in')
      }
      if (mode === 'forgot') {
        await post('forgot-password', { email: f.email })
        toast('Nếu email đã đăng ký, mã đã được gửi')
        setMode('reset')
      }
      if (mode === 'reset') {
        await post('reset-password', { email: f.email, code: f.code, newPassword: f.password })
        toast('Đã đặt lại mật khẩu')
        setMode('in')
      }
    })
  }
  const title = {
    in: 'Đăng nhập',
    up: 'Tạo tài khoản',
    forgot: 'Quên mật khẩu',
    reset: 'Đặt lại mật khẩu',
  }[mode]

  return (
    <div className="mx-auto max-w-md py-6">
      <form onSubmit={submit} className={box + ' space-y-4 p-7'}>
        <div className="text-center">
          <span className="inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-700">
            SHOP MTK
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-[#1C2536]">{title}</h1>
        </div>

        {mode === 'up' && input('fullName', 'Họ và tên')}
        {(mode === 'in' || mode === 'up') &&
          input('user', mode === 'in' ? 'Tên đăng nhập hoặc email' : 'Tên đăng nhập')}
        {(mode === 'up' || mode === 'forgot') && input('email', 'Email', 'email')}
        {mode === 'reset' && input('code', 'Mã 6 số trong email')}
        {mode !== 'forgot' &&
          input('password', mode === 'reset' ? 'Mật khẩu mới' : 'Mật khẩu', 'password')}

        <button className={btnAccent + ' w-full py-3 text-sm'}>{title}</button>

        <div className="flex justify-between pt-1 text-sm font-medium text-slate-600">
          <button
            type="button"
            className="hover:text-[#1C2536] cursor-pointer"
            onClick={() => setMode(mode === 'in' ? 'up' : 'in')}
          >
            {mode === 'in' ? 'Tạo tài khoản mới' : 'Quay lại đăng nhập'}
          </button>
          {mode === 'in' && (
            <button
              type="button"
              className="hover:text-[#1C2536] cursor-pointer"
              onClick={() => setMode('forgot')}
            >
              Quên mật khẩu?
            </button>
          )}
        </div>
      </form>
    </div>
  )
}

function Cart() {
  const [c, reload] = useLoad('cart')
  const [me] = useLoad('auth/me')
  const { setPay, refreshCartCount } = useStore()

  const qty = (id, quantity) =>
    run(async () => {
      await api('cart/' + id, { method: 'PUT', body: { quantity } })
      reload()
      refreshCartCount()
    })

  const order = (e) => {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.target))
    run(async () => {
      const o = await api('orders', { method: 'POST', body })
      setPay({
        id: o.orderId,
        code: o.orderCode,
        total: o.total,
        payload: o.qr.payload,
        expiresAt: o.qr.expiresAt,
      })
      reload()
      refreshCartCount()
    })
  }

  if (!c) return null
  if (!c.items.length)
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-16 text-center">
        <p className="text-lg font-bold text-[#1C2536]">Giỏ hàng của bạn đang trống</p>
        <p className="mt-1 text-sm text-slate-500">Hãy khám phá thêm các sản phẩm 2hand tuyển chọn nhé.</p>
        <a href="#/" className={btn + ' mt-5'}>
          Tiếp tục mua sắm
        </a>
      </div>
    )

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Thanh toán</p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#1C2536]">Giỏ hàng của bạn</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3">
          {c.items.map((i) => (
            <div key={i.product_id} className={box + ' flex flex-wrap items-center justify-between gap-4'}>
              <div className="flex items-center gap-4">
                <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100 grid place-items-center text-xl">
                  {i.image_url ? (
                    <img src={i.image_url} alt={i.name} className="h-full w-full object-cover" />
                  ) : (
                    '🛍️'
                  )}
                </div>
                <div>
                  <a href={'#/p/' + i.product_id} className="font-bold text-slate-900 hover:underline">
                    {i.name}
                  </a>
                  <p className="text-sm font-bold text-red-600">
                    {vnd(i.price)}
                    {i.status !== 'còn hàng' && (
                      <span className="ml-2 text-xs text-slate-500">(hết hàng)</span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 hover:bg-slate-50 cursor-pointer"
                  onClick={() => qty(i.product_id, i.quantity - 1)}
                >
                  −
                </button>
                <span className="w-7 text-center text-sm font-bold">{i.quantity}</span>
                <button
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 hover:bg-slate-50 cursor-pointer"
                  onClick={() => qty(i.product_id, i.quantity + 1)}
                >
                  +
                </button>
                <button
                  className="ml-2 text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                  onClick={() => qty(i.product_id, 0)}
                >
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={order} className={box + ' h-fit space-y-3.5'}>
          <div className="border-b border-slate-100 pb-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Tổng đơn hàng</p>
            <p className="mt-0.5 text-2xl font-extrabold text-red-600">{vnd(c.total)}</p>
          </div>
          <input
            name="receiverName"
            required
            placeholder="Họ tên người nhận"
            defaultValue={me?.full_name}
            key={'n' + me?.user_id}
            className={field}
          />
          <input
            name="receiverPhone"
            required
            placeholder="Số điện thoại"
            defaultValue={me?.phone || ''}
            key={'p' + me?.user_id}
            className={field}
          />
          <input
            name="shippingAddress"
            required
            placeholder="Địa chỉ giao hàng"
            defaultValue={me?.default_address || ''}
            key={'a' + me?.user_id}
            className={field}
          />
          <input name="note" placeholder="Ghi chú (không bắt buộc)" className={field} />
          <button className={btnAccent + ' w-full py-3'}>Đặt hàng & lấy mã QR</button>
        </form>
      </div>
    </div>
  )
}

function Orders() {
  const pay = useStore((s) => s.pay)
  const setPay = useStore((s) => s.setPay)
  const [list, reload] = useLoad('orders', pay)
  const payNow = (o) =>
    run(async () => {
      const q = await api(`payments/orders/${o.order_id}/qr`, { method: 'POST' })
      setPay({ id: o.order_id, code: o.order_code, total: o.total_amount, ...q })
    })
  const cancel = (id) =>
    run(async () => {
      await api(`orders/${id}/cancel`, { method: 'POST' })
      reload()
    })
  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Lịch sử mua sắm</p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#1C2536]">Đơn hàng của tôi</h1>
      </div>
      <div className="space-y-3">
        {list?.map((o) => (
          <div key={o.order_id} className={box + ' flex flex-wrap items-center justify-between gap-3'}>
            <div>
              <a href={'#/order/' + o.order_id} className="text-base font-extrabold text-[#1C2536] hover:underline">
                {o.order_code}
              </a>
              <p className="mt-0.5 text-sm text-slate-500">
                <span className="font-semibold text-slate-700">{STATUS[o.order_status]}</span> ·{' '}
                <span className="font-bold text-red-600">{vnd(o.total_amount)}</span>
              </p>
            </div>
            {o.order_status === 'pending_payment' && (
              <div className="flex gap-2">
                <button className={ghost} onClick={() => cancel(o.order_id)}>
                  Hủy đơn
                </button>
                <button className={btnAccent} onClick={() => payNow(o)}>
                  Thanh toán QR
                </button>
              </div>
            )}
          </div>
        ))}
        {list && !list.length && <p className="text-sm text-slate-500">Bạn chưa có đơn hàng nào.</p>}
      </div>
    </div>
  )
}

function PayModal() {
  const { pay, setPay, toast } = useStore()
  const [img, setImg] = useState('')
  const [left, setLeft] = useState(0)
  useEffect(() => {
    QRCode.toDataURL(pay.payload, { width: 240 }).then(setImg)
    let n = 0
    const tick = () => {
      setLeft(Math.max(0, Math.floor((new Date(pay.expiresAt) - Date.now()) / 1000)))
      if (++n % 3 === 0)
        api('payments/orders/' + pay.id)
          .then((p) => {
            if (p.status === 'paid') {
              toast('Thanh toán thành công')
              setPay(null)
              location.hash = '#/orders'
            }
          })
          .catch(() => {})
    }
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [pay])

  const demo = () => {
    const s = prompt('DEMO: nhập Payment:WebhookSecret')
    if (s)
      run(() =>
        api('payments/confirm', {
          method: 'POST',
          body: { qrPayload: pay.payload },
          headers: { 'X-Webhook-Secret': s },
        }),
      )
  }
  const renew = () =>
    run(async () => setPay({ ...pay, ...(await api(`payments/orders/${pay.id}/qr`, { method: 'POST' })) }))

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4">
      <div className={box + ' w-full max-w-sm text-center shadow-2xl'}>
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Quét mã thanh toán</p>
        <h2 className="mt-1 text-xl font-extrabold text-[#1C2536]">Đơn {pay.code}</h2>
        <p className="mt-1 text-lg font-extrabold text-red-600">{vnd(pay.total)}</p>
        <img
          src={img}
          alt="Mã QR thanh toán"
          className={'mx-auto my-3 rounded-xl border border-slate-100 p-2 ' + (left ? '' : 'opacity-20')}
        />
        <p className="mb-4 text-sm font-bold text-slate-700">
          {left
            ? `Hết hạn sau ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
            : 'Mã QR đã hết hạn'}
        </p>
        <div className="flex justify-center gap-2">
          {left ? (
            <button className={btnAccent} onClick={demo}>
              Giả lập thanh toán
            </button>
          ) : (
            <button className={btn} onClick={renew}>
              Tạo mã mới
            </button>
          )}
          <button className={ghost} onClick={() => setPay(null)}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  )
}

function App() {
  const [hash, setHash] = useState(location.hash)
  const { token, role, msg, pay, refreshCartCount } = useStore()

  useEffect(() => {
    const f = () => setHash(location.hash)
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])

  useEffect(() => {
    refreshCartCount()
  }, [token, role])

  const [, page, id] = hash.split('/')
  const customer = role === 'customer'
  const home = !['p', 'login', 'cart', 'orders', 'order', 'profile', 'admin'].includes(page)

  const navigateHomeAndScroll = () => {
    if (!home) location.hash = '#/'
    setTimeout(() => document.getElementById('list')?.scrollIntoView({ behavior: 'smooth' }), 80)
  }

  const view =
    page === 'p' ? (
      <Product key={id} id={id} />
    ) : page === 'login' && !token ? (
      <Login />
    ) : page === 'profile' && token ? (
      <Profile />
    ) : page === 'order' && token ? (
      <OrderDetail key={id} id={id} />
    ) : page === 'admin' && role === 'admin' ? (
      <Admin tab={id} />
    ) : page === 'cart' && customer ? (
      <Cart />
    ) : page === 'orders' && customer ? (
      <Orders />
    ) : (
      <Shop />
    )

  const isAdminView = page === 'admin' && role === 'admin'

  if (isAdminView) {
    return (
      <>
        <Admin tab={id} />
        {msg && (
          <div
            role="status"
            className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-xl"
          >
            {msg}
          </div>
        )}
      </>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Header onNavigateHome={navigateHomeAndScroll} />
      <main className={home ? 'flex-1' : 'mx-auto w-full max-w-[1380px] flex-1 px-4 py-8 lg:px-10'}>
        {view}
      </main>
      <Footer onNavigateHome={navigateHomeAndScroll} />
      {pay && <PayModal />}
      {msg && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#1C2536] px-6 py-3 text-sm font-semibold text-white shadow-xl"
        >
          {msg}
        </div>
      )}
    </div>
  )
}

createRoot(document.getElementById('root')).render(<App />)
