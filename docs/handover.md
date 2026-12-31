# Tài liệu bàn giao: Giặt Là Cô Ba

Người bàn giao: Hà Thị Minh Trang · CNTT2

Ngày: 31/12/2026

## App làm gì

Ứng dụng lập phiếu giặt, tính tiền, tra cứu/lọc phiếu, cập nhật trạng thái và xem báo cáo doanh thu trong ngày. Giao diện React được build vào `dist`; máy chủ Node.js vừa phục vụ giao diện vừa cung cấp API. SQLite lưu phiếu trong `shop.db`.

## Cách chạy và kiểm

Yêu cầu Node.js 22.13.0 trở lên:

```sh
npm install
npm run build
npm start
```

Mở `http://localhost:4310` (đổi bằng `PORT`). Cơ sở dữ liệu mặc định là `shop.db` trong thư mục dự án; `DB_PATH` cho phép chọn đường dẫn khác.

Kiểm thử và build đã chạy:

```sh
node --test test/order-pricing.test.js
npm run build
```

Kiểm thử tích hợp: 7/7 đạt ở bản bàn giao. Build Vite đạt. Node có cảnh báo `node:sqlite` đang là tính năng experimental ở phiên bản runtime hiện tại.

## Sơ đồ

```mermaid
flowchart LR
  Browser[Trình duyệt]
  React[React UI: nhập phiếu, tạm tính, danh sách]
  Node[Node.js server.js: phục vụ dist và API]
  SQLite[(shop.db hoặc DB_PATH)]
  Vite[Vite dev server :4311]

  Browser --> React
  React -->|GET/POST /api/...| Node
  Node -->|đọc/ghi phiếu, báo cáo| SQLite
  Node -->|GET giao diện đã build| Browser
  Vite -.->|phát triển giao diện, proxy /api| Node
```

```mermaid
stateDiagram-v2
  [*] --> received: Tạo phiếu
  received --> washing: Bắt đầu giặt
  received --> cancelled: Huỷ
  washing --> ready: Giặt xong
  ready --> delivered: Trả đồ
  delivered --> [*]
  cancelled --> [*]
```

## Ba điều mình tự đối chiếu

Ba mục dưới đây là đối chiếu ban đầu. Lượt bổ sung đã có agent giải thích bản tiếp nhận trong hội thoại riêng và đối chiếu lại theo mã, test và Chrome. [Kết quả đối chiếu bổ sung](architecture-review.md)

| Điều đã kiểm tra | Đối chiếu | Kết quả |
|---|---|---|
| `npm start` phục vụ ứng dụng tại cổng mặc định `4310`; API và UI dùng cùng server | Build rồi mở app trên trình duyệt; xem `package.json`, `server.js` | Đúng |
| Phiếu trong danh sách và báo cáo được đọc từ SQLite; API tính tổng tiền khi lưu | Đối chiếu danh sách mẫu trên màn hình với `GET /api/orders`; tái hiện trước sửa: preview `90.000 đ`, lưu `100.000 đ` | Đúng; phát hiện sai lệch được sửa ở commit đầu |
| Phiếu cũ không gấp và giữ nguyên tổng tiền/ngày hẹn sau migration; DB mới seed giá theo quy tắc hiện hành | Kiểm thử schema cũ và DB trống; kiểm tra phiếu Hạnh hiện tại | Đúng; dòng cũ vẫn `100.000 đ`, DB mới seed ở `90.000 đ` |

## README cũ sai ở đâu

Các số dòng dưới đây là README trước khi cập nhật:

- Dòng 8 yêu cầu `npm run server`, nhưng script thực tế là `npm start`; cần `npm run build` trước khi chạy.
- Dòng 10 ghi cổng `3000`; máy chủ mặc định dùng `4310` (`PORT` có thể đổi).
- Dòng 15 nói giảm giá từ `10 kg`; quy tắc là giảm từ `5 kg` trở lên.
- Dòng 16 mô tả trạng thái chưa đầy đủ; mã có `received`, `washing`, `ready`, `delivered`, `cancelled` và các chuyển tiếp hợp lệ.
- Dòng 17 nói xuất CSV; chức năng đó đã bị bỏ. Hiện có báo cáo số phiếu đã trả và doanh thu qua `/api/report`.
- Dòng 21 nói lưu `data.json`; dữ liệu thực tế nằm trong SQLite `shop.db` hoặc đường dẫn `DB_PATH`.

README hiện tại đã được cập nhật theo cách chạy, biến môi trường, API, dữ liệu và chức năng hiện hành.

## Phiếu lỗi #7

- Cách tái hiện: nhập phiếu giặt sấy 5 kg. Trước sửa, màn hình hiện tạm tính `90.000 đ` nhưng sau lưu phiếu ghi `100.000 đ`.
- Nguyên nhân: điều kiện giảm giá ở máy chủ là `weight > 5`, khác với màn hình dùng `weight >= 5`. Đã sửa ngưỡng máy chủ thành `>= 5`.
- Kiểm thử: chạy lại cùng test trên snapshot gốc và snapshot đã sửa. [Test đỏ](evidence/test-red.txt) ghi `100000 !== 90000`, [test xanh](evidence/test-green.txt) đạt. [Ảnh sau lưu phiếu thường](evidence/fixed-order-saved.png) ghi 90.000 đ.
- Ảnh: `docs/evidence/bug-before.png`, `bug-after.png`, `bug-fixed-preview.png`.
- Dòng Chị Hạnh `100.000 đ` đang có là dữ liệu mẫu do ứng dụng tự tạo vì ban đầu không có `shop.db` gốc trong workspace. Theo quyết định của chủ bài, giữ nguyên phiếu và giá; không hồi tố. Sau review, giá seed cho DB trống được cập nhật thành `90.000 đ`; thay đổi này không sửa dòng đã lưu.

## Yêu cầu đổi: giặt gấp

[Kế hoạch được hệ thống lại từ nhật ký](express-plan.md).

- Đã thêm `express` vào SQLite và API; API chỉ nhận boolean, bỏ trống mặc định `false`. Phiếu cũ được migration thành `false`, không sửa tiền hoặc ngày hẹn.
- Phụ phí 30% tính sau giảm giá. Ví dụ đã xác minh trên trình duyệt và trong test: 3 kg giặt sấy gấp `78.000 đ`, 5 kg `117.000 đ`.
- Phiếu gấp hẹn trong ngày, phiếu thường sau 2 ngày; danh sách hiển thị nhãn `GẤP`.
- Trước khi chạy bản mới trên DB demo, đã sao lưu vào `docs/evidence/shop-before-express.db`. Bản gốc và bản sao đều qua `PRAGMA integrity_check` và có cùng 4 phiếu. Bản sao `.db` bị `.gitignore` loại khỏi Git.
- Không có DB gốc được cung cấp trong workspace; DB đã sao lưu là DB demo do lần chạy đầu tạo ra. Hai phiếu kiểm thử do mình tạo đã được dọn trước khi sao lưu. Phiếu mẫu Chị Hạnh giữ nguyên.
- Rollback riêng tính năng gấp: xử lý các commit phụ thuộc theo thứ tự ngược trước khi revert `17a9345`: bản sửa qua nửa đêm `8bcedee`, test tương ứng `41e0675`, rồi thay đổi seed `fdea439`. Giữ `7adc17b` để giữ sửa lỗi giá cho phiếu thường. Nếu cần phục hồi DB từ bản sao, dừng server trước; thao tác đó sẽ bỏ mọi phiếu phát sinh sau thời điểm sao lưu.
- Ảnh tính năng: `docs/evidence/express-orders.png`.

## Review, rủi ro và nợ kỹ thuật

- [Review bổ sung trong hội thoại riêng](independent-review.md) xác nhận lỗi qua nửa đêm. Đã tái hiện bằng đồng hồ cố định, rồi sửa để dùng một mốc ngày nhận. [Đỏ](evidence/test-midnight-red.txt) · [Xanh](evidence/test-midnight-green.txt).
- [Đối chiếu Chrome và dữ liệu](evidence/browser-verification.txt) · [Ảnh phiếu gấp sau lưu](evidence/express-order-verified.png) · [Build](evidence/build.txt).

- Agent code-review chỉ ra một lỗi mức Medium: dữ liệu mẫu Chị Hạnh trong DB mới vẫn seed `100.000 đ` dù giá đúng hiện tại là `90.000 đ`. Đã chấp nhận và sửa seed cho DB trống; kiểm thử mới xác nhận DB cũ giữ nguyên `100.000 đ`, DB mới seed `90.000 đ`. Commit: `fdea439`. Agent chỉ báo cáo, không sửa mã.
- Tạm tính phía React và tính tiền phía server vẫn là hai đoạn logic riêng; có thể lệch nhau nếu một bên đổi mà bên kia không đổi. Hai ví dụ gấp đã được kiểm tra trên UI và API.
- Cài dependency báo một cảnh báo mức `critical` từ npm audit. Chưa chạy nâng cấp dependency vì ngoài phạm vi; cần xác định gói bị ảnh hưởng trước khi xử lý.
- Runtime hiện cảnh báo `node:sqlite` là experimental.
