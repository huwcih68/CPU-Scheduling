# Báo cáo UI/UX, animation và hiệu suất — OS Visualizer

Ngày kiểm tra: 05/12/2026.

Đã triển khai trực tiếp trên project hiện có. Đã đọc cả PNG, HTML và SVG trong `references/`, mở `OS Visualizer Dark Mode UI Board.png` bằng `view_image`, chạy website và đối chiếu ảnh chụp thực tế. Skill `ui-ux-pro-max` không được cài trong môi trường; đã dùng hướng dẫn `ui-ux` sẵn có và yêu cầu cụ thể của người dùng làm chuẩn.

## Thay đổi giao diện

| Khu vực | Thay đổi đã triển khai |
| --- | --- |
| Sidebar / Header | Cùng cấu trúc ở CPU và Page Replacement; menu/nav 16 px, sidebar 232/72 px, gutters chung, active indicator rõ ràng. |
| Tổng quan CPU | Grid bốn cột desktop; icon riêng cho tám thuật toán, vùng icon vuông, tên 22 px, mô tả hiện sẵn, nguyên lý mở rộng và CTA. |
| CPU Simulation | Bốn vùng Incoming → Ready Queue → CPU → Completed; card có PID, remaining/burst, progress, trạng thái và CT. Queue dài cuộn nội bộ. |
| So sánh / Gantt | Dữ liệu bảng 16 px; Gantt so sánh dùng chung time domain; segment và quantum boundary được giữ; timeline reveal/playhead dùng clock chung. |
| Thư viện | Chuyển thành danh sách có icon, tên lớn và mô tả; quy trình/ưu nhược điểm mở rộng khi cần; nút chạy mô phỏng riêng. |
| Page Replacement | Icon FIFO/LRU/OPT/Clock/LFU/MFU thống nhất; inputs, bảng, metric và các caption được tăng cỡ; giữ six engines và animation hiện có. |
| Design tokens | Nền charcoal/slate, indigo nhẹ, viền trung tính; bỏ việc dựa vào glow/gradient cho hierarchy; CSS tập trung tại `src/workspace.css`. |
| Typography | Be Vietnam Pro cho UI, JetBrains Mono cho dữ liệu. H1 34 px; card 20–24 px; button 15–16 px; inputs/data 16 px; PID 17–18 px; ticks 14 px; metric 32–36 px. |
| Layout / Footer | Nội dung căn trong không gian sau sidebar; spacing theo 4/8 px; giới hạn vùng bảng dài; footer nằm cuối nội dung/viewport. |

## Nguyên nhân lag đã tìm thấy và cách xử lý

1. **Root React state chạy theo RAF.** `App` gọi `setTime` mỗi frame, khiến editor, result table, log, Gantt và cây Motion cùng nhận render. Đã tách một RAF trong `useTimelinePlayback.ts`; clock liên tục là MotionValue, React chỉ nhận event crossings và thao tác điều khiển.
2. **Quét trace mỗi frame.** Snapshot trước đây được dựng theo mỗi cập nhật clock. Hiện chỉ dựng snapshot khi có sự kiện/thao tác; Scheduling Engine không chạy trong RAF. Timeline bao gồm cả arrival và sự kiện cùng timestamp.
3. **Motion/layout projection quá rộng.** Dòng input có layout animation dù không phải card mô phỏng; context/transition object được tạo lại. Đã bỏ projection trên dòng input, ổn định context, và tách `ProcessInputPanel`, result panel, metric panel khỏi nhịp clock.
4. **Card đổi parent.** Shared layout cũ vẫn tháo/gắn button khi PID chuyển vùng. `CpuScene.tsx` hiện giữ đúng một DOM button/PID; các vùng chỉ chứa slot. FLIP đọc geometry theo batch, native Web Animations di chuyển bằng transform. Pause/Resume điều khiển flight đang chạy; Stop/Instant/Reset hủy flight; reverse/seek phục hồi state từ trace.
5. **Gantt có animation width trên từng segment.** Đã tách `Gantt.tsx`, dùng native SVG và một elapsed clip/playhead. Không render các segment tương lai trong playback; comparison/trạng thái cuối giữ toàn bộ segment. Không gộp mất quantum/event boundaries.
6. **Paint và compositor là nút nghẽn riêng.** Chrome trace ở vòng trung gian ghi nhận khoảng 1,92 giây Paint trong cửa sổ 3 giây; một vòng khác có khoảng 1,30 giây Layerize. Đã cô lập vùng repaint liên tục, cắt render Gantt tương lai, cache phần tử remaining/progress, bỏ transform/layer cho card ngoài vùng nhìn thấy và dùng 2D transform cho vị trí tĩnh.
7. **Lỗi số thực tại completion.** Một ca MLQ cho thấy PID có thể vừa là Running vừa nằm trong Completed ở ranh giới số thực. Đã sửa phân loại `snapshotAt`; không thay đổi scheduling decisions, segments hay metrics.

Luồng admitted trực tiếp vào CPU tại cùng timestamp có waypoint Ready Queue. Flight bị giới hạn theo sự kiện tiếp theo để tránh animation cũ kéo dài qua quantum mới. Ở 8×/Instant/reduced motion, movement trung gian được bỏ qua nhưng snapshot vẫn lấy từ toàn bộ trace.

## Kết quả đo thực tế

Baseline dev, 50 tiến trình / RR q=0,5 / cửa sổ 3 giây: 9 frame, tổng thời gian React render khoảng 3.219 ms, nhiều long task trên 700 ms. Một lượt dev sau refactor clock ghi nhận tổng React khoảng 1.164 ms. Đây là phép đo có React Profiler; không so FPS dev trực tiếp với FPS production.

Ma trận production cuối cùng dùng Chromium headless, viewport 1440×900, warm-up 500 ms rồi lấy mẫu khoảng 1,5 giây mỗi ca. Chạy SRTF, Priority preemptive, RR q=0,25, MLQ, MLFQ, CFS, với mỗi mức dữ liệu dưới đây:

| Tiến trình | Khoảng FPS của sáu thuật toán | Frame p95 cao nhất | Long task >50 ms |
| --- | ---: | ---: | ---: |
| 5 | 60,3–60,8 | 16,9 ms | 0 |
| 10 | 58,8–60,7 | 17,0 ms | 0 |
| 20 | 51,9–60,5 | 49,9 ms | 0 |
| 50 | 47,4–58,1 | 49,8 ms | 0 |

Ca nặng nhất còn lại là RR 50 tiến trình, q=0,25: khoảng **47,4 FPS**. Các thuật toán khác với 50 tiến trình đạt khoảng 54–58 FPS. Không tuyên bố đã đạt 60 FPS cho mọi trường hợp. Bản dev có Profiler vẫn chậm hơn production đáng kể. Các mẫu ngắn này chưa thay thế đo thiết bị thật hoặc soak test kéo dài.

Dữ liệu/trace tái kiểm tra:

- `artifacts/performance/before.json`, `before-trace.json`: baseline dev.
- `artifacts/performance/after.json`, `after-trace.json`: lượt kiểm tra dev sau refactor.
- `artifacts/performance/production-trace.json`: trace của vòng phân tích paint, trước lần bỏ layer ẩn cuối cùng.
- `artifacts/performance/matrix.json`: ma trận production cuối 24 ca; dùng bảng này cho kết luận FPS.
- `artifacts/performance/matrix-before-paint.json`: ma trận trước bước xử lý paint/layer.

## Kiểm thử

- `npm run test`: **80/80 tests pass**, gồm 34 kiểm thử playback mới: phân vùng PID không trùng/không mất, conservation của burst/vruntime, seeks và event cursor.
- `npm run typecheck`, `npm run lint`, `npm run build`: **pass**.
- `node scripts/smoke.mjs`: pass ví dụ tính tay, overhead, idle, boost và randomized invariants trên tám thuật toán.
- `node scripts/browser-smoke.cjs`: pass Run/Edit/Playback/RR/Export/Compare/Library/Practice/Theme/Persistence.
- `node scripts/ui-layout-check.cjs`: pass dark/light/system, 375–1920 px, landscape, reduced motion, typography và print checks.
- `npm run test:browser`: pass **8 CPU + 6 memory algorithms**, 10 views, hai theme và sáu bề rộng; không browser error.
- `node scripts/acceptance.cjs`: pass **24 tổ hợp dữ liệu/thuật toán, 120 seeks**, kiểm tra DOM card giữ nguyên, remaining, Incoming/Ready/CPU/Completed; Pause/Resume/Stop/Instant; 40 ảnh ở **1280×720, 1366×768, 1440×900, 1920×1080**.
- Sau tối ưu paint/layer, đã chạy lại bộ browser và kiểm tra motion thật; ảnh thư viện/tổng quan cuối được chụp bổ sung.

Ảnh: `artifacts/screens/acceptance/`, `artifacts/screens/final/` và `artifacts/screens/`. Đã mở và so ảnh các màn tổng quan, mô phỏng, so sánh, thư viện và Page Replacement với board. Artifacts được git-ignore.

## Dọn source và dependency

- **Gỡ `src/style.css`** sau khi hợp nhất quy tắc, font và print styles vào `src/workspace.css`, cập nhật import thực tế.
- Loại **681 khai báo CSS bị ghi đè cùng selector/context**; loại thêm **21 selector thuộc 12 class không còn được tham chiếu**, gồm `completed-card`, `state-badges`, `section-heading`, `stats-row`, `clock-pointer` và các selector caption/control dư thừa. Giữ class được tạo động như `icon-${algorithm}`.
- Loại export `Checkmark` không còn dùng và các import dư; source `src/` không có debug console.log.
- Font build chỉ giữ Latin/Vietnamese cho các weight đang dùng, loại glyph subset không dùng khỏi bundle. CSS production từ khoảng **129,62 kB xuống 101,65 kB** ở các lượt build trong đợt kiểm tra.
- Tách Gantt/editor/clock/event cursor thành module hợp lý. Motion durations xuất từ `src/motion.tsx` và được cài vào CSS variables trong `src/main.tsx`.
- **Không có dependency ứng dụng dư thừa được chứng minh để gỡ**: cả bảy dependency hiện tại vẫn được dùng. Không thêm application dependency. Playwright dùng bản cài sẵn; Prettier chạy qua npm exec.
- Giữ các module thuật toán xuất public, test, reference assets và sáu npm scripts hiện có. Các script kiểm thử cũ được sửa selector để tiếp tục chạy; bổ sung script acceptance và performance có mục đích kiểm chứng cụ thể.

## File chính để bảo trì

- `src/useTimelinePlayback.ts`, `src/engine/playback.ts`: clock và event cursor.
- `src/CpuScene.tsx`: persistent cards, FLIP, pause/cancel và live remaining/progress.
- `src/Gantt.tsx`: segment geometry, reveal, playhead, zoom và export.
- `src/ProcessInputPanel.tsx`: editor độc lập với clock.
- `src/AlgorithmIcons.tsx`, `src/MemoryLearning.tsx`, `src/PageReplacement.tsx`: icon và memory UI.
- `src/workspace.css`, `src/motion.tsx`, `DESIGN.md`, `MOTION.md`: visual/motion conventions.

Giới hạn còn lại: RR với 20–50 tiến trình/quantum rất nhỏ vẫn có dropped frames trên môi trường đo; chưa xác nhận 60 FPS trên mọi phần cứng. Độ chính xác thuật toán, tua ngược, thao tác điều khiển và danh tính PID đã được kiểm tra độc lập với tốc độ vẽ.
