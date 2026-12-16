import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { useLoad } from '../useLoad'

const CAT_ICONS = {
  ao: '👕',
  quan: '👖',
  khoac: '🧥',
  giay: '👟',
  mu: '🧢',
  balo: '🎒',
}

const FOOTER_SECTIONS = [
  {
    title: 'MUA SẮM TẠI SHOP MTK',
    links: [
      { label: 'Tất cả sản phẩm 2hand', filter: { q: '', cat: '', status: '' } },
      { label: 'Sản phẩm còn hàng sẵn', filter: { q: '', cat: '', status: 'còn hàng' } },
      { label: 'Áo khoác & Thời trang thu đông', catSlug: 'khoac' },
      { label: 'Balo & Phụ kiện hàng ngày', catSlug: 'balo' },
    ],
  },
  {
    title: 'CHÍNH SÁCH KHÁCH HÀNG',
    text: 'Mỗi sản phẩm 2hand tại SHOP MTK đều được kiểm tra độ mới thực tế, vệ sinh sạch sẽ và mô tả minh bạch trước khi lên kệ. Hỗ trợ đổi trả trong vòng 7 ngày nếu sản phẩm không đúng mô tả.',
  },
  {
    title: 'HƯỚNG DẪN THANH TOÁN QR',
    text: 'Sau khi đặt hàng từ giỏ hàng, hệ thống tạo mã QR thanh toán có thời hạn rõ ràng. Đơn hàng được xác nhận tự động ngay khi giao dịch hoàn tất.',
  },
  {
    title: 'VỀ SHOP MTK',
    text: 'SHOP MTK hướng tới phong cách thời trang tuần hoàn: chọn lọc đồ đã qua sử dụng chất lượng tốt, giá hợp lý, góp phần giảm lãng phí và sống xanh mỗi ngày.',
  },
]

export function BrandLogo({ dark = false }) {
  return (
    <a href="#/" className="inline-flex items-center gap-2 select-none group">
      <svg
        className="h-8 w-10 shrink-0 transition-transform group-hover:scale-105"
        viewBox="0 0 40 32"
        fill="none"
        aria-hidden="true"
      >
        <path d="M3 6.5h34M5 9.5h30" stroke="#FCAF17" strokeWidth="2.1" strokeLinecap="round" />
        <path
          d="M6.8 22.2V11l3.7 5.6L14.2 11v11.2M17 11.2h6M20 11.2v11M25.8 11v11.2M32.2 11l-6.4 5.6 6.4 5.6"
          stroke={dark ? '#FFFFFF' : '#1C2536'}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M5 23h30M3 26h34" stroke="#FCAF17" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
      <span className="text-sm font-extrabold uppercase tracking-[0.16em] text-[#FCAF17] sm:text-base">
        2HAND
      </span>
    </a>
  )
}

export function Header({ onNavigateHome }) {
  const { token, role, name, cartCount, shopFilter, setShopFilter, logout } = useStore()
  const [cats] = useLoad('categories')
  const [menuOpen, setMenuOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const [searchText, setSearchText] = useState(shopFilter.q || '')

  useEffect(() => {
    setSearchText(shopFilter.q || '')
  }, [shopFilter.q])

  const applyFilter = (patch) => {
    setShopFilter(patch)
    setMenuOpen(false)
    onNavigateHome?.()
  }

  const handleSearch = (e) => {
    e.preventDefault()
    applyFilter({ q: searchText.trim() })
  }

  const quickChips = [
    { label: 'HÀNG MỚI VỀ', badge: 'NEW', patch: { q: '', cat: '', status: 'còn hàng' } },
    { label: 'DEAL TUYỂN CHỌN', badge: 'HOT', patch: { q: '', cat: '', status: 'còn hàng' }, red: true },
    { label: 'TẤT CẢ SẢN PHẨM', patch: { q: '', cat: '', status: '' } },
    ...(cats || []).slice(0, 3).map((c) => ({
      label: c.name.toUpperCase(),
      patch: { cat: c.category_id, q: '' },
    })),
  ]

  const apparelCats = (cats || []).filter((c) => ['ao', 'quan', 'khoac'].includes(c.slug))
  const accessoryCats = (cats || []).filter((c) => !['ao', 'quan', 'khoac'].includes(c.slug))

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-3 px-4 lg:px-10">
          {/* Left: Danh mục pill + desktop quick links */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition cursor-pointer ${
                menuOpen
                  ? 'border-[#1C2536] bg-[#1C2536] text-white'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
              }`}
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h10" />
              </svg>
              <span>Danh mục</span>
            </button>

            <nav className="hidden items-center gap-4 lg:flex text-sm font-medium text-slate-600">
              <button
                type="button"
                onClick={() => applyFilter({ q: '', cat: '', status: 'còn hàng' })}
                className="hover:text-[#1C2536] transition cursor-pointer"
              >
                Còn hàng
              </button>
              <button
                type="button"
                onClick={() => {
                  const jacket = cats?.find((c) => c.slug === 'khoac')
                  applyFilter({ cat: jacket ? jacket.category_id : '', q: '' })
                }}
                className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-600 hover:bg-red-100 transition cursor-pointer"
              >
                <span>DEAL 2HAND</span>
              </button>
            </nav>
          </div>

          {/* Center: Brand Logo */}
          <div className="shrink-0">
            <BrandLogo />
          </div>

          {/* Right: Search Pill + Cart + Auth */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <form onSubmit={handleSearch} className="relative hidden md:block w-52 lg:w-64">
              <svg
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="7" />
                <path strokeLinecap="round" d="m20 20-3.5-3.5" />
              </svg>
              <input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm kiếm sản phẩm..."
                className="w-full rounded-full border border-slate-200 bg-slate-50/80 py-2 pr-8 pl-9 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-[#FCAF17] focus:bg-white"
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchText('')
                    applyFilter({ q: '' })
                  }}
                  aria-label="Xóa tìm kiếm"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  ✕
                </button>
              )}
            </form>

            {role !== 'admin' && (
              <a
                href={token ? '#/cart' : '#/login'}
                aria-label="Giỏ hàng"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 transition hover:border-slate-400"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 7h12l-1 13H7L6 7Zm3 0V6a3 3 0 0 1 6 0v1"
                  />
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
                    {cartCount}
                  </span>
                )}
              </a>
            )}

            {token ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserOpen((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition hover:border-slate-400 cursor-pointer"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FCAF17] text-[11px] font-bold text-[#1C2536]">
                    {(name || 'U').slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden max-w-[110px] truncate sm:inline">{name}</span>
                  <svg className="h-3.5 w-3.5 text-slate-500" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fillRule="evenodd"
                      d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>

                {userOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setUserOpen(false)} />
                    <div className="absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                      <div className="border-b border-slate-100 px-3 py-2">
                        <p className="truncate text-sm font-bold text-slate-900">{name}</p>
                        <p className="text-xs text-slate-500">
                          {role === 'admin' ? 'Quản trị viên' : 'Khách hàng'}
                        </p>
                      </div>
                      <a
                        href="#/profile"
                        onClick={() => setUserOpen(false)}
                        className="block rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        Thông tin cá nhân
                      </a>
                      {role === 'customer' && (
                        <>
                          <a
                            href="#/orders"
                            onClick={() => setUserOpen(false)}
                            className="block rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                          >
                            Đơn hàng của tôi
                          </a>
                          <a
                            href="#/cart"
                            onClick={() => setUserOpen(false)}
                            className="block rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                          >
                            Giỏ hàng
                          </a>
                        </>
                      )}
                      {role === 'admin' && (
                        <a
                          href="#/admin"
                          onClick={() => setUserOpen(false)}
                          className="block rounded-xl px-3 py-2 text-sm font-semibold text-[#1C2536] hover:bg-amber-50"
                        >
                          Trang quản trị
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setUserOpen(false)
                          logout()
                        }}
                        className="mt-1 block w-full rounded-xl px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        Đăng xuất
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <a
                href="#/login"
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="8" r="4" />
                  <path strokeLinecap="round" d="M5 20a7 7 0 0 1 14 0" />
                </svg>
                <span className="hidden sm:inline">Đăng nhập</span>
              </a>
            )}
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="border-t border-slate-100 px-4 py-2 md:hidden">
          <form onSubmit={handleSearch} className="relative">
            <svg
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="m20 20-3.5-3.5" />
            </svg>
            <input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Tìm áo khoác, balo, mã SKU..."
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-1.5 pr-4 pl-9 text-sm outline-none focus:border-[#FCAF17] focus:bg-white"
            />
          </form>
        </div>

        {/* YODY-style Mega-Menu Drawer */}
        {menuOpen && (
          <>
            <div
              className="fixed inset-x-0 top-16 bottom-0 z-40 bg-slate-900/40 backdrop-blur-[1px]"
              onClick={() => setMenuOpen(false)}
            />
            <div className="absolute inset-x-0 top-full z-50 border-t border-slate-200 bg-white shadow-2xl">
              <div className="mx-auto max-w-[1380px] px-4 py-6 lg:px-10">
                {/* Top Quick Chips */}
                <div className="flex flex-wrap gap-2.5 pb-6 border-b border-slate-100">
                  {quickChips.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => applyFilter(chip.patch)}
                      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold tracking-wide transition cursor-pointer ${
                        chip.red
                          ? 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'
                          : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-[#1C2536] hover:bg-white'
                      }`}
                    >
                      <span>{chip.label}</span>
                      {chip.badge && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                            chip.red ? 'bg-red-600 text-white' : 'bg-[#FCAF17] text-[#1C2536]'
                          }`}
                        >
                          {chip.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Directory Grid */}
                <div className="grid gap-6 py-6 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <h3 className="mb-3 flex items-center justify-between text-sm font-extrabold uppercase tracking-wider text-slate-900">
                      <span>TRANG PHỤC 2HAND</span>
                      <span className="text-slate-400">↗</span>
                    </h3>
                    <div className="space-y-2">
                      {apparelCats.map((c) => (
                        <button
                          key={c.category_id}
                          type="button"
                          onClick={() => applyFilter({ cat: c.category_id, q: '' })}
                          className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-[#1C2536] cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-base">
                              {CAT_ICONS[c.slug] || '🏷️'}
                            </span>
                            <span className="capitalize">{c.name}</span>
                          </span>
                          <span className="text-slate-400">›</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-3 flex items-center justify-between text-sm font-extrabold uppercase tracking-wider text-slate-900">
                      <span>GIÀY & PHỤ KIỆN</span>
                      <span className="text-slate-400">↗</span>
                    </h3>
                    <div className="space-y-2">
                      {accessoryCats.map((c) => (
                        <button
                          key={c.category_id}
                          type="button"
                          onClick={() => applyFilter({ cat: c.category_id, q: '' })}
                          className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-[#1C2536] cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-base">
                              {CAT_ICONS[c.slug] || '🛍️'}
                            </span>
                            <span className="capitalize">{c.name}</span>
                          </span>
                          <span className="text-slate-400">›</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-slate-900">
                      LỌC NHANH TÌNH TRẠNG
                    </h3>
                    <div className="space-y-2">
                      {[
                        { label: 'Tất cả sản phẩm', status: '' },
                        { label: 'Sản phẩm còn hàng', status: 'còn hàng' },
                        { label: 'Sản phẩm đã bán / hết hàng', status: 'hết hàng' },
                      ].map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => applyFilter({ status: item.status })}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <span>{item.label}</span>
                          <span className="text-slate-400">›</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-slate-900">
                      BỘ SƯU TẬP NỔI BẬT
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => applyFilter({ q: '', cat: '', status: 'còn hàng' })}
                        className="group relative overflow-hidden rounded-xl bg-[#1C2536] p-3 text-left text-white cursor-pointer"
                      >
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#FCAF17]">
                          Tuyển chọn
                        </p>
                        <p className="mt-1 text-sm font-bold leading-snug">Độ mới 90%+</p>
                        <span className="mt-3 inline-block text-xs text-slate-300 group-hover:translate-x-0.5 transition">
                          Xem ngay →
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const balo = cats?.find((c) => c.slug === 'balo')
                          applyFilter({ cat: balo ? balo.category_id : '', q: '' })
                        }}
                        className="group relative overflow-hidden rounded-xl bg-amber-50 p-3 text-left text-[#1C2536] border border-amber-200 cursor-pointer"
                      >
                        <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                          Đi học / Đi làm
                        </p>
                        <p className="mt-1 text-sm font-bold leading-snug">Balo & Mũ</p>
                        <span className="mt-3 inline-block text-xs text-slate-600 group-hover:translate-x-0.5 transition">
                          Xem ngay →
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Floating Bottom Close Pill */}
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 cursor-pointer"
                  >
                    <span>✕</span>
                    <span>Đóng</span>
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </header>
    </>
  )
}

export function Footer({ onNavigateHome }) {
  const { toast, setShopFilter } = useStore()
  const [cats] = useLoad('categories')
  const [email, setEmail] = useState('')
  const [openIdx, setOpenIdx] = useState(0)

  const handleSubscribe = (e) => {
    e.preventDefault()
    if (!email.trim()) return
    toast('Cảm ơn bạn đã gửi email góp ý cho SHOP MTK!')
    setEmail('')
  }

  const handleFooterLink = (link) => {
    if (link.catSlug) {
      const found = cats?.find((c) => c.slug === link.catSlug)
      setShopFilter({ cat: found ? found.category_id : '', q: '', status: '' })
    } else if (link.filter) {
      setShopFilter(link.filter)
    }
    onNavigateHome?.()
  }

  return (
    <footer className="mt-16 bg-[#19212E] text-slate-300">
      <div className="mx-auto max-w-[1380px] px-4 py-12 lg:px-10">
        {/* Top Row: Feedback Form + Hotline + Email + Socials */}
        <div className="grid gap-8 border-b border-slate-700/70 pb-10 lg:grid-cols-[1.2fr_1fr_auto] lg:items-start">
          <div>
            <h2 className="text-base font-extrabold uppercase tracking-wide text-white">
              SHOP MTK XIN CHÀO 💖
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-300">
              Chúng tôi luôn trân trọng và tiếp thu mọi ý kiến đóng góp từ khách hàng để nâng tầm chất
              lượng sản phẩm 2hand và trải nghiệm mua sắm.
            </p>
            <form onSubmit={handleSubscribe} className="mt-4 flex max-w-md flex-wrap gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  ✉
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Nhập địa chỉ email của bạn"
                  className="w-full rounded-full bg-white py-2.5 pr-4 pl-9 text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-[#FCAF17] px-7 py-2.5 text-sm font-bold text-[#1C2536] transition hover:bg-[#f2a40c] cursor-pointer"
              >
                Gửi
              </button>
            </form>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="flex gap-3">
              <span className="mt-0.5 text-slate-400">📞</span>
              <div className="text-sm">
                <p className="text-slate-400">Hotline</p>
                <p className="mt-0.5 font-bold text-white">1800 2086 · 0901 000 001</p>
                <p className="mt-1 text-xs text-slate-400">Hỗ trợ tư vấn độ mới & kiểm tra đơn QR mỗi ngày</p>
              </div>
            </div>
            <div className="flex gap-3">
              <span className="mt-0.5 text-slate-400">✉</span>
              <div className="text-sm">
                <p className="text-slate-400">Email</p>
                <p className="mt-0.5 font-bold text-white break-all">support@shopmtk.vn</p>
                <p className="mt-1 text-xs text-slate-400">Phản hồi nhanh trong giờ hành chính</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {['Zalo', 'FB', 'TT', 'YT', 'IG'].map((social) => (
              <button
                key={social}
                type="button"
                onClick={() => toast(`Kênh ${social} của SHOP MTK đang hoạt động!`)}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-600 text-xs font-bold text-slate-200 transition hover:border-[#FCAF17] hover:text-[#FCAF17] cursor-pointer"
              >
                {social}
              </button>
            ))}
          </div>
        </div>

        {/* Middle Row: YODY-style Accordion Navigation */}
        <div className="divide-y divide-slate-700/70 border-b border-slate-700/70">
          {FOOTER_SECTIONS.map((sec, idx) => {
            const isOpen = openIdx === idx
            return (
              <div key={sec.title} className="py-4">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between text-left text-sm font-bold uppercase tracking-wide text-white cursor-pointer"
                >
                  <span>{sec.title}</span>
                  <span className="text-slate-400 transition-transform">{isOpen ? '⌃' : '⌄'}</span>
                </button>
                {isOpen && (
                  <div className="mt-3 text-sm text-slate-300">
                    {sec.links ? (
                      <div className="flex flex-wrap gap-x-6 gap-y-2">
                        {sec.links.map((link) => (
                          <button
                            key={link.label}
                            type="button"
                            onClick={() => handleFooterLink(link)}
                            className="hover:text-[#FCAF17] transition cursor-pointer"
                          >
                            {link.label}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="max-w-3xl leading-relaxed text-slate-300">{sec.text}</p>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Bottom Legal & Badges */}
        <div className="flex flex-col gap-4 pt-8 text-xs text-slate-400 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <p className="font-bold uppercase text-slate-200">@ CỬA HÀNG THỜI TRANG SHOP MTK</p>
            <p>Mô hình thời trang tuần hoàn — Tuyển chọn đồ 2hand chất lượng, minh bạch độ mới, thanh toán QR nhanh chóng.</p>
            <p>Địa chỉ: Cao Lãnh, Đồng Tháp · Hệ thống đặt hàng & thanh toán trực tuyến.</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="rounded-md border border-emerald-500/40 bg-emerald-950/50 px-3 py-1.5 text-[11px] font-bold text-emerald-300">
              ✓ 2HAND VERIFIED
            </span>
            <span className="rounded-md border border-sky-400/40 bg-sky-950/50 px-3 py-1.5 text-[11px] font-bold text-sky-300">
              ✓ QR PAY SECURED
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
