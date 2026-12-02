# Hướng Dẫn Sử Dụng AI Agent & UI Skills (PcMarket)

Tài liệu này hướng dẫn cách kết hợp và khai thác tối đa hai bộ kỹ năng (skills) thiết kế giao diện đã được tích hợp vào dự án **PcMarket**:
1. **`ui-ux-pro-max`** (Design Intelligence & Knowledge Base)
2. **`impeccable`** (Design Director, Heuristic Critique & Anti-Slop QA)

---

## 1. Tổng Quan & Phân Chia Vai Trò

| Tiêu chí | `ui-ux-pro-max` | `impeccable` |
| :--- | :--- | :--- |
| **Bản chất** | Kho dữ liệu tri thức thiết kế (Data-driven) | Giám đốc thiết kế & Thẩm định chất lượng (QA/Director) |
| **Nhiệm vụ chính** | Cung cấp bảng màu, cặp font, phong cách UI, hướng dẫn UX và best practice theo tech stack (Angular). | Đưa ra tiêu chuẩn thẩm mỹ, bắt lỗi "AI slop", chấm điểm UX heuristic, audit accessibility và trau chuốt giao diện. |
| **Công cụ đi kèm** | Script Python tra cứu dữ liệu (`search.py`) | Engine phân tích local (`impeccable.cmd` / binary `impeccable.exe`) & Slash commands |
| **Vị trí lưu trữ** | `.agents/skills/ui-ux-pro-max/` | `.agent/skills/impeccable/`, `.agents/skills/impeccable/` |

> **Nguyên tắc vàng**: Dùng `ui-ux-pro-max` để **lấy nguyên liệu thiết kế & quy chuẩn kỹ thuật**, sau đó dùng `impeccable` để **định hình cá tính, review và đánh bóng sản phẩm**.

---

## 2. Quy Trình Phối Hợp Chuẩn (End-to-End Workflow)

Áp dụng quy trình 4 bước này cho mọi tính năng giao diện mới (ví dụ: Trang chi tiết linh kiện PC, Giỏ hàng, Bộ lọc sản phẩm, Trang thanh toán):

```mermaid
flowchart TD
    A[Bước 1: Thiết lập ngữ cảnh] --> B[Bước 2: Tra cứu Design Tokens & UX Rules]
    B --> C[Bước 3: Code Component Angular]
    C --> D[Bước 4: Review, Audit & Hoàn thiện]
    
    subgraph S1 [Ngữ cảnh dự án]
        A1["/impeccable init (Tạo PRODUCT.md)"]
        A2["/impeccable document (Tạo DESIGN.md)"]
    end
    
    subgraph S2 [Tra cứu dữ liệu]
        B1["ui-ux-pro-max: Bảng màu & Typography E-commerce"]
        B2["ui-ux-pro-max: Best practice Angular (--stack angular)"]
    end
    
    subgraph S3 [Triển khai mã nguồn]
        C1["Viết Angular Components, SCSS/CSS Tokens"]
    end
    
    subgraph S4 [Kiểm định chất lượng]
        D1["/impeccable critique (Chấm điểm Heuristic)"]
        D2["/impeccable audit (Kiểm tra a11y, responsive)"]
        D3["/impeccable harden (Xử lý empty/error states)"]
    end
    
    A --- S1
    B --- S2
    C --- S3
    D --- S4
```

---

### Bước 1: Thiết lập ngữ cảnh sản phẩm (Một lần cho dự án hoặc khi đổi phong cách)

1. **Khởi tạo thông tin dự án**:
   ```text
   /impeccable init
   ```
   *Agent sẽ phỏng vấn nhanh về đối tượng người dùng (game thủ, dân văn phòng, kỹ sư ráp máy), giá trị cốt lõi của PcMarket và tạo file `PRODUCT.md`.*

2. **Ghi nhận thiết kế hiện tại**:
   ```text
   /impeccable document
   ```
   *Quét CSS và cấu trúc hiện tại của Angular app để tổng hợp Design System vào `DESIGN.md`.*

---

### Bước 2: Tra cứu Tri thức Thiết kế với `ui-ux-pro-max`

Trước khi bắt đầu code một trang hoặc component, yêu cầu Agent hoặc tự chạy lệnh tra cứu dữ liệu chuẩn từ bộ catalog:

1. **Tra cứu hệ thống thiết kế tổng thể cho E-commerce linh kiện PC**:
   ```bash
   python .agents/skills/ui-ux-pro-max/scripts/search.py --design-system "e-commerce pc hardware tech dark-mode"
   ```

2. **Tra cứu bảng màu (Product Color Palette)**:
   ```bash
   python .agents/skills/ui-ux-pro-max/scripts/search.py --domain color "technology modern hardware"
   ```

3. **Tra cứu cặp Font chữ (Font Pairings)**:
   ```bash
   python .agents/skills/ui-ux-pro-max/scripts/search.py --domain typography "clean modern e-commerce"
   ```

4. **Tra cứu quy chuẩn cho Angular Stack**:
   ```bash
   python .agents/skills/ui-ux-pro-max/scripts/search.py --stack angular "component performance state management"
   ```

5. **Tra cứu hướng dẫn UX cho tính năng cụ thể**:
   * *Cho bộ lọc & tìm kiếm linh kiện*:
     ```bash
     python .agents/skills/ui-ux-pro-max/scripts/search.py --domain ux "filter faceted search"
     ```
   * *Cho giỏ hàng & checkout*:
     ```bash
     python .agents/skills/ui-ux-pro-max/scripts/search.py --domain ux "checkout form validation error"
     ```

---

### Bước 3: Triển khai Code Component (Angular 22+)

Khi ra lệnh cho Agent code component, hãy yêu cầu tuân thủ các chỉ dẫn từ cả 2 skill:
- **Áp dụng CSS Variables / Tokens** đã tìm được ở Bước 2.
- **Tuân thủ quy chuẩn Accessible (A11y)**: Tương phản màu tối thiểu 4.5:1, `aria-label` cho icon-only button, hỗ trợ bàn phím, kích thước touch target ≥ 44x44px.
- **Tránh các lỗi AI Slop phổ biến**: Không dùng gradient tím-xanh mặc định vô nghĩa, không lồng card trong card quá nhiều tầng, không để chữ xám mờ trên nền tối.

---

### Bước 4: Review, Đánh bóng & Hoàn thiện với `impeccable`

Sau khi component đã được viết xong, sử dụng bộ công cụ thẩm định của `impeccable`:

1. **Đánh giá trải nghiệm người dùng (UX Heuristic Review)**:
   ```text
   /impeccable critique frontend/src/app/cart/cart.component.html
   ```
   *Agent sẽ chấm điểm từ 1-10 theo tiêu chí heuristic (tính rõ ràng, tốc độ nhận thức, luồng thao tác) và chỉ ra các điểm cần sửa theo thứ tự ưu tiên.*

2. **Kiểm tra kỹ thuật & Accessibility (Audit)**:
   ```text
   /impeccable audit frontend/src/app/cart/
   ```
   *Kiểm tra độ tương thích thiết bị di động, contrast màu, thiếu nhãn alt/aria, vi phạm responsive.*

3. **Đánh bóng giao diện (Polish)**:
   ```text
   /impeccable polish trang chi tiết sản phẩm
   ```
   *Tinh chỉnh lại nhịp điệu typography, padding, căn lề và visual hierarchy.*

4. **Tăng cường cá tính (Bolder / Quieter)**:
   * Nếu giao diện trông quá nhạt nhòa:
     ```text
     /impeccable bolder phần hero banner và thẻ linh kiện nổi bật
     ```
   * Nếu giao diện quá rối hoặc màu mè:
     ```text
     /impeccable quieter phần thông số kỹ thuật (specs table)
     ```

5. **Xử lý trạng thái biên & Ngoại lệ (Harden)**:
   ```text
   /impeccable harden giỏ hàng và form đặt hàng
   ```
   *Bổ sung trạng thái: Giỏ hàng trống (empty state), lỗi mất mạng, skeleton loading khi đang tải danh sách CPU/GPU, thông báo lỗi validate trực quan bên dưới input.*

---

## 3. Câu Lệnh Prompt Mẫu Khi Giao Việc Cho AI Agent

Dưới đây là các câu prompt mẫu giúp bạn ra lệnh cho Agent kích hoạt sức mạnh của cả 2 skill:

### Mẫu 1: Xây dựng Component mới
> *"Hãy dùng skill `ui-ux-pro-max` để tra cứu style và UX pattern cho component **ProductFilter** (bộ lọc CPU/VGA theo giá, socket, hãng). Sau đó code component này cho Angular kèm theo SCSS variables chuẩn. Cuối cùng chạy `/impeccable critique` để đánh giá lại."*

### Mẫu 2: Review và nâng cấp trang hiện có
> *"Hãy phân tích trang Giỏ hàng `frontend/src/app/cart/`. Dùng `impeccable audit` để quét lỗi a11y & responsive, sau đó dùng `ui-ux-pro-max` để tìm gợi ý cải thiện tỉ lệ chuyển đổi (conversion) khi checkout. Đề xuất bản sửa cụ thể."*

### Mẫu 3: Xử lý Empty State & Loading State
> *"Trang danh sách đơn hàng `order` của khách hàng đang thiếu trạng thái trống. Hãy dùng `/impeccable harden` kết hợp hướng dẫn UX empty state trong `ui-ux-pro-max` để tạo một giao diện thân thiện, có nút điều hướng khách quay lại mua sắm."*

---

## 4. Ghi Chú Kỹ Thuật Cho Developer

- **Python Requirements**: Script `search.py` của `ui-ux-pro-max` chỉ dùng thư viện chuẩn của Python 3 (`csv`, `json`, `sys`, `pathlib`), **không cần cài thêm pip packages**.
- **Impeccable Binary**: File engine `impeccable.exe` (v0.1.27) đã được nhúng sẵn tại `.agent/skills/impeccable/scripts/bin/windows-x64/impeccable.exe`, đảm bảo Agent thực thi trực tiếp offline mà không yêu cầu quyền tải thêm trên Windows.
- **Context Preservation**: Khi có sự thay đổi lớn về định hướng UI (ví dụ đổi font hoặc theme chính sang Cyberpunk / Minimalist), hãy chạy lại `/impeccable document` để cập nhật `DESIGN.md`.
