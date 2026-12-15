# Secondhand MTK — Backend (ASP.NET Core 10 + PostgreSQL)

## Chạy
1. Tạo DB `SecondHand_BackEnd` (trùng `ConnectionStrings`) trong PostgreSQL, chạy `database2hmtk.sql`.
2. Sửa `ConnectionStrings:Default` + 3 khóa bí mật trong `appsettings.json`.
3. `dotnet run` → mở `/swagger`.
4. Môi trường Development tự đặt lại mật khẩu 2 tài khoản mẫu:
   `admin_mtk / Admin@123`, `khach_hang_01 / Khach@123`.
5. Frontend (HTML/JS) đặt vào `wwwroot/`, gọi API cùng origin.

## API
| Nhóm | Endpoint | Quyền |
|---|---|---|
| Chung | POST /api/auth/register, /login, /logout · GET/PUT /api/auth/me · PUT /api/auth/password · POST /api/auth/forgot-password · POST /api/auth/reset-password | public / đăng nhập |
| Sản phẩm | GET /api/categories · GET /api/products?q=&categoryId=&status=&page=&size= · GET /api/products/{id} | public |
| Admin SP | POST /api/admin/products · PUT/DELETE /api/admin/products/{id} | admin |
| Giỏ hàng | GET/POST/DELETE /api/cart · PUT/DELETE /api/cart/{productId} | customer |
| Đặt hàng | POST /api/orders · GET /api/orders · GET /api/orders/{id} · POST /api/orders/{id}/cancel | customer (xem: + admin) |
| Thanh toán QR | GET /api/payments/orders/{id} · POST /api/payments/orders/{id}/qr · POST /api/payments/confirm (webhook) | customer / webhook |
| Đánh giá | GET/POST /api/products/{id}/reviews | public / customer đã mua |
| Admin | GET /api/admin/orders · PUT /api/admin/orders/{id}/status · GET /api/admin/orders/{id}/invoice(.html) · GET /api/admin/stats · GET /api/admin/reports/sales.csv | admin |

## Luồng đặt hàng + thanh toán
1. `POST /api/orders` `{receiverName, receiverPhone, shippingAddress, note, items?}` (bỏ `items` = checkout cả giỏ).
2. Response có `qr.payload` (chuỗi `MTKPAY|mã đơn|số tiền|hạn|chữ ký HMAC`) → frontend vẽ QR (vd. qrcodejs) + đếm ngược theo `expiresAt`.
3. Ngân hàng/cổng thanh toán gọi `POST /api/payments/confirm` (header `X-Webhook-Secret`).
   - Còn hạn → đơn `paid`, sản phẩm → `hết hàng`.
   - Hết hạn → **410 "Mã QR đã hết hạn"** → khách bấm `POST .../qr` để lấy mã mới.

## Quên mật khẩu (gửi mã qua Gmail)
1. Bật xác minh 2 bước cho Gmail gửi → tạo **Mật khẩu ứng dụng** (myaccount.google.com/apppasswords).
2. Điền mục `Smtp` trong `appsettings.json` (`User` = Gmail gửi, `AppPassword` = 16 ký tự).
3. `POST /api/auth/forgot-password` `{email}` → mã 6 số gửi về email đã đăng ký (hạn 10 phút, 60s/lần).
4. `POST /api/auth/reset-password` `{email, code, newPassword}` → đổi mật khẩu (sai quá 5 lần phải xin mã mới).
