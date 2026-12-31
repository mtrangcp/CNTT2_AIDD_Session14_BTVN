# Kế hoạch thực hiện giặt gấp

Bản này hệ thống lại kế hoạch từ yêu cầu, nhật ký giao việc và các commit hiện có. Nhật ký ghi kế hoạch đã được duyệt trước khi triển khai. Không có bản chép hội thoại phê duyệt trong repo.

| Bước | Thay đổi | Cách kiểm |
|---|---|---|
| 1. Giữ dữ liệu | Sao lưu `shop.db` trước khi chạy bản mới. Thêm cột `express` mặc định 0, không tính lại giá hoặc ngày hẹn của dòng cũ. | Chạy migration trên bản sao DB cũ, kiểm đủ phiếu, giá, hạn và `express: false`. |
| 2. API và quy tắc giá | Giữ các route, tên trường hiện có, `PORT`, `DB_PATH` và `npm start`. Thêm `express` boolean, tính thêm 30% sau giảm giá. Phiếu gấp hẹn cùng ngày, phiếu thường sau hai ngày. | Kiểm 3 kg gấp 78.000 đ, 5 kg gấp 117.000 đ, sai kiểu trả 400 và dữ liệu cũ giữ nguyên. |
| 3. Giao diện | Thêm ô Giặt gấp, tính tạm ứng với đúng phụ phí và gắn nhãn GẤP trên thẻ. | Đối chiếu tạm tính, tiền đã lưu, nhãn và ngày hẹn trên Chrome. |

Bản sao có từ lần làm trước là DB **demo**, do gói tài nguyên không có DB thật của tiệm. Bản sao này giữ trong máy và bị Git bỏ qua. Cách quay lại ghi trong [tài liệu bàn giao](handover.md).
