# Đối chiếu kiến trúc bản tiếp nhận

Agent giải thích trong một hội thoại riêng ở lượt bổ sung, đọc commit gốc `e4b4927`. Bản ghi này bổ sung cho phần tự đối chiếu đã có khi nhận dự án.

| Điều agent giải thích về bản gốc | Đối chiếu trực tiếp |
|---|---|
| React gọi API cùng máy chủ và bản build dùng cổng mặc định 4310. | `src/App.jsx:17–19`, `package.json`, `server.js:8–10`. Chrome trên bản sao đã tải được giao diện từ chính máy chủ phục vụ API. |
| Máy chủ mở SQLite và cho đổi đường dẫn bằng `DB_PATH`. | `server.js:8–12`. Chạy bản mới với đường dẫn trỏ tới bản sao DB demo cũ, thấy đủ 4 phiếu. Hai tệp DB gốc ở workspace giữ nguyên mã băm. |
| Máy chủ quyết định giá khi lưu. Giao diện chỉ tạm tính. | Trên `e4b4927`, UI dùng ngưỡng `>= 5`, máy chủ dùng `> 5`. Test chạy lại trả 100.000 đ khi kỳ vọng 90.000 đ. Sau sửa, Chrome thấy cả tạm tính và giá lưu đều bằng 90.000 đ. |
| Phiếu mới nhận có thể hủy hoặc chuyển sang đang giặt. Khi đã giặt xong mới chuyển sang đã trả. | Đối chiếu nút trên `src/App.jsx` và kiểm tra trạng thái tại route `POST /api/orders/:id/status` trong `server.js`. |

```mermaid
flowchart LR
  UI["Trình duyệt · React"]
  Vite["Vite · cổng 4311"]
  Node["Node HTTP · cổng 4310 mặc định"]
  Dist["Tệp giao diện trong dist"]
  DB[("SQLite · shop.db hoặc DB_PATH")]
  Vite -->|Phục vụ giao diện dev| UI
  UI -->|Gọi API qua proxy dev| Vite
  Vite -->|Chuyển /api| Node
  UI -->|Gọi trực tiếp trên bản build| Node
  Dist -->|Tệp tĩnh| Node
  Node <-->|Đọc và ghi orders| DB
```

```mermaid
stateDiagram-v2
  [*] --> received: Lưu phiếu
  received --> washing
  received --> cancelled: Xác nhận hủy
  washing --> ready
  ready --> delivered: Ghi ngày trả
```

Các sai khác của README gốc được đối chiếu và ghi trong [tài liệu bàn giao](handover.md#readme-cũ-sai-ở-đâu).
