import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useStore = create(
  persist(
    (set, get) => ({
      token: localStorage.t || '',
      name: localStorage.n || '',
      role: localStorage.r || '',
      msg: '',
      pay: null,
      cartCount: 0,
      shopFilter: { q: '', cat: '', status: '' },
      shopPage: 1,
      setShopFilter: (patch, resetPage = true) =>
        set((s) => ({
          shopFilter: { ...s.shopFilter, ...patch },
          shopPage: resetPage ? 1 : s.shopPage,
        })),
      setShopPage: (shopPage) => set({ shopPage }),
      setCartCount: (cartCount) => set({ cartCount }),
      refreshCartCount: async () => {
        const { token, role } = get()
        if (!token || role !== 'customer') return set({ cartCount: 0 })
        try {
          const d = await api('cart')
          const count = (d.items || []).reduce((sum, i) => sum + Number(i.quantity || 0), 0)
          set({ cartCount: count })
        } catch {
          // ignore silent badge sync error
        }
      },
      // lưu thêm t/n/r để trang classic.html (quản trị, hồ sơ) dùng chung phiên
      login: (d) => {
        Object.assign(localStorage, { t: d.token, n: d.fullName, r: d.role })
        set({ token: d.token, name: d.fullName, role: d.role })
      },
      logout: () => {
        ;['t', 'n', 'r'].forEach((k) => localStorage.removeItem(k))
        set({ token: '', name: '', role: '', pay: null, cartCount: 0 })
        location.hash = '#/'
      },
      toast: (msg) => {
        set({ msg })
        setTimeout(() => set({ msg: '' }), 3200)
      },
      setPay: (pay) => set({ pay }),
    }),
    {
      name: 'mtk',
      partialize: () => ({}), // phiên đọc từ t/n/r, tránh lệch với classic.html
    },
  ),
)

export async function api(path, { method = 'GET', body, headers } = {}) {
  const { token, logout } = useStore.getState()
  const r = await fetch('/api/' + path, {
    method,
    body: body && JSON.stringify(body),
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: 'Bearer ' + token }),
      ...headers,
    },
  })
  if (r.status === 401 && token && path !== 'payments/confirm') logout()
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.message || 'Lỗi ' + r.status)
  return d
}

export const run = (fn) => fn().catch((e) => useStore.getState().toast(e.message))
export const vnd = (n) => Number(n || 0).toLocaleString('vi-VN') + ' đ'

export async function buyNow(id) {
  const { token, refreshCartCount } = useStore.getState()
  if (!token) return (location.hash = '#/login')
  await run(async () => {
    await api('cart', { method: 'POST', body: { productId: id, quantity: 1 } })
    refreshCartCount()
    location.hash = '#/cart'
  })
}
