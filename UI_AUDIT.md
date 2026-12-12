# OS Visualizer — audit giao diện

## Phạm vi và hướng chỉnh

Rà soát 10 trang thuộc CPU Scheduling và Page Replacement: tổng quan, mô phỏng, so sánh, thư viện, luyện tập. Đây là lượt tinh chỉnh giao diện đang có; giữ tên sản phẩm, font Be Vietnam Pro / JetBrains Mono, màu nhấn tím, bố cục, nội dung học tập và chức năng.

- Sản phẩm: công cụ học lập lịch CPU và thay thế trang
- Tính cách: chính xác, điềm tĩnh
- Bối cảnh: bàn thực hành hệ điều hành
- Điểm nhấn: Gantt và trạng thái trang nhớ; màu biểu diễn danh tính và trạng thái dữ liệu
- Chi tiết nhận diện: mã tiến trình và mốc thời gian bằng chữ số monospace

## Phát hiện và thay đổi

| Phát hiện | Vị trí | Thay đổi |
| --- | --- | --- |
| Nền, panel và border thiên xanh khiến chrome cạnh tranh với dữ liệu | `src/workspace.css`, neutral tokens | Chuyển sang graphite; giữ màu tiến trình, semantic hit/fault và accent hiện có |
| Khoảng cách 3/6/10px lẫn với nhịp 4px | Control groups, toolbar, module links, mode switch | Đưa các gap/padding này về 4/8/12px; giữ ngoại lệ hình học nhỏ phục vụ căn giữa |
| Sidebar rộng rãi quá mức cho hai mục | `.module-link`, `.sidebar-label` | Hàng 44px, gap 8px; nhãn sentence case |
| Nhiều nhãn phụ viết hoa và tracking | Sidebar, điều khiển CPU, tự kiểm tra, metric labels | Bỏ tracking dư và đổi nhãn thông thường sang sentence case; giữ acronym kỹ thuật |
| Icon thuật toán cỡ 25px trên ô màu 48px lặp ở mọi card | `App.tsx`, `AlgorithmIcons.tsx`, `.algorithm-icon` | Icon 18px / stroke 1.5 trong ô trung tính 40px |
| Icon và nhãn thuật toán bộ nhớ dính nhau | `.replacement-algorithms button` | Dùng inline-flex để gap 8px thực sự có hiệu lực |
| Thẻ bay vào tuần tự, nâng lên khi hover, icon xoay/nghiêng | CPU và memory algorithm lists; hover rules | Bỏ entrance lặp và dịch chuyển trang trí; giữ feedback màu, focus và animation giải thích mô phỏng |
| Sidebar animate grid columns, progress animate width | Shared workspace CSS | Bỏ animation thuộc tính layout; thao tác vẫn có hiệu lực tức thời |
| Weight 700 và font file không còn cần | Shared CSS/font imports | Giới hạn khai báo weight ở 400–600; bỏ hai import 700 |
| Footer lặp tên và mô tả CPU xuất hiện ở module memory | `App.tsx` footer | Rút tên còn OS Visualizer; mô tả footer theo module |

Không tìm thấy marketing claim, emoji, hero trang trí hoặc khối quảng cáo cần xóa. Không cắt các nguyên lý, công thức, bảng so sánh, công cụ nhập/xuất hay điều khiển mô phỏng: chúng đều có vai trò thực tế.

## Kiểm tra

- `npm test`: 80/80 bài kiểm thử qua
- `npm run build`, `npm run lint`: qua
- `scripts/browser-smoke.cjs`: qua — chạy, playback, sửa input, RR, xuất Gantt, so sánh, thư viện, luyện tập, theme, persistence
- `scripts/ui-layout-check.cjs`: qua — light/dark/system, 375–1920px, landscape, reduced motion, print, typography và disclosure
- `npm run test:browser`: qua — 8 thuật toán CPU, 6 thuật toán bộ nhớ, 10 trang, 375/768/1024/1280/1440/1920px, hai theme, không lỗi trình duyệt
- Review bởi agent thứ hai cùng model: mở đủ 10 trang, chạy CPU và bộ nhớ, kiểm tra 375px / landscape / 1920px; không lỗi trình duyệt hoặc tràn ngang. Phát hiện một lỗi gap icon đã sửa
- Kiểm tra motion ban đầu báo lỗi vì còn yêu cầu sidebar phải animate width; đã cập nhật yêu cầu thành thu/mở tức thời theo thay đổi có chủ đích

Ảnh trước: `artifacts/unslop-before.png`. Ảnh sau và các trạng thái: `artifacts/screens/`. Chi tiết review: `.100x/review/findings.md`.

Đây là bằng chứng kiểm thử hồi quy trên các tình huống nêu trên, không phải chứng minh hình thức cho thuật toán. Không thay đổi code trong `src/engine/`. Review dùng cùng model; không tuyên bố có đánh giá độc lập bằng model khác.

Áp dụng nhánh chỉnh sửa giao diện hiện có của 100x. Chưa chứng nhận hoàn tất pipeline prototype đầy đủ: `100x finish --check` từ chối do thiếu ba vòng polish có judge riêng và resolution matrix do công cụ 100x ký. Các kiểm tra hồi quy và ảnh giao diện ở trên được chạy bằng script của dự án. Các file trình bày được miễn property model; không tuyên bố đã formal-verify chúng.

Phương pháp audit dựa trên **unslop** của Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0.
