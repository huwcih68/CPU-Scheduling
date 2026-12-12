GATE: OPEN 26 (rounds used up)

# OS Visualizer — poster kỹ thuật

## Cập nhật theo yêu cầu font có chân và neon

### Màu riêng cho thuật toán và tiến trình CPU

- Mỗi thuật toán CPU có một màu cố định theo mã thuật toán: FCFS cyan, SJF cam, SRTF hồng, RR lime, Priority vàng, MLQ lam, MLFQ mint, CFS coral. Sáu thuật toán bộ nhớ cũng có sáu màu riêng. Đầu thẻ dùng nguyên màu, thân thẻ dùng tint tương ứng; không lặp bốn màu theo vị trí nữa
- Thẻ P dùng nguyên màu tiến trình làm nền xuyên suốt Incoming → Ready Queue → CPU → Completed. CPU đang chạy có nền xanh mực và border theo P; PID, trạng thái và completion check vẫn phân biệt được ngoài màu
- Chữ trên P tính theo luminance màu người dùng, chọn ink sáng/tối đủ tương phản. Progress dùng màu ink đối lập; selected/focus có outline riêng
- Kiểm tra: build/lint qua; full browser suite qua với 8 CPU algorithms, 6 memory algorithms, 10 views, 6 widths, 2 themes. Kiểm tra riêng xác nhận 8/6 màu thẻ khác nhau; màu P đen/trắng tự chọn ink đúng; mobile không tràn ngang. Ảnh tại `artifacts/identity/`

- Lora 400/500 được đóng gói cục bộ, gồm Latin và tiếng Việt: dùng cho tiêu đề, tên thuật toán và nội dung đọc. Controls giữ Be Vietnam Pro, các số liệu giữ mono
- Bổ sung lime neon, cyan, cam, hồng, vàng và lục vào palette tiến trình mặc định và trang nhớ. Nút chạy dùng lime với chữ mực; dark mode có quầng sáng nhẹ, tĩnh. Các thẻ và biểu đồ phối màu luân phiên, light mode dùng màu chữ đậm tương ứng để giữ tương phản
- Không ghi đè màu người dùng đã lưu. Build, lint, browser smoke và UI layout đều qua; xác nhận font Lora đã tải trong browser, hai theme và mobile không tràn ngang
- Ảnh cập nhật: `artifacts/neon/dark.png`, `light.png`, `algorithms.png`, `mobile.png`

## Hướng thiết kế

Software: ứng dụng thực hành hệ điều hành, không phải landing page bán phần mềm.

Theo yêu cầu mới: cam đất / xanh lam, giấy ngà / xanh mực; tương phản nóng–lạnh và sáng–tối. Giữ Be Vietnam Pro cho tiếng Việt và JetBrains Mono cho số liệu. Palette theo brief, không chọn ngẫu nhiên. Không thêm ảnh stock, shader, hero marketing hoặc animation lặp vào luồng thực hành.

- Sản phẩm: mô phỏng lập lịch CPU và thay thế trang cho người học hệ điều hành
- Tính cách: rõ nét, kỹ thuật, có nhịp như bản in
- Bối cảnh: poster sơ đồ trong phòng thực hành
- Điểm nhấn: vùng mô phỏng tương phản với nền; danh tính tiến trình nhất quán từ input đến Gantt
- Chi tiết nhận diện: chỉ mục 01 / CPU và 02 / Memory, đường kẻ mảnh và mốc thời gian monospace

## Các thay đổi

1. **Spacing:** grid 4px; nhóm nhập liệu, toolbar và điều khiển có khoảng cách thống nhất. Sidebar 224px, topbar 64px; cột input 360px, màn lớn 392px; nội dung còn lại dành cho mô phỏng
2. **Màu:** dark nền xanh mực / instrument giấy ngà; light nền giấy / instrument xanh đậm. Cam đào dùng cho thao tác chạy; xanh lam cho trạng thái chọn và điều hướng. Các surface tương phản có bộ token riêng để chữ, border và entity không kế thừa nhầm màu
3. **Icon:** giữ Lucide đồng nhất, nhãn chọn thuật toán có gap rõ. Favicon và dấu hiệu thương hiệu đổi sang cam–mực
4. **Copy:** giữ tên và nội dung học tập, thêm chỉ mục mô-đun; không thêm marketing claim hoặc số liệu giả
5. **Type:** tiêu đề desktop 44–52px, mobile 34px; weight 500, không cần dồn độ đậm. Metric 28–32px, tabular/monospace
6. **Layout:** desktop giữ input và mô phỏng cạnh nhau; card thuật toán hai cột ở desktop vừa, bốn cột màn lớn, một cột mobile. Detail result/log tỷ lệ 1.5:1. Trên mobile thấy đủ năm mục điều hướng; các nút tua CPU có lưới rõ, không để reset rơi một mình
7. **Details:** controls radius 4px, panels 6px; header/panel ít cao hơn, đường phân cách rõ. Input giữ native select, nhãn, focus và chức năng cũ
8. **Visuals:** nội dung mô phỏng là hình ảnh chính. Palette tiến trình mặc định đổi sang cam–lam–vàng–lục; dữ liệu/màu tự lưu của người dùng không bị ghi đè. Bộ nhớ và Gantt giữ màu có ý nghĩa
9. **Motion:** giữ animation diễn giải CPU/page replacement, trạng thái và phản hồi thao tác. Không thêm chuyển động trang trí hoặc scroll effect

File chính: `src/poster.css`, được import sau layout nền hiện có. Các thay đổi ở file TSX chỉ thuộc trình bày, nhãn và palette; không thay code thuật toán trong `src/engine/`.

Vite được cấu hình bỏ qua thư mục hồ sơ browser của các công cụ thiết kế: trước đó watcher trên Windows bị khóa file Cookies và làm server dừng. Không sửa script của skill.

## Bằng chứng kiểm tra

- `npm run build`, `npm run lint`: qua
- `npm test`: 80/80 tests qua
- `node scripts/browser-smoke.cjs`: qua — chạy, playback, sửa input, RR, Gantt export, so sánh, thư viện, luyện tập, theme, persistence
- `npm run test:browser`: qua — 8 thuật toán CPU, 6 thuật toán bộ nhớ, 10 view, 375/768/1024/1280/1440/1920px, hai theme, không browser error
- `node scripts/ui-layout-check.cjs`: qua — light/dark/system, landscape, typography, disclosure và print
- Ảnh bằng script `shoot.mjs` của design-taste-frontend: `artifacts/poster/desktop-dark.png`, `desktop-light.png`, `mobile-dark.png`
- Ảnh trạng thái đang chạy ở `artifacts/screens/`, gồm cả CPU và bộ nhớ

Không thực hiện chứng nhận screen reader hoặc đo perf riêng. Không có ảnh cần cung cấp, ảnh stand-in, domain, form gửi liên hệ, tên mới hay dữ kiện được tự đặt. Tất cả điều khiển và giải thích dưới sơ đồ được giữ vì là chức năng học tập.

## Giới hạn của gate

Gate của design-taste-frontend được chạy nguyên bản trên ứng dụng. Các yêu cầu về hero một màn hình, hai CTA, một section mỗi màn hình, .wrap toàn trang và animation marketing không phù hợp với workspace tương tác có sidebar, bảng nhập liệu và nhiều nút chức năng. Không xóa hay giấu chúng để đạt điểm. Lỗi menu mobile và focus được sửa; các cảnh báo còn lại được ghi nguyên văn bên dưới. Không tuyên bố gate PASS khi còn cảnh báo.

Không dùng waiver hàng loạt để bỏ qua gate. Copy tiếng Việt và label kỹ thuật hiện có được giữ; các input trong bảng có header cột và accessible name riêng, không lặp label trên từng ô như form marketing.

Phương pháp unslop: Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0. Áp dụng cùng `design-taste-frontend` theo brief về màu poster và tính chất ứng dụng hiện có.


## Gate output (unmodified)

```text
gate: checking http://localhost:5173/ (software); this takes a few minutes on a CPU Chrome
gate: rounds used up; 26 FAIL open
  FAIL no-visual        main#main > div "Mô phỏng CPU"  [1440, 390]
       no picture, effect or mock in this section; a feature section needs a visual
       fix: give the section a visual: a UI fragment on a ground, real icons, or a photograph that fits
  FAIL button-styles    (one screen)  [1440, 390]
       5 button styles on one screen: soft, fill #25343e, outline #3a4b56 ("Fit"); soft, fill #f1ecdf ("CPU Scheduling"); soft, outline #3c5260 ("Collapse"); square, fill #8ac6e5 ("Mô phỏng"); soft, fill #f0986a, outline #f0986
       fix: one primary and one secondary button: one shape, one height per size, one label size
  FAIL copy-actions     div.workspace > aside.panel.input-panel > div.input-actions:nth-of-type(3) > button:nth-of  [1440, 390]
       8 actions in the hero ("Run Simulation", "Thêm", "Ngẫu nhiên", "Mẫu", "Lưu scenario", "−", "+", "Fit"); at most 2
       fix: few actions, one wording: at most 2 in the hero, the main action word for word in nav, hero and close
  FAIL field-label      tr:nth-of-type(1) > td:nth-of-type(1) > span.pid-cell > input:nth-of-type(1)  [1440]
       a input[type=color] without a label you can see: only an aria-label names it
       fix: put a <label for> with the field's name above it (references/system.md, Forms); a placeholder is no label
  FAIL field-label      tr:nth-of-type(1) > td:nth-of-type(1) > span.pid-cell > input:nth-of-type(2)  [1440]
       a input[type=text] without a label you can see: only an aria-label names it
       fix: put a <label for> with the field's name above it (references/system.md, Forms); a placeholder is no label
  FAIL field-label      tbody > tr:nth-of-type(1) > td:nth-of-type(2) > input  [1440]
       a input[type=number] without a label you can see: only an aria-label names it
       fix: put a <label for> with the field's name above it (references/system.md, Forms); a placeholder is no label
  FAIL field-label      tbody > tr:nth-of-type(1) > td:nth-of-type(3) > input  [1440]
       a input[type=number] without a label you can see: only an aria-label names it
       fix: put a <label for> with the field's name above it (references/system.md, Forms); a placeholder is no label
  FAIL field-label      tr:nth-of-type(2) > td:nth-of-type(1) > span.pid-cell > input:nth-of-type(1)  [1440]
       a input[type=color] without a label you can see: only an aria-label names it
       fix: put a <label for> with the field's name above it (references/system.md, Forms); a placeholder is no label
  FAIL field-label      tr:nth-of-type(2) > td:nth-of-type(1) > span.pid-cell > input:nth-of-type(2)  [1440]
       a input[type=text] without a label you can see: only an aria-label names it
       fix: put a <label for> with the field's name above it (references/system.md, Forms); a placeholder is no label
  FAIL moment-none      (the page)  [1440]
       a software page (--type) deals no moment: every kind carries one, two on a long page (moments.md)
       fix: deal one (moments.mjs pick --page software) and mount it in its own section
  FAIL hero-screen      main#main > div "01 / CPU SchedulingMô phỏng CPUSRTF · 4 "  [1440]
       the hero ends at 1336px on a 900px screen, 436px below the fold: it ends at the fold, 1px either way (SR-1)
       fix: make the hero exactly one screen (height: 100svh, its content fitted inside), never taller or shorter
  FAIL section-height   div#root > div.app.app-shell > div.app-content > footer "OS VisualizerSingle core · one CP  [1440]
       the section is 60px tall (0.1 screens), 840px short of one screen (900px): every section after the hero is one screen or two, 2px either way (SR-2)
       fix: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit
  FAIL section-height   main#main > div "01 / CPU SchedulingMô phỏng CPUSRTF · 4 "  [1440]
       the section starts at 64px, 64px below the screen grid (0 x 900px): sections start on whole screens (SR-2)
       fix: make every section above it exactly one or two screens tall, so this one starts on a whole screen
  FAIL one-section      div#root > div.app.app-shell > div.app-content > footer "OS VisualizerSingle core · one CP  [1440]
       the screen at scroll 528px (the top of section 2) shows 60px of section 2 beside section 1: a screen shows one section (another may peek 8px, 24px WARN) (SR-4)
       fix: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks
  FAIL one-section      main#main > div "01 / CPU SchedulingMô phỏng CPUSRTF · 4 "  [1440]
       a <div> sits directly in <main>: every part of <main> is a <section> (SR-4)
       fix: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one
  FAIL one-heading      aside.panel.input-panel > div.panel-heading > div > h2 "Tiến trình"  [1440]
       the hero holds an h2 (3): its heading is the h1, and an h2 opens the next section (SR-5)
       fix: give each section one h2, first in its .wrap, and the hero only its h1
  FAIL container-edges  main#main > div "01 / CPU SchedulingMô phỏng CPUSRTF · 4 "  [1440]
       the content of section 1 runs 256px from the left and 36px from the right (read from its outermost blocks: no .wrap): 256 and 36px are not one margin; the margin is 64-120px at 1440px (one container, equal margins, 2px e
       fix: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone
  FAIL container-edges  div#root > div.app.app-shell > div.app-content > footer "OS VisualizerSingle core · one CP  [1440]
       the content of section 2 runs 256px from the left and 36px from the right (read from its outermost blocks: no .wrap): 256 and 36px are not one margin; the margin is 64-120px at 1440px (one container, equal margins, 2px e
       fix: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone
  FAIL container-edges  div#root > div.app.app-shell > div.app-content > header.topbar "OS LABOPERATING SYSTEM LAB  [1440]
       the nav's content runs 256px from the left and 41px from the right (read from its outermost blocks: no .wrap): 256 and 41px are not one margin; the margin is 64-120px at 1440px (one container, equal margins, 2px either w
       fix: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone
  FAIL container-edges  div#root "Skip to contentOS VisualizerOperating Sy"  [1440]
       a <div> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (SR-6)
       fix: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing
  FAIL container-edges  div.main-column > section.panel.gantt-panel > div.gantt-empty > p "Chạy mô phỏng để xem ti  [1440]
       1 text block starts on a left line at x 911, 655px from the container's left: text starts on the container's left, or on one split line (x 744, 842, 940) (SR-6)
       fix: start the text on the container's left, or on the one split line every split shares
  FAIL container-edges  div.main-column > section.panel.live-panel > div.cpu-empty > span "Chọn thuật toán và chạy  [1440]
       1 text block starts on a left line at x 900, 644px from the container's left: text starts on the container's left, or on one split line (x 744, 842, 940) (and 6 more like it: x 835, x 661, "CPU Core t = 0") (SR-6)
       fix: start the text on the container's left, or on the one split line every split shares
  FAIL split-pair       main#main > div > div.page-title.simulator-title "01 / CPU SchedulingMô phỏng CPUSRTF · 4   [1440]
       the two columns of the split start 33px apart at the top (centred on each other): a split's columns are top-aligned, 8px either way (SR-8)
       fix: top-align both columns of the split (align-items: start)
  FAIL split-pair       main#main > div > div.workspace "Tiến trìnhThuật toánFCFSSJFSRTFRound Rob"  [1440]
       the split's left column starts with a picture or a box, not text: text left, the visual right, on every split (SR-8)
       fix: put the text in the left column and the visual in the right, on every split
  FAIL button-styles    (the page)  [390]
       4 button styles on the page: soft, fill #f1ecdf x1 ("CPU Scheduling"); square, fill #8ac6e5 x1 ("Mô phỏng"); soft, fill #f0986a, outline #f0986a x1 ("Run Simulation"); soft, fill #25343e, outline #3a4b56 x5 ("Thêm")
       fix: one primary and one secondary button: one shape, one height per size, one label size
  FAIL container        page  [1440, 390]
       no .wrap
       fix: put the content in one .wrap
  29 WARN (not blocking), first: fold-card main#main > div > div.workspace > aside.; fold-cut div.workspace > aside.panel.input-panel ; pinned div#root > div.app.app-shell > aside.mod; button-styles (the page); copy-buttons div#root > div.app.app-shell > aside.mod
Stop fixing: put these open FAILs and the waivers in your report, then finish.
GATE: OPEN 26 (rounds used up)

```
