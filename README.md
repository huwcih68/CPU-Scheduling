# CPU Scheduling Visualizer – Interactive OS Lab

Trang web React/TypeScript để học, mô phỏng và so sánh tám nhóm thuật toán lập lịch CPU. Chạy hoàn toàn trong trình duyệt, không cần tài khoản hoặc backend.

## Chạy

```bash
npm install
npm run dev
```

Mở URL do Vite in ra. Kiểm tra dự án bằng `npm run test`, `npm run typecheck`, `npm run lint`, `npm run build`. Node 20.19+ được khuyến nghị. `scripts/browser-smoke.cjs` kiểm tra giao diện bằng Playwright và cần một bản Playwright cùng trình duyệt Chromium/Edge cài sẵn; có thể đặt `PLAYWRIGHT_MODULE`, `BROWSER_PATH`, `APP_URL` khi chạy. Bảng nghiệm thu nằm trong `FUNCTIONALITY.md`.

## Sử dụng

1. Chọn **Mô phỏng** và nhập PID, AT, BT cùng các trường đặc thù. Dùng nút Thêm, Nhân bản, Xóa, Mẫu, Ngẫu nhiên, Import hoặc dán bảng Excel.
2. Chọn thuật toán và tham số, gồm quantum, ưu tiên, aging, cấu hình hàng đợi, boost, latency và overhead.
3. Nhấn **Run Simulation** để tính trace từ dữ liệu đang nhập. Sau đó dùng Play/Pause, Step, tua timeline hoặc Instant. Gantt, CPU, ready queue và log đều lấy từ trace đó. Sửa dữ liệu hoặc cấu hình sẽ xóa kết quả cũ; cần nhấn Run lại.
4. Nhấn một đoạn Gantt hoặc thẻ tiến trình để làm nổi bật PID. Nhấn ô kết quả để xem công thức.
5. Chọn **So sánh** để xem cùng bộ dữ liệu trên nhiều thuật toán. Bảng đánh dấu đồng hạng cho giá trị tốt nhất.
6. Chọn **Luyện tập** để nạp tình huống, dùng What-if Analysis, tự kiểm tra CT, TAT, WT, RT cho từng tiến trình và chuỗi PID trên Gantt. Các phím Space, ←, →, Home và End điều khiển playback khi con trỏ không ở trong biểu mẫu.

Import CSV có cột `pid,arrival,burst,priority,queue,nice,color`; JSON là mảng tiến trình hoặc `{ "processes": [...], "config": {...} }`. Dữ liệu gần nhất, cấu hình và scenario đã lưu nằm trong LocalStorage. Export JSON/CSV, Gantt SVG/PNG và in báo cáo từ trình duyệt.

## Mô hình tính toán

Một CPU lõi đơn, một CPU burst mỗi tiến trình, không có I/O. Mốc quan sát bắt đầu tại `t = 0`. Các chỉ số dùng giá trị gốc chưa làm tròn:

- `TAT = CT − AT`
- `WT = TAT − BT`
- `RT = First Start − AT`
- `Utilization = Useful CPU Busy / Elapsed × 100%`
- `Throughput = Completed Processes / Elapsed`

CPU idle và context switch overhead đều nằm trên timeline. Overhead tăng elapsed và waiting nhưng không được tính vào useful busy. Context switch được đếm khi PID thực thi kế tiếp khác PID trước đó; chuyển từ trạng thái idle sang chạy không tính switch.

Khi hòa, thứ tự mặc định là arrival rồi thứ tự nhập. SRTF và Priority preemptive giữ tiến trình hiện tại nếu điểm ưu tiên bằng nhau; có thể đổi sang quy tắc arrival trong cấu hình. RR mặc định đưa tiến trình mới đến đúng ranh giới quantum vào hàng đợi trước tiến trình vừa hết quantum; có thể đảo quy tắc. MLQ có fixed priority hoặc time sharing; mỗi hàng đợi có FCFS/SJF/RR/Priority. MLFQ bắt đầu ở Q1, hạ cấp sau khi tiêu hết quota, giữ quota còn lại khi bị ngắt bởi tầng cao và có boost tùy chọn. CFS dùng trọng số giáo dục `1024 / 1.25^nice`, chọn vruntime nhỏ nhất và phân bổ lát chạy theo tỷ lệ trọng số với target latency và minimum granularity. Đây là **mô hình đơn giản hóa**, không phải bản sao chính xác của Linux Scheduler hiện đại.

## Cấu trúc

- `src/engine`: thuật toán, validation, metrics, event log, snapshots, Gantt invariants.
- `src/App.tsx`: presentation, nhập liệu, playback, comparison, library và practice.
- `src/data.ts`: dữ liệu mẫu, tình huống và nội dung học tập.
- `DESIGN.md`, `MOTION.md`: design system và quy ước chuyển động.

## Nguồn tham khảo và giấy phép

Ý tưởng so sánh nhiều thuật toán trên cùng bộ dữ liệu được tham khảo từ [thanhsu263/cpu-scheduling-compare](https://github.com/thanhsu263/cpu-scheduling-compare). Repository đó hiển thị HTML/CSS/JavaScript và các thuật toán FCFS, SJF, RR, Priority, MLQ. Không thấy tệp LICENSE tại thời điểm kiểm tra; dự án này không sao chép mã nguồn hoặc giao diện của repository tham khảo.

## Giới hạn hiện tại

- CFS dùng mảng sắp xếp và weighted vruntime; không mô phỏng red-black tree, load balancing hoặc chi tiết Linux hiện đại.
- MLQ time sharing là mô hình phân bổ share theo lượt mô phỏng, không nhằm mô phỏng kernel cụ thể.
- Bài tập chấm CT/TAT/WT/RT và thứ tự các đoạn CPU; chưa chấm thời điểm bắt đầu/kết thúc do người học tự nhập cho từng đoạn.
- Tám tệp thuật toán cung cấp API riêng nhưng hiện dùng một lõi mô phỏng chung để giữ quy tắc sự kiện và overhead nhất quán.
- Tính năng in dùng CSS A4 của trình duyệt; cách phân trang có thể khác nhau giữa các trình duyệt.
