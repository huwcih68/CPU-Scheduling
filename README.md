# OS Lab

Trang web React/TypeScript để học, mô phỏng và so sánh tám nhóm thuật toán lập lịch CPU. Chạy hoàn toàn trong trình duyệt, không cần tài khoản hoặc backend.

## Chạy

```bash
npm install
npm run dev
```

Mở URL do Vite in ra. Kiểm tra dự án bằng `npm run test`, `npm run typecheck`, `npm run lint`, `npm run build`. Node 20.19+ được khuyến nghị. `scripts/browser-smoke.cjs` kiểm tra giao diện bằng Playwright và cần một bản Playwright cùng trình duyệt Chromium/Edge cài sẵn; có thể đặt `PLAYWRIGHT_MODULE`, `BROWSER_PATH`, `APP_URL` khi chạy. Bảng nghiệm thu nằm trong `FUNCTIONALITY.md`.

## Sử dụng

Giao diện mới có hai workspace **CPU Scheduling** và **Page Replacement**, dùng chung các tab Tổng quan, Mô phỏng, So sánh, Thư viện và Luyện tập. Page Replacement giữ nguyên sáu engine FIFO, LRU, OPT, Clock, LFU, MFU và các chính sách tần suất. Nhấn một cột Page Frame Table để khôi phục đúng snapshot tại bước đó.

Motion tokens, spring presets, bộ đếm và disclosure dùng chung nằm ở `src/motion.tsx`; control tại `src/controls.tsx`; visual CPU tại `src/CpuScene.tsx`; visual bộ nhớ tại `src/MemoryScene.tsx`. `src/workspace.css` định nghĩa giao diện graphite/chàm và các điều chỉnh responsive. Các engine trong `src/engine` độc lập với animation.

Chạy `npm run test:browser` khi Vite đang phục vụ ứng dụng. Script cần Playwright; nếu cài ở ngoài project, đặt `PLAYWRIGHT_MODULE` trỏ đến module đó. Có thể đặt `BROWSER_PATH` trỏ tới Chrome/Chromium và `APP_URL` trỏ tới URL cần kiểm tra. Script đối chiếu snapshot cho 14 thuật toán, kiểm tra 10 màn hình, hai theme, sáu kích thước màn hình, tua liên tục, Pause và Sidebar. Ảnh kiểm tra nằm trong `artifacts/screens/` (đã được Git ignore).

Khi sửa dữ liệu CPU, bảng kết quả cũ được vô hiệu hóa. Gantt giữ lại bản trước với nhãn rõ ràng cho tới lần chạy tiếp theo, giúp chuyển đổi hình học liên tục mà không trình bày kết quả cũ như kết quả của dữ liệu mới.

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


## Kiểm thử UI và hiệu suất

CSS dùng chung đã được hợp nhất vào `src/workspace.css`; `src/style.css` đã được gỡ sau khi kiểm tra import. Biểu mẫu được tách thành `src/ProcessInputPanel.tsx`, Gantt thành `src/Gantt.tsx`, clock thành `src/useTimelinePlayback.ts`. Không thêm dependency ứng dụng.

Ngoài `npm run test:browser`, chạy `node scripts/acceptance.cjs` trên Vite dev để kiểm tra 24 bộ thuật toán/dữ liệu và 40 màn hình ở 1280×720, 1366×768, 1440×900, 1920×1080. Chạy `node scripts/performance-audit.cjs after` để tạo Chrome trace và thống kê React Profiler. Để đo bản production, chạy `npm run build`, phục vụ `vite preview --port 4173`, rồi đặt `APP_URL=http://127.0.0.1:4173/` và chạy `node scripts/performance-matrix.cjs`. Các script dùng Playwright/trình duyệt cài sẵn qua `PLAYWRIGHT_MODULE` và `BROWSER_PATH`; không cần thêm dependency runtime.
