# PcMarket — Nền tảng Thương mại Điện tử Linh kiện PC & Admin Console

Tài liệu này tổng hợp toàn bộ kiến trúc, tính năng đã hoàn thiện, cấu trúc thư mục, Database PostgreSQL, API và lộ trình tiếp theo của dự án **PcMarket**, giúp lập trình viên và AI Assistant nhanh chóng nắm bắt ngữ cảnh để tiếp tục phát triển.

---

## 1. Tổng quan & Trạng thái Dự án

**PcMarket** là hệ thống thương mại điện tử chuyên cung cấp máy tính và linh kiện PC chính hãng (`CPU`, `VGA`, `RAM`, `Mainboard`, `SSD`, `PSU`, `Case`, `Màn hình`) hướng tới game thủ, dân văn phòng và kỹ sư tự lắp ráp máy (PC Builder).

### Tiến độ hiện tại

1. **Giai đoạn 1 — Admin Console UI (`/admin`) — Đã hoàn thiện 100% giao diện**
   - Xây dựng bằng Angular 22 (Standalone Components + Signals + `@if`/`@for`).
   - Gồm 7 phân hệ quản trị:
     - `dashboard`: Tổng quan doanh thu, đơn hàng, tồn kho (mock state).
     - `products`: Quản lý sản phẩm & linh kiện (**đã nối API thật với PostgreSQL**).
     - `orders`: Quản lý đơn hàng (mock state).
     - `customers`: Quản lý khách hàng & hạng thành viên (mock state).
     - `inventory`: Quản lý kho & tồn kho SKU (mock state).
     - `promotions`: Quản lý khuyến mãi & voucher (mock state).
     - `settings`: Cài đặt hệ thống (mock state).

2. **Giai đoạn 2 — Backend REST API & PostgreSQL (`pcmarket`) — Đã xong phân hệ Products**
   - Cơ sở dữ liệu PostgreSQL 18 (`pcmarket`) với 6 bảng chuẩn hóa và phân quyền cho user `pcmarket_app`.
   - Hoàn thiện kiến trúc MVC (`routes/` → `controller/` → `services/` → `models/`) và kết nối thành công `/api/products` từ Angular xuống PostgreSQL.

3. **Giai đoạn 3 — Storefront Index (`/`) & Giỏ hàng — Đã hoàn thiện trang Index**
   - Trang Index (`/`, `/index`, `/home`) làm trang mặc định khi mở ứng dụng (`StorefrontLayoutComponent` + `HomeComponent`).
   - Đã có:
     - Header sticky với thanh tìm kiếm toàn trang, điều hướng 8 danh mục, menu mobile, nút mở **PC Builder AI** và nút chuyển nhanh **Quản trị (`/admin`)**.
     - **Cart Drawer** trượt ngang kết hợp `CartService` (Signals + lưu `localStorage`).
     - Hero Section kèm bảng cấu hình đề xuất đã kiểm tra tương thích.
     - Danh mục nhanh 8 nhóm linh kiện.
     - Danh sách linh kiện nổi bật kết nối `ProductService.getProducts({ status: 'active' })` (tự động fallback sang danh mục mẫu nếu Backend chưa chạy), hỗ trợ lọc theo danh mục, hãng, từ khóa và sắp xếp giá.
     - Khu vực **PC Builder & Kiểm tra tương thích** với 3 cấu hình gợi ý (`Gaming 2K High-FPS`, `Đồ họa & AI Render`, `Văn phòng & Lập trình`) và nút **Thêm trọn bộ vào giỏ hàng**.

### Việc cần làm tiếp (Next Steps)

1. Nhân bản Backend API (MVC) cho 5 phân hệ Admin còn lại (`orders`, `customers`, `inventory`, `promotions`, `dashboard`) và kết nối vào Angular Services.
2. Xây dựng các trang Storefront chi tiết trong khung chờ (`products/` chi tiết sản phẩm, `cart/` trang giỏ hàng & checkout, `orders/` tra cứu đơn hàng).
3. Tích hợp `@google/genai` ở Backend để làm trợ lý **PC Builder AI** (kiểm tra tương thích Socket CPU/Mainboard, chuẩn RAM DDR4/DDR5, công suất PSU, kích thước Case/VGA).
4. Bổ sung xác thực JWT & phân quyền (`Admin` / `Customer`).

---

## 2. Tech Stack & Quy chuẩn Thiết kế

### Công nghệ chính
- **Frontend**: Angular `^22.1.0` (Standalone Components, Signals, `@if`/`@for` Control Flow, `provideRouter`, `provideHttpClient`), TypeScript `~6.0.2`, Vitest `^4.0.8`.
- **Backend**: Node.js (ESM), Express `^5.3.0`, `pg` (node-postgres), `cors`, `dotenv`, `@google/genai` `^3.6.1`, `nodemon`.
- **Database**: PostgreSQL 18 (`pcmarket` database).

### Quy chuẩn thiết kế & AI Agent
- Dự án tích hợp sẵn 2 bộ skill thiết kế UI (`ui-ux-pro-max` và `impeccable`) được hướng dẫn trong [AGENTS.md](AGENTS.md).
- Hệ thống Design Tokens dùng chung đặt tại `frontend/src/styles.css` (`--color-primary: #2563eb`, `--color-bg: #f8fafc`, `--color-surface: #ffffff`, `--text-main: #0f172a`, `--text-muted: #64748b`, v.v.).
- Tuân thủ Accessibility: tương phản màu ≥ 4.5:1, `aria-label` cho nút chỉ có icon, `:focus-visible` rõ ràng, hỗ trợ responsive mobile/desktop.

---

## 3. Cấu trúc thư mục dự án

```text
PcMarket/
├── AGENTS.md                                   # Quy trình phối hợp AI Agent & UI Skills
├── README.md                                   # Tài liệu tổng quan dự án (file này)
├── backend/
│   ├── .env                                    # PORT=5000, DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, GEMINI_API_KEY
│   ├── package.json                            # Express 5, pg, @google/genai, cors, dotenv, nodemon
│   └── src/
│       ├── app.js                              # Entry point Express (port 5000, CORS, /api/hello, /api/products, errorHandler)
│       ├── config/
│       │   └── database.js                     # Khởi tạo pg.Pool & connectDB() kết nối PostgreSQL
│       ├── middlewares/
│       │   └── errorHandler.js                 # Middleware xử lý lỗi chuẩn JSON { success, message }
│       ├── models/
│       │   └── product.model.js                # Truy vấn SQL bảng products (ép kiểu ::FLOAT/::INT & alias camelCase)
│       ├── services/
│       │   └── product.service.js              # Business logic sản phẩm (tự động set out_of_stock khi stock = 0)
│       ├── controller/
│       │   └── product.controller.js           # Xử lý HTTP Request/Response cho Products
│       ├── routes/
│       │   └── product.routes.js               # Định tuyến CRUD /api/products
│       ├── utils/                              # (Khung chờ) Tiện ích dùng chung
│       └── Validators/                         # (Khung chờ) Validate payload
└── frontend/
    ├── package.json                            # Angular 22, RxJS, Vitest
    └── src/
        ├── index.html                          # Metadata trang chủ (lang="vi", title PcMarket)
        ├── styles.css                          # Global Design Tokens, Admin & Storefront shared styles
        └── app/
            ├── app.config.ts                   # provideRouter(routes), provideHttpClient()
            ├── app.routes.ts                   # Root routes: '' -> Storefront Index, '/admin' -> ADMIN_ROUTES, '**' -> ''
            ├── core/
            │   └── services/
            │       ├── product.services.ts     # HttpClient gọi API /api/products
            │       └── cart.service.ts         # Quản lý giỏ hàng (Signals + localStorage + Cart Drawer)
            ├── layouts/
            │   └── storefront-layout/          # Layout trang khách hàng (Header, Search, Nav, Cart Drawer, Footer)
            ├── features/
            │   └── home/                       # Trang Index (Hero, Danh mục, Catalog sản phẩm, PC Builder, Trust)
            ├── admin/                          # Module quản trị (/admin)
            │   ├── admin.component.ts|html|css
            │   ├── admin.routes.ts             # Routes 7 phân hệ (/admin/dashboard, products, orders, ...)
            │   └── pages/
            │       ├── dashboard/              # AdminDashboardComponent (mock state)
            │       ├── products/               # AdminProductsComponent (ĐÃ NỐI API THẬT)
            │       ├── orders/                 # AdminOrdersComponent (mock state)
            │       ├── customers/              # AdminCustomersComponent (mock state)
            │       ├── inventory/              # AdminInventoryComponent (mock state)
            │       ├── promotions/             # AdminPromotionsComponent (mock state)
            │       └── settings/               # AdminSettingsComponent (mock state)
            └── (cart, components, orders, products, shared)/ # (Khung chờ các trang Storefront mở rộng)
```

---

## 4. Hướng dẫn chạy dự án (Local Development)

### Backend
```bash
cd backend
npm install
npm run dev    # Chạy nodemon src/app.js (mặc định http://localhost:5000)
```

### Frontend
```bash
cd frontend
npm install
npm start      # Chạy ng serve (mặc định http://localhost:4200 -> mở thẳng trang Index)
```

- Trang chủ Storefront (Index): `http://localhost:4200/`
- Trang quản trị Admin Console: `http://localhost:4200/admin` (tự chuyển hướng `/admin/dashboard`)

---

## 5. Kiến trúc Database PostgreSQL (`pcmarket`)

Database `pcmarket` chạy trên PostgreSQL 18 (`127.0.0.1:5432`) với user ứng dụng `pcmarket_app`. Toàn bộ 6 bảng đã được khởi tạo và cấp quyền (`GRANT ALL PRIVILEGES` trên tables & sequences trong schema `public`).

### Schema 6 bảng hiện có
1. **`products`**: `id` (PK), `name`, `category`, `brand`, `price`, `original_price`, `stock`, `warranty`, `status` (`active | out_of_stock | draft`), `specs`, `image_url`, `created_at`.
2. **`customers`**: `id` (PK), `name`, `email` (UNIQUE), `phone`, `tier` (`Diamond | Gold | Silver | Standard`), `total_spent`, `orders_count`, `status` (`active | blocked`), `join_date`, `last_order`, `address`.
3. **`orders`**: `id` (PK), `customer_id` (FK → `customers`), `customer_name`, `customer_phone`, `customer_email`, `shipping_address`, `total`, `payment_method`, `payment_status` (`paid | unpaid`), `status` (`pending | processing | shipping | completed | cancelled`), `notes`, `created_at`.
4. **`order_items`**: `id` (SERIAL PK), `order_id` (FK → `orders` ON DELETE CASCADE), `sku`, `name`, `price`, `qty`.
5. **`inventory`**: `sku` (PK), `product_id` (FK → `products` ON DELETE CASCADE), `name`, `category`, `location`, `current_stock`, `min_stock`, `max_stock`, `unit_cost`, `supplier`, `last_restocked`.
6. **`promotions`**: `id` (PK), `code` (UNIQUE), `description`, `discount_type` (`percentage | fixed | freeship`), `discount_value`, `min_order_value`, `max_discount`, `usage_limit`, `used_count`, `start_date`, `end_date`, `status` (`active | expired | paused`).

### Quy ước ánh xạ dữ liệu Backend ↔ Frontend
- Trong PostgreSQL, tên cột dùng `snake_case` (ví dụ `original_price`, `image_url`) và kiểu tiền tệ dùng `NUMERIC(15, 2)`.
- Trong tầng `models/*.model.js`, câu lệnh `SELECT` và `RETURNING` bắt buộc ép kiểu `::FLOAT` / `::INT` (tránh việc thư viện `pg` trả về `NUMERIC` dạng string) và đặt alias `AS "camelCase"` để khớp 100% với các TypeScript Interface của Angular.
- Format phản hồi chuẩn của mọi API:
```json
{
  "success": true,
  "data": [],
  "message": "Thông báo tùy chọn"
}
```

---

## 6. Chi tiết API & Interface chuẩn cho các phân hệ tiếp theo

### Backend API đã hoàn thiện (`/api/products`)
- `GET /api/hello`: Kiểm tra trạng thái Backend server.
- `GET /api/products`: Lấy danh sách sản phẩm, hỗ trợ query params `?search=&category=&brand=&status=`.
- `GET /api/products/:id`: Lấy chi tiết 1 sản phẩm.
- `POST /api/products`: Tạo mới sản phẩm (tự động set `status = 'out_of_stock'` nếu `stock === 0`).
- `PUT /api/products/:id`: Cập nhật thông tin sản phẩm và đồng bộ trạng thái tồn kho.
- `DELETE /api/products/:id`: Xóa sản phẩm theo `id`.

### Interface chuẩn trong Angular (giữ nguyên khi nhân bản API)

**Đơn hàng** (`frontend/src/app/admin/pages/orders/orders.component.ts`):
```ts
export interface OrderItem {
  sku: string;
  name: string;
  price: number;
  qty: number;
}

export interface AdminOrder {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  items: OrderItem[];
  total: number;
  paymentMethod: 'COD' | 'VNPay' | 'Chuyển khoản' | 'Ví MoMo';
  paymentStatus: 'paid' | 'unpaid';
  status: 'pending' | 'processing' | 'shipping' | 'completed' | 'cancelled';
  createdAt: string;
  notes?: string;
}
```

**Khách hàng** (`frontend/src/app/admin/pages/customers/customers.component.ts`):
```ts
export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  tier: 'Diamond' | 'Gold' | 'Silver' | 'Standard';
  totalSpent: number;
  ordersCount: number;
  status: 'active' | 'blocked';
  joinDate: string;
  lastOrder: string;
  address: string;
}
```

**Kho linh kiện** (`frontend/src/app/admin/pages/inventory/inventory.component.ts`):
```ts
export interface InventoryItem {
  sku: string;
  name: string;
  category: string;
  location: string;
  currentStock: number;
  minStock: number;
  maxStock: number;
  unitCost: number;
  supplier: string;
  lastRestocked: string;
}
```

**Khuyến mãi & Voucher** (`frontend/src/app/admin/pages/promotions/promotions.component.ts`):
```ts
export interface Promotion {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed' | 'freeship';
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  startDate: string;
  endDate: string;
  status: 'active' | 'expired' | 'paused';
}
```
