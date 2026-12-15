-- =============================================
-- 1. TẠO CẤU TRÚC BẢNG (POSTGRESQL)
-- =============================================
CREATE TABLE IF NOT EXISTS users (
    user_id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    default_address VARCHAR(255),
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'customer')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
    category_id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    slug VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS products (
    product_id SERIAL PRIMARY KEY,
    category_id INT NOT NULL REFERENCES categories(category_id),
    sku VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
    condition_note VARCHAR(100),
    image_url VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'còn hàng'
        CHECK (status IN ('còn hàng', 'hết hàng')),
    created_by INT REFERENCES users(user_id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cart_items (
    cart_item_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    product_id INT NOT NULL REFERENCES products(product_id),
    quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS orders (
    order_id SERIAL PRIMARY KEY,
    order_code VARCHAR(30) NOT NULL UNIQUE,
    user_id INT NOT NULL REFERENCES users(user_id),
    receiver_name VARCHAR(100) NOT NULL,
    receiver_phone VARCHAR(20) NOT NULL,
    shipping_address VARCHAR(255) NOT NULL,
    note VARCHAR(255),
    total_amount NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),
    order_status VARCHAR(30) NOT NULL DEFAULT 'pending_payment'
        CHECK (order_status IN ('pending_payment', 'paid', 'shipping', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
    order_item_id SERIAL PRIMARY KEY,
    order_id INT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    product_id INT NOT NULL REFERENCES products(product_id),
    product_name VARCHAR(150) NOT NULL,
    unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
    quantity INT NOT NULL CHECK (quantity > 0),
    line_total NUMERIC(12,2) GENERATED ALWAYS AS (unit_price * quantity) STORED
);

CREATE TABLE IF NOT EXISTS qr_payments (
    qr_payment_id SERIAL PRIMARY KEY,
    order_id INT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    qr_payload VARCHAR(500) NOT NULL,
    amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'paid', 'expired', 'failed')),
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    paid_at TIMESTAMPTZ,
    CHECK (expires_at > issued_at)
);

CREATE TABLE IF NOT EXISTS reviews (
    review_id SERIAL PRIMARY KEY,
    product_id INT NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(user_id),
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, product_id)
);

-- Hàm & Trigger tự động cập nhật updated_at cho bảng products
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_products_updated_at ON products;
CREATE TRIGGER trg_products_updated_at
BEFORE UPDATE ON products
FOR EACH ROW
EXECUTE FUNCTION fn_set_updated_at();

-- View hỗ trợ thống kê / báo cáo / in hóa đơn cho Admin
CREATE OR REPLACE VIEW vw_admin_invoice_summary AS
SELECT
    o.order_id,
    o.order_code,
    o.created_at AS order_date,
    o.receiver_name,
    o.receiver_phone,
    o.shipping_address,
    o.order_status,
    o.total_amount,
    qp.status AS qr_status,
    qp.expires_at AS qr_expires_at
FROM orders o
LEFT JOIN LATERAL (
    SELECT status, expires_at FROM qr_payments
    WHERE order_id = o.order_id
    ORDER BY qr_payment_id DESC LIMIT 1
) qp ON TRUE;

-- =============================================
-- 2. DỮ LIỆU MẪU (DANH MỤC, SẢN PHẨM & TÀI KHOẢN)
-- =============================================
INSERT INTO categories (name, slug) VALUES
('áo', 'ao'),
('quần', 'quan'),
('khoác', 'khoac'),
('giày', 'giay'),
('mũ', 'mu'),
('balo', 'balo')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO users (username, email, password_hash, full_name, phone, default_address, role) VALUES
('admin_mtk', 'admin@secondhandmtk.vn', '$2b$12$ExampleHashForAdminAccount123456', 'Quản Trị Secondhand MTK', '0901000001', 'Cửa hàng Secondhand MTK', 'admin'),
('khach_hang_01', 'khach01@gmail.com', '$2b$12$ExampleHashForCustomer01123456', 'Nguyễn Minh Anh', '0902000002', '123 Đường 30/4, Cao Lãnh, Đồng Tháp', 'customer')
ON CONFLICT (username) DO NOTHING;

INSERT INTO products (category_id, sku, name, description, price, condition_note, status, created_by)
SELECT c.category_id, 'MTK-KHOAC-001', 'Áo khoác denim 2hand', 'Khoác jean dày dặn, ít sờn', 240000, '92%', 'còn hàng', u.user_id
FROM categories c
CROSS JOIN users u
WHERE c.slug = 'khoac' AND u.username = 'admin_mtk'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (category_id, sku, name, description, price, condition_note, status, created_by)
SELECT c.category_id, 'MTK-BALO-001', 'Balo canvas đi học/du lịch', 'Balo chống nước nhẹ, nhiều ngăn', 180000, '94%', 'còn hàng', u.user_id
FROM categories c
CROSS JOIN users u
WHERE c.slug = 'balo' AND u.username = 'admin_mtk'
ON CONFLICT (sku) DO NOTHING;

-- =============================================
-- 3. PHÂN QUYỀN TÀI KHOẢN ĐĂNG NHẬP POSTGRESQL
-- =============================================
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'role_admin_mtk') THEN
        CREATE ROLE role_admin_mtk NOLOGIN;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'role_customer_mtk') THEN
        CREATE ROLE role_customer_mtk NOLOGIN;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_user_admin_mtk') THEN
        CREATE ROLE app_user_admin_mtk LOGIN PASSWORD 'Admin@MTK2026!Strong' IN ROLE role_admin_mtk;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_user_customer_mtk') THEN
        CREATE ROLE app_user_customer_mtk LOGIN PASSWORD 'Customer@MTK2026!Strong' IN ROLE role_customer_mtk;
    END IF;
END
$$;

-- Phân quyền cho role_admin_mtk
DO $$ BEGIN
    EXECUTE format('GRANT CONNECT ON DATABASE %I TO role_admin_mtk, role_customer_mtk', current_database());
END $$;
GRANT USAGE ON SCHEMA public TO role_admin_mtk;
GRANT SELECT, INSERT, UPDATE, DELETE ON products, categories, orders, order_items, qr_payments, reviews TO role_admin_mtk;
GRANT SELECT ON users, vw_admin_invoice_summary TO role_admin_mtk;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO role_admin_mtk;

-- Phân quyền cho role_customer_mtk
GRANT USAGE ON SCHEMA public TO role_customer_mtk;
GRANT SELECT ON categories, products TO role_customer_mtk;
GRANT SELECT, INSERT, UPDATE, DELETE ON cart_items TO role_customer_mtk;
GRANT SELECT, INSERT ON orders, order_items TO role_customer_mtk;
GRANT SELECT, INSERT, UPDATE ON qr_payments, reviews TO role_customer_mtk;
GRANT SELECT, UPDATE (full_name, phone, default_address, password_hash) ON users TO role_customer_mtk;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO role_customer_mtk;

-- Quên mật khẩu: lưu mã xác nhận (đã băm), hạn 10 phút, tối đa 5 lần thử
CREATE TABLE IF NOT EXISTS password_resets (
    reset_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    code_hash VARCHAR(100) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
