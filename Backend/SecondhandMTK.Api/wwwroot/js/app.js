const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vnd = n => Number(n || 0).toLocaleString('vi-VN') + ' đ';
const dt = s => new Date(s).toLocaleString('vi-VN');
const ST = { pending_payment: ['Chờ thanh toán', 'warn'], paid: ['Đã thanh toán', 'ok'], shipping: ['Đang giao', 'info'], completed: ['Hoàn tất', 'ok'], cancelled: ['Đã hủy', 'bad'] };
const badge = s => `<span class="b ${ST[s]?.[1] || ''}">${ST[s]?.[0] || esc(s)}</span>`;
const ICON = { 'áo': '👕', 'quần': '👖', 'khoác': '🧥', 'giày': '👟', 'mũ': '🧢', 'balo': '🎒' };
const img = p => p.image_url ? `<img src="${esc(p.image_url)}" alt="">` : `<span class="ph">${ICON[p.category_name] || '🛍️'}</span>`;
const stars = n => n ? '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n)) : 'Chưa có đánh giá';
let S = { token: localStorage.t || '', name: localStorage.n || '', role: localStorage.r || '' };

function toast(m, e) { const d = document.createElement('div'); d.textContent = m; if (e) d.className = 'e'; $('#toast').append(d); setTimeout(() => d.remove(), 3200) }
async function api(p, o = {}) {
  const h = { 'Content-Type': 'application/json' }; if (S.token) h.Authorization = 'Bearer ' + S.token;
  const r = await fetch('/api/' + p, { ...o, headers: h, body: o.body ? JSON.stringify(o.body) : undefined });
  if (r.status === 401 && S.token && p !== 'auth/login') { logout(); throw new Error('Phiên đăng nhập đã hết hạn') }
  const t = await r.text(); let d = {}; try { d = t ? JSON.parse(t) : {} } catch { }
  if (!r.ok) throw new Error(d.message || (r.status === 403 ? 'Bạn không có quyền thực hiện' : 'Lỗi ' + r.status)); return d
}
async function blobOpen(path, name) { // tải file có kèm token (hóa đơn / CSV)
  const r = await fetch('/api/' + path, { headers: { Authorization: 'Bearer ' + S.token } }); if (!r.ok) return toast('Không tải được', 1);
  const u = URL.createObjectURL(await r.blob()); if (name) { const a = document.createElement('a'); a.href = u; a.download = name; a.click() } else window.open(u)
}
function modal(html, onClose) {
  const o = document.createElement('div'); o.className = 'ov'; o.innerHTML = `<div class="md">${html}</div>`; document.body.append(o);
  const close = () => { onClose?.(); o.remove() }; o.onclick = e => { if (e.target === o) close() }; return { el: o.firstChild, close }
}
function logout() { localStorage.clear(); S = { token: '', name: '', role: '' }; location.hash = '#/'; route() }
function goLogin() { sessionStorage.next = location.hash; location.hash = '#/login' }

function head() {
  const a = S.role === 'admin';
  $('#nav').innerHTML = S.token ? `<a href="#/">Cửa hàng</a>${a ? '<a href="#/admin">Quản trị</a>' : '<a href="#/cart">Giỏ hàng <i id="cc"></i></a><a href="#/orders">Đơn hàng</a>'}<a href="#/profile">👤 ${esc(S.name)}</a><button class="ghost" onclick="logout()">Đăng xuất</button>` : '<button class="btn" onclick="goLogin()">Đăng nhập / Đăng ký</button>';
  if (S.role === 'customer') api('cart').then(c => { const e = $('#cc'); if (e) e.textContent = c.items.length }).catch(() => { })
}

/* ---------- Đăng nhập / đăng ký ---------- */
function login() {
  let mode = 'in';
  app.innerHTML = `<div class="login"><div class="hero"><h1>Đồ đẹp,<br>giá hiền,<br>sống xanh ♻️</h1><p>Secondhand MTK — quần áo, giày, balo 2hand được tuyển chọn kỹ. Mỗi món đồ là một câu chuyện mới.</p><div class="em">👕🧥👟🎒</div></div>
  <div class="formside"><div class="fbox"><h2>Chào mừng bạn 👋</h2><div class="tabs"><button class="on" data-m="in">Đăng nhập</button><button data-m="up">Đăng ký</button></div>
  <div id="f"></div><div class="err" id="er"></div><button class="btn full" id="go">Đăng nhập</button>
  <div class="hint"><a href="#/" style="color:var(--ac)">← Xem cửa hàng (không cần đăng nhập)</a></div>`;
  let fe = '';

  const BK = `<p><a href="#/login" id="bk" style="color:var(--ac)">← Quay lại đăng nhập</a></p>`;
  const F = {
    in: () => `<label>Tên đăng nhập hoặc email</label><input id="u" autocomplete="username"><label>Mật khẩu</label><input id="p" type="password" autocomplete="current-password"><p><a href="#/login" id="fg" style="color:var(--ac)">Quên mật khẩu?</a></p>`,
    f1: () => `<label>Email đã đăng ký</label><input id="em" type="email" autocomplete="email"><p class="muted">Chúng tôi sẽ gửi mã xác nhận 6 số về email này.</p>${BK}`,
    f2: () => `<p class="muted">Mã đã gửi tới <b>${esc(fe)}</b> (hiệu lực 10 phút).</p><label>Mã xác nhận</label><input id="cd" inputmode="numeric" maxlength="6" autocomplete="one-time-code"><label>Mật khẩu mới (≥ 6 ký tự)</label><input id="p" type="password" autocomplete="new-password">${BK}`,
    up: () => `<label>Họ và tên</label><input id="fn"><label>Tên đăng nhập</label><input id="u"><label>Email</label><input id="em" type="email"><label>Số điện thoại</label><input id="ph"><label>Mật khẩu (≥ 6 ký tự)</label><input id="p" type="password">`
  };
  const draw = () => {
    $('#f').innerHTML = F[mode](); $('#go').textContent = { in: 'Đăng nhập', up: 'Tạo tài khoản', f1: 'Gửi mã xác nhận', f2: 'Đặt lại mật khẩu' }[mode]; $('#er').textContent = '';
    $('#fg') && ($('#fg').onclick = e => { e.preventDefault(); mode = 'f1'; draw() }); $('#bk') && ($('#bk').onclick = e => { e.preventDefault(); mode = 'in'; draw() });
    document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.m == mode))
  };
  document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { mode = b.dataset.m; draw() });
  const go = async () => {
    try {
      if (mode == 'in') {
        const d = await api('auth/login', { method: 'POST', body: { userOrEmail: $('#u').value.trim(), password: $('#p').value } });
        S = { token: d.token, name: d.fullName, role: d.role }; localStorage.t = d.token; localStorage.n = d.fullName; localStorage.r = d.role;
        const nx = sessionStorage.next; sessionStorage.removeItem('next'); location.hash = d.role == 'admin' ? '#/admin' : (nx && nx !== '#/login' ? nx : '#/'); route()
      }
      else if (mode == 'f1') { fe = $('#em').value.trim(); await api('auth/forgot-password', { method: 'POST', body: { email: fe } }); toast('Nếu email đã đăng ký, mã xác nhận đã được gửi'); mode = 'f2'; draw() }
      else if (mode == 'f2') { await api('auth/reset-password', { method: 'POST', body: { email: fe, code: $('#cd').value.trim(), newPassword: $('#p').value } }); toast('Đã đặt lại mật khẩu, hãy đăng nhập'); mode = 'in'; draw() }
      else {
        await api('auth/register', { method: 'POST', body: { username: $('#u').value.trim(), email: $('#em').value.trim(), password: $('#p').value, fullName: $('#fn').value.trim(), phone: $('#ph').value.trim() } });
        toast('Đăng ký thành công, hãy đăng nhập'); mode = 'in'; draw()
      }
    } catch (e) { $('#er').textContent = e.message }
  };
  $('#go').onclick = go; app.onkeydown = e => { if (e.key === 'Enter') go() }; draw()
}

/* ---------- Cửa hàng ---------- */
let Q = { q: '', cat: '', page: 1 };
async function shop() {
  const cats = await api('categories');
  app.innerHTML = `<div class="bar"><input id="q" placeholder="🔍 Tìm tên hoặc mã SKU…" value="${esc(Q.q)}"><div class="chips"><button class="chip ${Q.cat ? '' : 'on'}" data-c="">Tất cả</button>${cats.map(c => `<button class="chip ${Q.cat == c.category_id ? 'on' : ''}" data-c="${c.category_id}">${ICON[c.name] || ''} ${esc(c.name)}</button>`).join('')}</div></div><div id="list"></div>`;
  document.querySelectorAll('.chip').forEach(b => b.onclick = () => { Q.cat = b.dataset.c; Q.page = 1; shop() });
  let t; $('#q').oninput = e => { clearTimeout(t); t = setTimeout(() => { Q.q = e.target.value; Q.page = 1; list() }, 300) };
  list()
}
async function list() {
  const d = await api(`products?q=${encodeURIComponent(Q.q)}&categoryId=${Q.cat}&page=${Q.page}&size=12`);
  const pages = Math.ceil(d.total / d.size);
  $('#list').innerHTML = d.items.length ? `<div class="grid">${d.items.map(p => `<div class="card" onclick="location.hash='#/product/${p.product_id}'"><div class="im">${img(p)}${p.status != 'còn hàng' ? '<div class="sold">Hết hàng</div>' : ''}</div><div class="cb"><h4>${esc(p.name)}</h4><div class="price">${vnd(p.price)}</div><small class="muted">${esc(p.category_name)} · ${esc(p.condition_note || '')}</small></div></div>`).join('')}</div>
  ${pages > 1 ? `<div class="pager">${Array.from({ length: pages }, (_, i) => `<button class="chip ${i + 1 == Q.page ? 'on' : ''}" onclick="Q.page=${i + 1};list()">${i + 1}</button>`).join('')}</div>` : ''}` : '<p class="muted">Không tìm thấy sản phẩm phù hợp.</p>'
}

async function product(id) {
  const [p, rv] = await Promise.all([api('products/' + id), api(`products/${id}/reviews`)]);
  const cu = S.role === 'customer';
  app.innerHTML = `<a href="#/" class="muted">← Quay lại cửa hàng</a><div class="pd"><div class="im">${img(p)}</div><div><span class="tag">${esc(p.category_name)}</span><h1>${esc(p.name)}</h1><div class="price">${vnd(p.price)}</div>
  <p class="muted">Độ mới: <b>${esc(p.condition_note || '—')}</b> · Mã: ${esc(p.sku)}</p><p>${esc(p.description || '')}</p><p>${stars(p.avg_rating)} <span class="muted">(${p.review_count})</span></p>
  ${cu && p.status == 'còn hàng' ? `<button class="btn" onclick="addCart(${p.product_id})">🛒 Thêm vào giỏ</button>` : p.status != 'còn hàng' ? '<span class="b bad">Hết hàng</span>' : !S.token ? '<button class="btn" onclick="goLogin()">🛒 Đăng nhập để mua</button>' : ''}</div></div>
  <h3>Đánh giá</h3>${cu ? `<div class="panel"><div class="row"><select id="rt" style="width:auto">${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${n} ★</option>`).join('')}</select><input id="cm" placeholder="Nhận xét của bạn (chỉ khách đã mua mới đánh giá được)" style="flex:1"><button class="btn" onclick="review(${id})">Gửi</button></div></div>` : ''}
  ${rv.map(r => `<div class="panel"><b>${esc(r.full_name)}</b> <span style="color:#e0a526">${stars(r.rating)}</span><br>${esc(r.comment || '')}<br><small class="muted">${dt(r.created_at)}</small></div>`).join('') || '<p class="muted">Chưa có đánh giá.</p>'}`
}
async function addCart(id) { try { await api('cart', { method: 'POST', body: { productId: id, quantity: 1 } }); toast('Đã thêm vào giỏ'); head() } catch (e) { toast(e.message, 1) } }
async function review(id) { try { await api(`products/${id}/reviews`, { method: 'POST', body: { rating: +$('#rt').value, comment: $('#cm').value } }); toast('Đã gửi đánh giá'); product(id) } catch (e) { toast(e.message, 1) } }

/* ---------- Giỏ hàng + đặt hàng ---------- */
async function cart() {
  const c = await api('cart');
  app.innerHTML = `<h2>Giỏ hàng</h2>${c.items.length ? `<table><tr><th>Sản phẩm</th><th>Giá</th><th>SL</th><th class="r">Thành tiền</th><th></th></tr>${c.items.map(i => `<tr><td>${esc(i.name)} ${i.status != 'còn hàng' ? '<span class="b bad">Hết hàng</span>' : ''}</td><td>${vnd(i.price)}</td><td><span class="qty"><button onclick="qty(${i.product_id},${i.quantity - 1})">−</button>${i.quantity}<button onclick="qty(${i.product_id},${i.quantity + 1})">+</button></span></td><td class="r">${vnd(i.line_total)}</td><td><button class="ghost danger" onclick="qty(${i.product_id},0)">Xóa</button></td></tr>`).join('')}</table>
  <div class="row sp" style="margin-top:16px"><h3>Tổng: <span class="price">${vnd(c.total)}</span></h3><button class="btn" onclick="checkout()">Đặt hàng</button></div>` : '<p class="muted">Giỏ hàng trống. <a href="#/" style="color:var(--ac)">Đi mua sắm →</a></p>'}`
}
async function qty(id, q) { try { await api('cart/' + id, { method: 'PUT', body: { quantity: q } }); cart(); head() } catch (e) { toast(e.message, 1) } }
async function checkout() {
  const me = await api('auth/me');
  const m = modal(`<h2>Thông tin giao hàng</h2><label>Người nhận</label><input id="rn" value="${esc(me.full_name)}"><label>Số điện thoại</label><input id="rp" value="${esc(me.phone || '')}"><label>Địa chỉ</label><input id="ra" value="${esc(me.default_address || '')}"><label>Ghi chú</label><textarea id="rno" rows="2"></textarea><div class="err" id="er"></div><button class="btn full" id="ok">Xác nhận & lấy mã QR</button>`);
  $('#ok').onclick = async () => {
    try {
      const o = await api('orders', { method: 'POST', body: { receiverName: $('#rn').value, receiverPhone: $('#rp').value, shippingAddress: $('#ra').value, note: $('#rno').value } });
      m.close(); openQR({ orderId: o.orderId, orderCode: o.orderCode, total: o.total, payload: o.qr.payload, expiresAt: o.qr.expiresAt }); head()
    } catch (e) { $('#er').textContent = e.message }
  }
}
function openQR(o) {
  let exp, iv, pv, pl = o.payload;
  const m = modal(`<h2>Thanh toán bằng QR</h2><p class="muted">Đơn <b>${esc(o.orderCode)}</b> · <b>${vnd(o.total)}</b></p><div id="qr"></div><p class="cd" id="cd"></p><div class="row"><button class="btn" id="re" hidden>Tạo mã mới</button><button class="ghost" id="dm">Giả lập thanh toán</button><button class="ghost danger" id="cx">Hủy đơn</button></div>`, () => { clearInterval(iv); clearInterval(pv) });
  const draw = (p, e) => { pl = p; exp = new Date(e); $('#qr').innerHTML = ''; $('#qr').classList.remove('dim'); new QRCode($('#qr'), { text: p, width: 200, height: 200 }); $('#re').hidden = true };
  draw(pl, o.expiresAt);
  iv = setInterval(() => { const s = Math.floor((exp - Date.now()) / 1000); if (s <= 0) { $('#cd').textContent = '⏰ Mã QR đã hết hạn'; $('#qr').classList.add('dim'); $('#re').hidden = false } else $('#cd').textContent = `Mã còn hiệu lực ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }, 1000);
  pv = setInterval(async () => { try { const p = await api('payments/orders/' + o.orderId); if (p.status === 'paid') { m.close(); modal(`<h2>✅ Thanh toán thành công</h2><p>Cảm ơn bạn! Đơn <b>${esc(o.orderCode)}</b> đã được ghi nhận.</p><a class="btn" href="#/orders" onclick="document.querySelector('.ov').remove()">Xem đơn hàng</a>`) } } catch { } }, 3000);
  $('#re').onclick = async () => { try { const q = await api(`payments/orders/${o.orderId}/qr`, { method: 'POST' }); draw(q.payload, q.expiresAt) } catch (e) { toast(e.message, 1) } };
  $('#cx').onclick = async () => { try { await api(`orders/${o.orderId}/cancel`, { method: 'POST' }); toast('Đã hủy đơn'); m.close(); route() } catch (e) { toast(e.message, 1) } };
  $('#dm').onclick = async () => {
    const s = prompt('DEMO — nhập Payment:WebhookSecret trong appsettings.json'); if (!s) return;
    const r = await fetch('/api/payments/confirm', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Webhook-Secret': s }, body: JSON.stringify({ qrPayload: pl }) });
    const d = await r.json().catch(() => ({})); if (!r.ok) toast(d.message || 'Lỗi ' + r.status, 1)
  }
}

async function orders() {
  const os = await api('orders');
  app.innerHTML = `<h2>Đơn hàng của tôi</h2>${os.length ? `<table><tr><th>Mã đơn</th><th>Ngày</th><th>Trạng thái</th><th class="r">Tổng</th></tr>${os.map(o => `<tr style="cursor:pointer" onclick="location.hash='#/order/${o.order_id}'"><td><b>${esc(o.order_code)}</b></td><td>${dt(o.created_at)}</td><td>${badge(o.order_status)}</td><td class="r">${vnd(o.total_amount)}</td></tr>`).join('')}</table>` : '<p class="muted">Bạn chưa có đơn hàng nào.</p>'}`
}
async function order(id) {
  const { order: o, items } = await api('orders/' + id);
  app.innerHTML = `<a href="#/orders" class="muted">← Đơn hàng</a><h2>${esc(o.order_code)} ${badge(o.order_status)}</h2><div class="panel">Người nhận: <b>${esc(o.receiver_name)}</b> · ${esc(o.receiver_phone)}<br>Địa chỉ: ${esc(o.shipping_address)}<br>Ghi chú: ${esc(o.note || '—')}</div>
  <table><tr><th>Sản phẩm</th><th>SL</th><th>Đơn giá</th><th class="r">Thành tiền</th></tr>${items.map(i => `<tr><td>${esc(i.product_name)}</td><td>${i.quantity}</td><td>${vnd(i.unit_price)}</td><td class="r">${vnd(i.line_total)}</td></tr>`).join('')}</table>
  <div class="row sp" style="margin-top:16px"><h3>Tổng: <span class="price">${vnd(o.total_amount)}</span></h3>${o.order_status == 'pending_payment' && S.role == 'customer' ? `<div class="row"><button class="ghost danger" onclick="api('orders/${id}/cancel',{method:'POST'}).then(()=>order(${id})).catch(e=>toast(e.message,1))">Hủy đơn</button><button class="btn" onclick="payNow(${id},'${esc(o.order_code)}',${o.total_amount})">Thanh toán QR</button></div>` : ''}</div>`
}
async function payNow(id, code, total) {
  try {
    let p = await api('payments/orders/' + id);
    if (p.status != 'pending') p = await api(`payments/orders/${id}/qr`, { method: 'POST' }), p = { qr_payload: p.payload, expires_at: p.expiresAt };
    openQR({ orderId: id, orderCode: code, total, payload: p.qr_payload, expiresAt: p.expires_at })
  } catch (e) { toast(e.message, 1) }
}

async function profile() {
  const me = await api('auth/me');
  app.innerHTML = `<h2>Tài khoản</h2><div class="pd"><div class="panel"><h3>Thông tin cá nhân</h3><p class="muted">${esc(me.username)} · ${esc(me.email)}</p><label>Họ tên</label><input id="fn" value="${esc(me.full_name)}"><label>Điện thoại</label><input id="ph" value="${esc(me.phone || '')}"><label>Địa chỉ mặc định</label><input id="ad" value="${esc(me.default_address || '')}"><button class="btn full" id="sv">Lưu</button></div>
  <div class="panel"><h3>Đổi mật khẩu</h3><label>Mật khẩu cũ</label><input id="o" type="password"><label>Mật khẩu mới</label><input id="n" type="password"><button class="btn full" id="pw">Đổi mật khẩu</button></div></div>`;
  $('#sv').onclick = async () => { try { await api('auth/me', { method: 'PUT', body: { fullName: $('#fn').value, phone: $('#ph').value, defaultAddress: $('#ad').value } }); S.name = localStorage.n = $('#fn').value; head(); toast('Đã lưu') } catch (e) { toast(e.message, 1) } };
  $('#pw').onclick = async () => { try { await api('auth/password', { method: 'PUT', body: { oldPassword: $('#o').value, newPassword: $('#n').value } }); toast('Đã đổi mật khẩu'); $('#o').value = $('#n').value = '' } catch (e) { toast(e.message, 1) } }
}

/* ---------- Quản trị ---------- */
async function admin(tab = 'stats') {
  app.innerHTML = `<div class="bar"><div class="chips">${[['stats', '📊 Thống kê'], ['products', '📦 Sản phẩm'], ['orders', '🧾 Đơn hàng']].map(([k, v]) => `<button class="chip ${k == tab ? 'on' : ''}" onclick="location.hash='#/admin/${k}'">${v}</button>`).join('')}</div></div><div id="ad"></div>`;
  ({ stats: aStats, products: aProducts, orders: aOrders }[tab] || aStats)()
}
async function aStats() {
  const d = await api('admin/stats'), m = Math.max(1, ...d.revenueByDay.map(x => +x.revenue));
  $('#ad').innerHTML = `<div class="stat"><div class="panel"><span class="muted">Doanh thu 30 ngày</span><b>${vnd(d.summary.revenue)}</b></div><div class="panel"><span class="muted">Đơn đã thanh toán</span><b>${d.summary.orders}</b></div>${d.inventory.map(i => `<div class="panel"><span class="muted">Sản phẩm ${esc(i.status)}</span><b>${i.products}</b></div>`).join('')}</div>
  <div class="panel"><h3>Doanh thu theo ngày</h3><div class="bars">${d.revenueByDay.map(x => `<div title="${String(x.day).slice(0, 10)}: ${vnd(x.revenue)}" style="height:${x.revenue / m * 100}%"></div>`).join('') || '<span class="muted">Chưa có dữ liệu</span>'}</div></div>
  <div class="panel"><h3>Bán chạy</h3>${d.topProducts.map(p => `<div class="row sp"><span>${esc(p.product_name)}</span><b>${p.qty} · ${vnd(p.revenue)}</b></div>`).join('') || '<span class="muted">Chưa có dữ liệu</span>'}</div>
  <button class="ghost" onclick="blobOpen('admin/reports/sales.csv','bao-cao-doanh-thu.csv')">⬇ Xuất báo cáo CSV</button>`}
async function aProducts() {
  const [d, cats] = await Promise.all([api('products?size=100'), api('categories')]);
  window._P = d.items; window._C = cats;
  $('#ad').innerHTML = `<div class="row sp" style="margin-bottom:12px"><h3>${d.total} sản phẩm</h3><button class="btn" onclick="pForm()">+ Thêm sản phẩm</button></div><table><tr><th>SKU</th><th>Tên</th><th>Giá</th><th>Trạng thái</th><th></th></tr>${d.items.map(p => `<tr><td>${esc(p.sku)}</td><td>${esc(p.name)}</td><td>${vnd(p.price)}</td><td>${badge2(p.status)}</td><td class="r"><button class="ghost" onclick="pForm(${p.product_id})">Sửa</button> <button class="ghost danger" onclick="pDel(${p.product_id})">Xóa</button></td></tr>`).join('')}</table>`
}
const badge2 = s => `<span class="b ${s == 'còn hàng' ? 'ok' : 'bad'}">${esc(s)}</span>`;
function pForm(id) {
  const p = _P.find(x => x.product_id == id) || { status: 'còn hàng' };
  const m = modal(`<h2>${id ? 'Sửa' : 'Thêm'} sản phẩm</h2><label>Danh mục</label><select id="c">${_C.map(c => `<option value="${c.category_id}" ${c.category_id == p.category_id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><label>SKU</label><input id="s" value="${esc(p.sku || '')}"><label>Tên</label><input id="n" value="${esc(p.name || '')}"><label>Giá (đ)</label><input id="pr" type="number" value="${p.price || ''}"><label>Độ mới</label><input id="cn" value="${esc(p.condition_note || '')}" placeholder="vd: 92%"><label>Link ảnh</label><input id="im" value="${esc(p.image_url || '')}"><label>Mô tả</label><textarea id="d" rows="2">${esc(p.description || '')}</textarea><label>Trạng thái</label><select id="st"><option>còn hàng</option><option ${p.status == 'hết hàng' ? 'selected' : ''}>hết hàng</option></select><div class="err" id="er"></div><button class="btn full" id="ok">Lưu</button>`);
  $('#ok').onclick = async () => { try { await api(id ? 'admin/products/' + id : 'admin/products', { method: id ? 'PUT' : 'POST', body: { categoryId: +$('#c').value, sku: $('#s').value, name: $('#n').value, price: +$('#pr').value, conditionNote: $('#cn').value, imageUrl: $('#im').value || null, description: $('#d').value, status: $('#st').value } }); m.close(); toast('Đã lưu'); aProducts() } catch (e) { $('#er').textContent = e.message } }
}
async function pDel(id) { if (!confirm('Xóa sản phẩm này?')) return; try { await api('admin/products/' + id, { method: 'DELETE' }); aProducts() } catch (e) { toast(e.message, 1) } }
async function aOrders(st = '') {
  const os = await api('admin/orders' + (st ? '?status=' + st : ''));
  $('#ad').innerHTML = `<div class="row" style="margin-bottom:12px"><select id="fs" style="width:auto" onchange="aOrders(this.value)"><option value="">Tất cả trạng thái</option>${Object.keys(ST).map(k => `<option value="${k}" ${k == st ? 'selected' : ''}>${ST[k][0]}</option>`).join('')}</select></div>
  <table><tr><th>Mã đơn</th><th>Người nhận</th><th>Trạng thái</th><th class="r">Tổng</th><th></th></tr>${os.map(o => `<tr><td><b>${esc(o.order_code)}</b><br><small class="muted">${dt(o.order_date)}</small></td><td>${esc(o.receiver_name)}<br><small class="muted">${esc(o.receiver_phone)}</small></td><td>${badge(o.order_status)}</td><td class="r">${vnd(o.total_amount)}</td><td class="r">
  ${['paid', 'shipping'].includes(o.order_status) ? `<button class="ghost" onclick="oSet(${o.order_id},'shipping')">Giao</button> <button class="ghost" onclick="oSet(${o.order_id},'completed')">Hoàn tất</button> ` : ''}${['pending_payment', 'paid'].includes(o.order_status) ? `<button class="ghost danger" onclick="oSet(${o.order_id},'cancelled')">Hủy</button> ` : ''}<button class="ghost" onclick="blobOpen('admin/orders/${o.order_id}/invoice.html')">Hóa đơn</button></td></tr>`).join('')}</table>`
}
async function oSet(id, s) { try { await api(`admin/orders/${id}/status`, { method: 'PUT', body: { status: s } }); toast('Đã cập nhật'); aOrders($('#fs').value) } catch (e) { toast(e.message, 1) } }

/* ---------- Router ---------- */
async function route() {
  const [, a = '', b, c] = (location.hash.slice(1) || '/').split('/');
  if (!S.token && !['', 'product', 'login'].includes(a)) { sessionStorage.next = location.hash; location.hash = '#/login'; return }
  if (S.token && a === 'login') { location.hash = '#/'; return }
  document.body.classList.toggle('auth', a === 'login'); head();
  const adminOnly = a === 'admin' && S.role !== 'admin', custOnly = ['cart', 'orders', 'order'].includes(a) && S.role !== 'customer';
  try {
    if (adminOnly || custOnly) { location.hash = '#/'; return }
    await ({ login, '': shop, product: () => product(b), cart, orders, order: () => order(b), profile, admin: () => admin(b) }[a] || shop)();
  } catch (e) { app.innerHTML = `<div class="panel">⚠️ ${esc(e.message)}</div>` }
  window.scrollTo(0, 0)
}
addEventListener('hashchange', route); route();
