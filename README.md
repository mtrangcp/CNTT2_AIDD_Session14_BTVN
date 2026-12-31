# Giặt Là Cô Ba

Ứng dụng React và Node.js để lập, tra cứu và cập nhật phiếu giặt. Dữ liệu được lưu bằng SQLite.

## Yêu cầu

- Node.js 22.13.0 trở lên

## Cài đặt và chạy

```sh
npm install
npm run build
npm start
```

Mở `http://localhost:4310`. Có thể đổi cổng bằng biến môi trường `PORT`; mặc định là `4310`.

Để chạy giao diện Vite khi phát triển, dùng `npm run dev` (cổng `4311`). Máy chủ API vẫn phải chạy bằng `npm start`; Vite chuyển tiếp các yêu cầu `/api` tới `localhost:4310`.

## Chức năng

- Tạo phiếu với tên khách, số điện thoại, dịch vụ và khối lượng.
- Giá mỗi kg: giặt `15.000 đ`, giặt sấy `20.000 đ`, giặt ủi `30.000 đ`.
- Giảm `10%` từ `5 kg` trở lên.
- Phiếu giặt gấp cộng `30%` sau giảm giá và hẹn trả trong ngày; phiếu thường hẹn sau 2 ngày.
- Tìm phiếu theo tên/số điện thoại; lọc theo trạng thái.
- Luồng trạng thái: `received` (mới nhận) -> `washing` (đang giặt) -> `ready` (chờ trả) -> `delivered` (đã trả). Phiếu mới nhận cũng có thể chuyển sang `cancelled` (đã huỷ).
- Báo cáo số phiếu đã trả và doanh thu trong ngày.

## API

- `GET /api/orders` — danh sách phiếu; hỗ trợ tham số `q` và `status`.
- `POST /api/orders` — tạo phiếu; trường `express` nhận `true` hoặc `false`, mặc định `false`.
- `POST /api/orders/:id/status` — chuyển trạng thái phiếu.
- `GET /api/report` — báo cáo doanh thu; có thể truyền `date`.

## Dữ liệu

Mặc định SQLite lưu ở `shop.db` trong thư mục dự án. Có thể chọn đường dẫn khác bằng `DB_PATH`. Khi khởi động với cơ sở dữ liệu chưa có phiếu, ứng dụng tạo dữ liệu mẫu. Cột `express` được bổ sung tự động cho cơ sở dữ liệu cũ; các phiếu có sẵn mặc định không gấp và giữ nguyên giá/ngày hẹn.

Không đưa `shop.db`, tệp `.env`, `node_modules` hoặc `dist` lên GitHub.

Kiểm thử: `node --test test/order-pricing.test.js`. Xem [bàn giao](docs/handover.md) và [nhật ký giao việc](docs/delegation-log.md).
