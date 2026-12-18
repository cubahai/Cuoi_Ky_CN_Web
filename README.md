# PcMarket — Website bán linh kiện máy tính

## 1. Tổng quan dự án

PcMarket là đồ án cuối kỳ môn Công nghệ Web. Khách hàng có thể tìm linh kiện, đặt hàng và theo dõi đơn mua. Trang quản trị phục vụ việc quản lý sản phẩm, đơn hàng, khách hàng và kho.

- **Frontend** dùng Angular 22 và TypeScript, chạy tại [localhost:4200](http://localhost:4200).
- **Backend** dùng Node.js, Express 5 và thư viện `pg`, cung cấp API tại `http://localhost:5000/api`.
- **Cơ sở dữ liệu** dùng PostgreSQL 18. Nhóm sử dụng chung bản khởi tạo `PcMarket_Final.sql` gồm 7 bảng.

**Ưu tiên tích hợp đơn hàng.** Hệ thống đã lưu đơn của khách vào PostgreSQL. Trang đơn hàng Admin vẫn hiển thị dữ liệu mẫu.

## 2. Chức năng đã hoàn thành

| Nhóm | Chức năng hiện có |
| --- | --- |
| Tài khoản | Đăng ký, đăng nhập, đăng xuất, xem và sửa hồ sơ, đổi mật khẩu. Admin và khách dùng chung trang đăng nhập. Tài khoản đăng ký mới có quyền `user`. |
| Trang chủ và sản phẩm | Tách danh sách sang `/products`; tìm kiếm theo từ khóa, lọc theo danh mục, hãng và khoảng giá; sắp xếp theo giá; phân trang có tổng số kết quả, giữ các bộ lọc khi chuyển trang. |
| Giỏ hàng | Lưu riêng theo tài khoản trong PostgreSQL. Khách cần đăng nhập để thêm hàng, có thể tìm trong giỏ, đổi số lượng, xóa và tự chọn sản phẩm cần mua. |
| Đặt hàng | Điền sẵn thông tin từ hồ sơ, cho phép đổi địa chỉ riêng cho từng đơn. Khách xác nhận thanh toán khi nhận hàng (COD). Hệ thống lưu đơn, trừ kho và chỉ xóa các món đã đặt khỏi giỏ. |
| Đơn mua và lịch sử | Xem chi tiết, lọc theo trạng thái, hủy đơn chờ xác nhận và xác nhận đã nhận hàng. Đơn hoàn thành chuyển sang Lịch sử mua. |
| Chi tiết sản phẩm | Mở trang chi tiết khi khách chọn sản phẩm, hiển thị ảnh, giá, thông số, bảo hành và tồn kho. |
| Quản lý sản phẩm | Trang Admin đã gọi API để xem, thêm, sửa, xóa sản phẩm và tải ảnh lên. |
| Lượt bán và sản phẩm bán chạy | API tổng hợp số lượng từ các dòng hàng của đơn completed và paid; trang chủ hiển thị tối đa 10 sản phẩm active bán chạy nhất cùng lượt bán. |

## 3. Công việc còn lại

### 3.1. Phía quản trị (Admin)

| Phần việc | Kết quả cần đạt |
| --- | --- |
| Phân quyền | Chỉ Admin được vào trang quản trị và thực hiện các thao tác quản lý qua API. |
| Đơn hàng | Hiển thị đơn khách đã đặt, xác nhận đơn và cập nhật trạng thái giao hàng. |
| Khách hàng | Hiển thị tài khoản đã đăng ký, cho phép khóa và mở khóa. |
| Kho hàng | Hiển thị tồn kho thực tế, lưu lần nhập hàng và đồng bộ số lượng với sản phẩm. |
| Dashboard | Hiển thị doanh thu, số đơn, khách hàng, sản phẩm và cảnh báo tồn kho từ database. |

### 3.2. Trang sản phẩm và trang chủ phía khách hàng

| Phần việc | Kết quả cần đạt |
| --- | --- |
| Lọc theo khoảng giá | ✅ Đã hoàn thành: nhập giá thấp nhất/cao nhất, kiểm tra giá âm và khoảng giá không hợp lệ; kết hợp tìm kiếm, danh mục, hãng và sắp xếp. |
| Phân trang | ✅ Đã hoàn thành: API trả tổng số sản phẩm, tổng số trang và trang hiện tại; giao diện giữ từ khóa, bộ lọc và thứ tự sắp xếp khi chuyển trang. |

## 4. Định hướng phát triển

**Nhóm Admin**

- Dùng Route Guard cho `/admin` và kiểm tra quyền tại Backend, kể cả API thêm, sửa, xóa và tải ảnh sản phẩm. Tách API quản trị đơn khỏi API đơn mua cá nhân.
- Kiểm tra quy trình bằng một đơn thử. Khách đặt đơn (`pending`) → Admin xác nhận (`processing`) → Admin chuyển sang đang giao (`shipping`) → khách xác nhận đã nhận (`completed`). Khách bấm **Tải lại** để xem thay đổi.
- Kiểm tra thêm trường hợp khách hủy khi đơn còn `pending`. PostgreSQL đã xử lý trừ kho, hoàn kho và cập nhật chi tiêu. Dùng `restock_product()` khi nhập hàng và `dashboard_summary` cho Dashboard.

**Nhóm sản phẩm**

- Mở rộng `GET /api/products` để lọc và sắp xếp trước khi phân trang. Trả kèm tổng số kết quả để giao diện tính số trang.

## 5. Cây thư mục dự án hiện tại

Cây dưới đây phản ánh các thư mục và tệp chính đang có trong dự án. Bỏ qua thư viện cài đặt, tệp build, cấu hình riêng trong `.env` và các thư mục công cụ AI. Frontend đang chạy từ `frontend/src`; `frontend/source` là bản mã nguồn cũ được giữ lại.

```text
Cuoi_Ky_CN_Web/
├── README.md
├── .gitignore
├── AGENTS.md
├── Agent.md
├── PcMarket_Final.sql
├── index.js                         # Thử nghiệm Gemini
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── index.js                     # Thử nghiệm Gemini
│   ├── uploads/
│   │   └── products/                # Ảnh sản phẩm tải lên
│   └── src/
│       ├── app.js                   # Khởi tạo Express và API
│       ├── config/
│       │   └── database.js          # Kết nối PostgreSQL
│       ├── routes/
│       ├── controller/
│       ├── services/
│       ├── models/
│       └── middlewares/
└── frontend/
    ├── .gitignore
    ├── .prettierrc
    ├── angular.json
    ├── README.md
    ├── package.json
    ├── package-lock.json
    ├── tsconfig.json
    ├── tsconfig.app.json
    ├── tsconfig.spec.json
    ├── public/
    ├── source/                      # Bản mã nguồn cũ
    └── src/                         # Mã Angular đang sử dụng
        ├── index.html
        ├── main.ts
        ├── styles.css
        └── app/
            ├── app.ts
            ├── app.html
            ├── app.css
            ├── app.config.ts
            ├── app.routes.ts
            ├── admin/
            │   ├── admin.routes.ts
            │   └── pages/
            │       ├── dashboard/
            │       ├── customers/
            │       ├── inventory/
            │       ├── orders/
            │       ├── products/
            │       ├── promotions/
            │       └── settings/
            ├── core/
            │   ├── categories.ts
            │   └── services/
            │       ├── auth.service.ts
            │       ├── cart.service.ts
            │       └── product.services.ts
            ├── features/
            │   ├── auth/
            │   │   ├── login/
            │   │   ├── register/
            │   │   └── profile/      # Hồ sơ và lịch sử mua
            │   ├── cart/              # Giỏ hàng dạng drawer
            │   ├── checkout/
            │   ├── home/              # Trang chủ và danh sách sản phẩm
            │   └── product-detail/
            └── layouts/
                └── storefront-layout/
```

## 6. Cài đặt và chạy trên Windows

### Bước 1. Lấy mã nguồn

Cài Node.js 24.24.0, PostgreSQL 18 kèm pgAdmin 4 và psql. Tải ZIP của nhóm rồi giải nén hoặc dùng Git để clone kho mã nguồn. Mở thư mục chứa cả `backend` và `frontend` trong VS Code. Nhận riêng `PcMarket_Final.sql` từ nhóm.

### Bước 2. Khởi tạo database một lần

Trong pgAdmin, tạo tài khoản PostgreSQL `pcmarket_app` có quyền đăng nhập và đặt mật khẩu riêng. Tạo database trống `pcmarket` với **Owner** là `pcmarket_app`. Nếu đã có database đầy đủ, bỏ qua bước này.

Đặt `PcMarket_Final.sql` tại thư mục gốc dự án. Mở PowerShell ở đó và chạy lệnh sau. Nếu PostgreSQL được cài ở thư mục khác, sửa đường dẫn đến `psql.exe`.

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -X -h 127.0.0.1 -p 5432 -U pcmarket_app -d pcmarket -W -v ON_ERROR_STOP=1 --single-transaction -f ".\PcMarket_Final.sql"
```

Nhập mật khẩu của `pcmarket_app`. Sau khi nhập thành công, kiểm tra trong **Schemas → public → Tables** có đủ `users`, `customers`, `products`, `inventory`, `cart_items`, `orders` và `order_items`.

### Bước 3. Cấu hình Backend

Tạo hoặc cập nhật `backend/.env` theo mẫu dưới đây. Bản `.env.example` cũ có thể thiếu các biến kết nối database.

```dotenv
PORT=5000
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=pcmarket
DB_USER=pcmarket_app
DB_PASSWORD="MAT_KHAU_CUA_BAN"
```

Thay `MAT_KHAU_CUA_BAN` bằng mật khẩu PostgreSQL vừa đặt. Tài khoản Admin của website dùng mật khẩu riêng. Không công khai `.env` hoặc bản SQL chứa dữ liệu cá nhân.

### Bước 4. Cài thư viện và khởi động

Mở hai cửa sổ PowerShell tại thư mục gốc. Chạy lần lượt trong từng cửa sổ và giữ cả hai cửa sổ mở.

**Terminal 1 — Backend**

```powershell
Set-Location .\backend
npm ci
npm run dev
```

**Terminal 2 — Frontend**

```powershell
Set-Location .\frontend
npm ci
npm start
```

Nếu `npm ci` trong Frontend báo lỗi `EUSAGE` liên quan đến `@emnapi` trên bản ZIP gốc, chạy hai lệnh sau ngay trong thư mục `frontend`.

```powershell
npm ci --legacy-peer-deps
npm start
```

Các lần chạy sau chỉ cần bật PostgreSQL, chạy `npm run dev` trong `backend` và `npm start` trong `frontend`.

### Bước 5. Kiểm tra kết nối

Mở [API sản phẩm](http://localhost:5000/api/products) để xác nhận Backend trả dữ liệu. Sau đó vào [PcMarket](http://localhost:4200), đăng ký tài khoản thử, đặt một đơn COD và chọn **Xem đơn mua**. Trang chủ có thể hiển thị sản phẩm mẫu khi API gặp lỗi.

Mỗi máy có database riêng. Khi kiểm tra đồng bộ đơn hàng, hãy mở giao diện Admin và khách hàng trên cùng một máy bằng hai phiên trình duyệt riêng, dùng chung Backend và database.
