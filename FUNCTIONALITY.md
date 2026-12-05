# Bảng nghiệm thu chức năng

Kiểm tra ngày 05/12/2026 trên Vite, Chromium/Edge headless 1440×900 và 375×812.

| Chức năng | Trạng thái | Bằng chứng hoặc giới hạn |
|---|---|---|
| FCFS, SJF, SRTF, RR, Priority, MLQ, MLFQ, CFS | Hoạt động | 24 Vitest cases, gồm đáp án CT/WT tính độc lập, idle, preemption, aging, boost, overhead và 100 tiến trình. UI chạy cả 8 thuật toán. |
| Run Simulation, chỉnh input, validation | Hoạt động | Trình duyệt xác nhận kết quả chỉ xuất hiện sau Run; sửa dữ liệu xóa trace cũ. AT âm, PID trùng, quantum 0 hiển thị lỗi. |
| Thêm, xóa, nhân bản, random, reset, sample, import JSON/CSV, dán Excel | Hoạt động | Luồng Playwright thực hiện từng thao tác và kiểm tra số hàng/PID. JSON hỏng cấu trúc được chuẩn hóa trước khi dùng. |
| Playback, step, seek, restart, tốc độ, phím tắt | Hoạt động | Playwright kiểm tra tua đầu/cuối, bước lùi, scrubber và phím Home/End. Tốc độ chỉ điều khiển playhead. |
| Gantt và kết quả | Hoạt động | Playwright kiểm tra timeline idle, công thức khi bấm ô, export SVG/PNG. Các khối lấy từ trace engine. |
| Comparison và biểu đồ | Hoạt động | Chọn/bỏ/chọn tất cả 8 thuật toán, bảng và chart dùng cùng dữ liệu; highlight đồng hạng và nhận xét tính từ metrics. |
| Practice, What-if | Hoạt động | Kiểm tra CT/TAT/WT/RT cho PID được chọn và chuỗi PID các đoạn Gantt; What-if tính lại bằng engine. Chưa chấm start/end từng đoạn. |
| Theme, LocalStorage, scenario/history | Hoạt động | Playwright kiểm tra theme qua reload, lưu/nạp scenario và lịch sử. Trace đã chạy không tự khôi phục sau reload. |
| Responsive và console | Đã kiểm tra một phần | Không tràn ngang tại 375 px; không có page error/console error trong browser smoke. Chưa kiểm thử mọi kích cỡ tablet. |
| Báo cáo in A4 | Chưa xác minh trực quan | Nút Print gọi trình duyệt và có CSS in A4; phân trang còn phụ thuộc trình duyệt. |

Các sửa chữa trọng tâm: kết nối nút Run với scheduling engine, khóa trace cũ khi form thay đổi, sửa race khi nạp scenario, giữ quantum MLQ khi chia thời gian, tránh tính lại Comparison mỗi khung hình, chuẩn hóa dữ liệu lưu/import, bổ sung lỗi nhập tại ô, và bỏ lỗi favicon 404.

Giới hạn mô hình: CFS là phiên bản giáo dục theo weighted vruntime; MLQ time sharing là mô hình share theo lượt. Các tệp thuật toán hiện dùng lõi sự kiện chung. Không mô phỏng Linux kernel hiện đại, I/O burst hoặc đa lõi.
