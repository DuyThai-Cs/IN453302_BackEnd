import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { useLoad } from '../useLoad'
import { ProductCard } from './ProductCard'

const HERO_SLIDES = [
  {
    eyebrow: 'BỘ SƯU TẬP 2HAND TUYỂN CHỌN',
    title: 'ĐỒ CŨ CHẤT LƯỢNG,\nPHONG CÁCH MỚI',
    desc: 'Từng sản phẩm áo khoác, balo, mũ, giày đều được kiểm định độ mới minh bạch từ 90%+ và vệ sinh kỹ trước khi lên kệ.',
    cta: 'Mua sắm ngay',
    bg: 'from-[#172133] via-[#1f2d45] to-[#2c3d59]',
    accent: '#FCAF17',
    img: '/images/khoac-001.jpg',
    tag: 'Độ mới 92% · Giá tiết kiệm',
  },
  {
    eyebrow: 'SỐNG XANH · THỜI TRANG TUẦN HOÀN',
    title: 'CHỌN ĐỒ BỀN VỮNG,\nTIẾT KIỆM ĐẾN 70%',
    desc: 'Phối đồ sành điệu mỗi ngày cùng kho đồ secondhand được tuyển lọc kỹ càng, giá sinh viên và thanh toán QR tức thì.',
    cta: 'Khám phá kho đồ',
    bg: 'from-[#1E293B] via-[#27364d] to-[#3B4252]',
    accent: '#FCAF17',
    img: '/images/balo-001.png',
    tag: 'Balo Canvas · Sẵn hàng',
  },
  {
    eyebrow: 'TRẢI NGHIỆM MUA SẮM THÔNG MINH',
    title: 'ĐẶT HÀNG NHANH,\nQUÉT MÃ QR TRONG 30S',
    desc: 'Theo dõi trạng thái đơn hàng theo thời gian thực, hỗ trợ đổi trả trong 7 ngày nếu sản phẩm không đúng mô tả.',
    cta: 'Xem sản phẩm hot',
    bg: 'from-[#2A1F1D] via-[#3A2B26] to-[#1C2536]',
    accent: '#FCAF17',
    img: '/images/mu-001.jpg',
    tag: 'Thanh toán QR bảo mật',
  },
]

const COLLECTIONS = [
  {
    title: 'Áo khoác Denim & Streetwear',
    subtitle: 'BST ÁO KHOÁC',
    slug: 'khoac',
    img: '/images/khoac-001.jpg',
    fallbackBg: 'from-slate-800 to-slate-950',
  },
  {
    title: 'Balo đi học & du lịch',
    subtitle: 'BST BALO',
    slug: 'balo',
    img: '/images/balo-001.png',
    fallbackBg: 'from-amber-800 to-stone-900',
  },
  {
    title: 'Mũ & Phụ kiện năng động',
    subtitle: 'BST PHỤ KIỆN',
    slug: 'mu',
    img: '/images/mu-001.jpg',
    fallbackBg: 'from-sky-900 to-slate-900',
  },
  {
    title: 'Kho đồ mới lên kệ hôm nay',
    subtitle: 'TUYỂN CHỌN 90%+',
    slug: '',
    status: 'còn hàng',
    img: '/images/balo-01.jpg',
    fallbackBg: 'from-emerald-900 to-slate-950',
  },
]

const BLOGS = [
  {
    id: 1,
    date: '16/12/2026',
    tag: 'Cẩm nang 2Hand',
    title: 'Cách kiểm tra độ mới áo khoác denim & vải canvas trước khi chốt đơn',
    img: '/images/khoac-001.jpg',
    content:
      'Khi chọn mua đồ secondhand, hãy chú ý 3 điểm: đường chỉ vai và gấu áo, khóa kéo kim loại và độ giữ form của chất liệu. Tại SHOP MTK, mỗi sản phẩm đều được đánh giá độ mới theo phần trăm thực tế và chụp ảnh chi tiết để bạn an tâm lựa chọn.',
  },
  {
    id: 2,
    date: '14/12/2026',
    tag: 'Sống xanh',
    title: 'Thời trang tuần hoàn: Vì sao một chiếc balo 2hand giúp giảm rác thải dệt may?',
    img: '/images/balo-001.png',
    content:
      'Tái sử dụng một món đồ thời trang còn tốt giúp kéo dài vòng đời sản phẩm thêm nhiều năm, giảm lượng nước và năng lượng sản xuất mới. SHOP MTK cam kết vệ sinh, khử khuẩn sạch sẽ trước khi giao đến tay khách hàng.',
  },
  {
    id: 3,
    date: '10/12/2026',
    tag: 'Mẹo phối đồ',
    title: '3 công thức phối mũ lưỡi trai & áo khoác 2hand chuẩn phong cách tối giản',
    img: '/images/mu-001.jpg',
    content:
      'Chỉ cần kết hợp áo thun trơn, quần jean ống đứng và một chiếc áo khoác denim hoặc mũ canvas trung tính, bạn đã có ngay set đồ gọn gàng, năng động cho cả đi học lẫn đi chơi cuối tuần.',
  },
]

function useCountdown(initialSeconds = 5 * 3600 + 42 * 60 + 18) {
  const [sec, setSec] = useState(initialSeconds)
  useEffect(() => {
    const t = setInterval(() => setSec((s) => (s > 0 ? s - 1 : initialSeconds)), 1000)
    return () => clearInterval(t)
  }, [initialSeconds])
  const hh = String(Math.floor(sec / 3600)).padStart(2, '0')
  const mm = String(Math.floor((sec % 3600) / 60)).padStart(2, '0')
  const ss = String(sec % 60).padStart(2, '0')
  return { hh, mm, ss }
}

export function Shop() {
  const { shopFilter, setShopFilter, shopPage, setShopPage } = useStore()
  const { q, cat, status } = shopFilter

  const [slide, setSlide] = useState(0)
  const [policyOpen, setPolicyOpen] = useState(false)
  const [activeBlog, setActiveBlog] = useState(null)

  const [cats] = useLoad('categories')
  const [d] = useLoad(
    `products?q=${encodeURIComponent(q)}&categoryId=${cat}&status=${encodeURIComponent(status)}&page=${shopPage}&size=10`,
  )
  const [featured] = useLoad('products?status=c%C3%B2n%20h%C3%A0ng&page=1&size=5')
  const timer = useCountdown()

  useEffect(() => {
    const t = setInterval(() => setSlide((s) => (s + 1) % HERO_SLIDES.length), 6000)
    return () => clearInterval(t)
  }, [])

  const scrollToList = () => {
    document.getElementById('list')?.scrollIntoView({ behavior: 'smooth' })
  }

  const pickCategory = (categoryId) => {
    setShopFilter({ cat: categoryId })
  }

  const pickCollection = (col) => {
    const found = col.slug ? cats?.find((c) => c.slug === col.slug) : null
    setShopFilter({
      cat: found ? found.category_id : '',
      status: col.status || '',
      q: '',
    })
    scrollToList()
  }

  const hasActiveFilter = Boolean(q || cat !== '' || status)
  const totalPages = d && d.total > d.size ? Math.ceil(d.total / d.size) : 0
  const cur = HERO_SLIDES[slide]

  return (
    <div className="bg-white">
      {/* 1. HERO CAROUSEL */}
      <section className="relative overflow-hidden bg-[#172133]">
        <div className={`bg-gradient-to-r ${cur.bg} transition-colors duration-500`}>
          <div className="mx-auto grid min-h-[420px] max-w-[1380px] items-center gap-8 px-4 py-12 sm:min-h-[480px] lg:grid-cols-[1.15fr_0.85fr] lg:px-10 lg:py-14">
            <div className="text-white">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-bold tracking-wider text-[#FCAF17]">
                ♻️ {cur.eyebrow}
              </span>
              <h1 className="mt-4 whitespace-pre-line text-3xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl">
                {cur.title}
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
                {cur.desc}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={scrollToList}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-bold text-[#1C2536] shadow-lg transition hover:bg-[#FCAF17] cursor-pointer"
                >
                  <span>{cur.cta}</span>
                  <span>→</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShopFilter({ q: '', cat: '', status: 'còn hàng' })
                    scrollToList()
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15 cursor-pointer"
                >
                  <span>Hàng có sẵn</span>
                </button>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-md">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/15 bg-slate-900/50 shadow-2xl">
                <img
                  src={cur.img}
                  alt={cur.tag}
                  className="h-full w-full object-cover transition duration-700"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-4 text-white">
                  <span className="inline-block rounded-full bg-[#FCAF17] px-3 py-1 text-xs font-bold text-[#1C2536]">
                    {cur.tag}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Carousel Prev / Next Arrows */}
        <button
          type="button"
          onClick={() => setSlide((s) => (s - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
          aria-label="Slide trước"
          className="hidden sm:flex absolute left-4 top-1/2 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-md transition hover:bg-white cursor-pointer"
        >
          ‹
        </button>
        <button
          type="button"
          onClick={() => setSlide((s) => (s + 1) % HERO_SLIDES.length)}
          aria-label="Slide tiếp theo"
          className="hidden sm:flex absolute right-4 top-1/2 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-md transition hover:bg-white cursor-pointer"
        >
          ›
        </button>

        {/* Bottom Indicator Dots */}
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.eyebrow}
              type="button"
              onClick={() => setSlide(idx)}
              aria-label={`Slide ${idx + 1}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === slide ? 'w-7 bg-[#FCAF17]' : 'w-2 bg-white/50 hover:bg-white/80'
              }`}
            />
          ))}
        </div>
      </section>

      {/* 2. SLIM WARM-CREAM POLICY STRIP (YODY signature strip) */}
      <div className="border-b border-amber-100 bg-[#FFF9EC] px-4 py-2.5 text-center text-xs sm:text-sm text-slate-700">
        <span>Không hài lòng, đổi trả trong 7 ngày · Kiểm tra kỹ độ mới từng món · Thanh toán QR nhanh chóng </span>
        <button
          type="button"
          onClick={() => setPolicyOpen(true)}
          className="ml-1 font-bold text-[#1C2536] underline decoration-[#FCAF17] underline-offset-4 hover:text-amber-700 cursor-pointer"
        >
          Xem chính sách ↗
        </button>
      </div>

      {/* 3. FLASH SALE / TUYỂN CHỌN GIÁ TỐT MODULE */}
      {featured?.items?.length > 0 && (
        <section className="mx-auto max-w-[1380px] px-4 pt-8 lg:px-10">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {/* Red Flash Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-red-600 px-5 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FCAF17] text-sm font-black text-[#1C2536]">
                  ⚡
                </span>
                <h2 className="text-base font-extrabold uppercase tracking-wide sm:text-lg">
                  DEAL 2HAND TUYỂN CHỌN
                </h2>
                <span className="hidden rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold sm:inline">
                  Số lượng giới hạn mỗi mẫu 1 món
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="text-red-100">Ưu đãi kết thúc sau</span>
                <div className="flex items-center gap-1 font-mono text-sm font-extrabold">
                  <span className="rounded bg-[#1C2536] px-2 py-1 text-white">{timer.hh}</span>
                  <span>:</span>
                  <span className="rounded bg-[#1C2536] px-2 py-1 text-white">{timer.mm}</span>
                  <span>:</span>
                  <span className="rounded bg-[#1C2536] px-2 py-1 text-white">{timer.ss}</span>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {featured.items.map((p) => (
                  <ProductCard key={p.product_id} p={p} />
                ))}
              </div>
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={scrollToList}
                  className="rounded-full border border-slate-300 bg-white px-7 py-2 text-sm font-semibold text-slate-800 transition hover:border-[#1C2536] hover:bg-slate-50 cursor-pointer"
                >
                  Xem thêm sản phẩm
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4. 4-COLUMN COLLECTION GRID (YODY BST THU ĐÔNG style) */}
      <section className="mx-auto max-w-[1380px] px-4 pt-12 lg:px-10">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-amber-600">
              Khám phá theo phong cách
            </p>
            <h2 className="mt-1 text-xl font-extrabold uppercase tracking-tight text-[#1C2536] sm:text-2xl">
              BST ĐỒ 2HAND NỔI BẬT
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {COLLECTIONS.map((col) => (
            <button
              key={col.subtitle}
              type="button"
              onClick={() => pickCollection(col)}
              className="group relative aspect-[3/4] overflow-hidden rounded-2xl bg-slate-900 text-left shadow-sm cursor-pointer"
            >
              <img
                src={col.img}
                alt={col.title}
                loading="lazy"
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-white">
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#FCAF17]">
                  {col.subtitle}
                </p>
                <h3 className="mt-1 text-base font-extrabold leading-snug sm:text-lg">{col.title}</h3>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-[#1C2536] transition group-hover:bg-[#FCAF17]">
                  Khám phá ngay →
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 5. MAIN CATALOG SHOWCASE (#list) */}
      <section id="list" className="mx-auto max-w-[1380px] px-4 pt-14 lg:px-10">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
              Danh mục sản phẩm
            </p>
            <h2 className="mt-1 text-xl font-extrabold uppercase tracking-tight text-[#1C2536] sm:text-2xl">
              KHO ĐỒ SHOP MTK
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              value={q}
              onChange={(e) => setShopFilter({ q: e.target.value })}
              placeholder="Lọc nhanh tên hoặc SKU..."
              className="w-48 sm:w-56 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm outline-none focus:border-[#1C2536] focus:bg-white"
            />
            <select
              value={status}
              onChange={(e) => setShopFilter({ status: e.target.value })}
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 outline-none focus:border-[#1C2536]"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="còn hàng">Còn hàng</option>
              <option value="hết hàng">Hết hàng</option>
            </select>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => setShopFilter({ q: '', cat: '', status: '' })}
                className="rounded-full bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                Xóa lọc ✕
              </button>
            )}
          </div>
        </div>

        {/* Category Pills */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-5">
          {[{ category_id: '', name: 'Tất cả' }, ...(cats || [])].map((c) => {
            const active = String(cat) === String(c.category_id)
            return (
              <button
                key={String(c.category_id)}
                type="button"
                onClick={() => pickCategory(c.category_id)}
                className={`shrink-0 rounded-full px-5 py-2 text-sm font-semibold capitalize transition cursor-pointer ${
                  active
                    ? 'bg-[#1C2536] text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                }`}
              >
                {c.name}
              </button>
            )
          })}
          {d && (
            <span className="ml-auto shrink-0 text-xs font-medium text-slate-500">
              {d.total} sản phẩm
            </span>
          )}
        </div>

        {/* Product Grid */}
        {!d ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-2.5 animate-pulse">
                <div className="aspect-[3/4] rounded-lg bg-slate-100" />
                <div className="h-4 w-24 rounded bg-slate-100" />
                <div className="h-4 w-full rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : d.items.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {d.items.map((p) => (
              <ProductCard key={p.product_id} p={p} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 py-14 text-center">
            <p className="text-base font-semibold text-slate-700">
              Không tìm thấy sản phẩm phù hợp.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Thử đổi từ khóa tìm kiếm hoặc chọn danh mục khác.
            </p>
            <button
              type="button"
              onClick={() => setShopFilter({ q: '', cat: '', status: '' })}
              className="mt-4 rounded-full bg-[#1C2536] px-6 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              Xem tất cả sản phẩm
            </button>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={shopPage <= 1}
              onClick={() => setShopPage(shopPage - 1)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-700 disabled:opacity-40 cursor-pointer"
            >
              ‹
            </button>
            {Array.from({ length: totalPages }, (_, i) => {
              const pageNum = i + 1
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setShopPage(pageNum)}
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition cursor-pointer ${
                    shopPage === pageNum
                      ? 'bg-[#1C2536] text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                  }`}
                >
                  {pageNum}
                </button>
              )
            })}
            <button
              type="button"
              disabled={shopPage >= totalPages}
              onClick={() => setShopPage(shopPage + 1)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-700 disabled:opacity-40 cursor-pointer"
            >
              ›
            </button>
          </div>
        )}
      </section>

      {/* 6. MID-PAGE PROMO BANNER */}
      <section className="mx-auto max-w-[1380px] px-4 pt-14 lg:px-10">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#1C2536] via-[#24324a] to-[#1C2536] px-6 py-10 text-white sm:px-12 sm:py-12">
          <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <span className="inline-block rounded-full bg-[#FCAF17] px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#1C2536]">
                Ưu đãi thành viên SHOP MTK
              </span>
              <h2 className="mt-3 text-2xl font-extrabold uppercase leading-tight sm:text-3xl">
                THỜI TRANG TUẦN HOÀN — CHỌN LỌC TỪNG MÓN ĐỒ CHẤT
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Đăng nhập tài khoản khách hàng để lưu giỏ hàng, thanh toán mã QR và đánh giá sản phẩm đã mua.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setShopFilter({ q: '', cat: '', status: 'còn hàng' })
                  scrollToList()
                }}
                className="rounded-full bg-white px-7 py-3 text-sm font-bold text-[#1C2536] transition hover:bg-[#FCAF17] cursor-pointer"
              >
                Mua ngay →
              </button>
              <a
                href="#/login"
                className="rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Đăng nhập / Đăng ký
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 7. BLOG / CẨM NANG 2HAND (3-column cards matching BLOG YODY) */}
      <section className="mx-auto max-w-[1380px] px-4 pt-14 lg:px-10">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-xl font-extrabold uppercase tracking-tight text-[#1C2536] sm:text-2xl">
            BLOG SHOP MTK
          </h2>
          <span className="text-xs font-semibold text-slate-500">Cẩm nang chọn & bảo quản đồ</span>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {BLOGS.map((b) => (
            <article
              key={b.id}
              onClick={() => setActiveBlog(b)}
              className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:shadow-md"
            >
              <div className="aspect-video overflow-hidden bg-slate-100">
                <img
                  src={b.img}
                  alt={b.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-4">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800">
                    {b.tag}
                  </span>
                  <span>·</span>
                  <span>{b.date}</span>
                </div>
                <h3 className="mt-2 line-clamp-2 text-base font-bold leading-snug text-slate-900 group-hover:text-[#1C2536]">
                  {b.title}
                </h3>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Policy Modal */}
      {policyOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4" onClick={() => setPolicyOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-extrabold text-[#1C2536]">Chính sách SHOP MTK</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 list-disc pl-5">
              <li>Mọi sản phẩm đều ghi rõ độ mới (%) và tình trạng thực tế.</li>
              <li>Hỗ trợ đổi trả trong 7 ngày nếu sản phẩm sai mô tả hoặc lỗi chưa báo trước.</li>
              <li>Thanh toán qua mã QR có thời hạn bảo mật, tự động cập nhật trạng thái đơn.</li>
            </ul>
            <button
              type="button"
              onClick={() => setPolicyOpen(false)}
              className="mt-5 w-full rounded-full bg-[#1C2536] py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}

      {/* Blog Reader Modal */}
      {activeBlog && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4" onClick={() => setActiveBlog(null)}>
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="aspect-video bg-slate-100">
              <img src={activeBlog.img} alt={activeBlog.title} className="h-full w-full object-cover" />
            </div>
            <div className="p-6">
              <p className="text-xs font-semibold text-amber-700">
                {activeBlog.tag} · {activeBlog.date}
              </p>
              <h3 className="mt-1.5 text-xl font-extrabold text-[#1C2536]">{activeBlog.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{activeBlog.content}</p>
              <button
                type="button"
                onClick={() => setActiveBlog(null)}
                className="mt-5 w-full rounded-full bg-[#1C2536] py-2.5 text-sm font-bold text-white cursor-pointer"
              >
                Đóng bài viết
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
