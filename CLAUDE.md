# DyNAMic — to-do & nhắc việc cá nhân

> 🌌 **Vũ trụ NN (2026-12-07):** app này sẽ nối với NomNam / NNgize / NAMONEY / DyNAMic qua Supabase chung. Sơ đồ, quy tắc ("mỗi app chỉ ghi bảng mình, chỉ đọc bảng app khác") và thứ tự làm: `D:\AI Work\VU_TRU.md`. Đọc trước khi làm việc liên quan app khác.

> File này vừa là **bảng theo dõi dự án** (mục tiêu, các bước, tiến độ), vừa là **hướng dẫn cho Claude** khi làm việc trong folder này.
> Mỗi khi xong một bước: đánh dấu `[x]`, ghi ngày vào **Nhật ký** ở cuối file.

---

## 🎯 Mục tiêu

**DyNAMic** là app nhắc việc cá nhân, dùng một mình, cho cả **công việc** lẫn **việc ngoài công việc**:
- Ghi nhanh việc cần làm, đặt **deadline**, chia nhỏ thành subtask, theo dõi **tiến độ** (%).
- **Nhắc đúng giờ trên iPhone** (thông báo đẩy + Telegram), kể cả khi không mở app.
- Nhìn việc theo nhiều cách: danh sách, Kanban, ma trận Eisenhower (khẩn cấp × quan trọng), lịch.
- Theo dõi **thói quen** (habit) theo chuỗi ngày (streak).
- Thấy việc ngay **trên lịch iPhone / Google Calendar** và trên **widget màn hình chính**.

**Ràng buộc:**
- Web app (PWA) host trên **GitHub Pages**, database **Supabase**.
- Dùng **chung project Supabase và chung tài khoản** (tên + PIN 6 số) với NAMONEY (Web app1) và NomNam (Web app2).
- Điện thoại chính: **iPhone**. App cài bằng Safari → "Thêm vào MH chính".
- **Dùng nhiều nhất trên máy tính (web)** (người dùng nói 2026-11-15) → ưu tiên giao diện máy tính; chỉnh riêng cho iPhone (vùng chạm 44px…) để sau.

---

## ▶️ Đang ở đâu & bước tiếp theo (cập nhật 2026-12-12)

**Mới nhất (2026-12-12):** nút 🎤 nói để thêm việc (đã push, chạy tốt trên iPhone). **Tiêu điểm hôm nay** code xong (xem Phase 2 mới), cần 👤 chạy SQL `focus_on`. Bước tiếp: widget Scriptable (mockup trước).

**Trước đó (2026-11-15, đã push):** **Tab "Sắp tới" đổi tên thành "Lịch"** (đường dẫn vẫn `/upcoming`): máy tính = lưới tháng to có chữ trong ô + cột phải là ngày đang chọn; thêm **lịch định kì** (theo thứ / hằng tháng, Đã làm · Bỏ qua · đổi giờ 1 buổi, tỷ lệ tháng, màu đất nung `--rt`) và **sự kiện** (sinh nhật / kỉ niệm, dương lịch, tính tuổi, báo trước ở Hôm nay); trang **Lịch cố định** `/schedule`; khối định kì trên lịch giờ Hôm nay (kéo để đổi giờ buổi hôm nay). SQL lịch định kì + `dyn_events` đã chạy (2026-11-15). Trước đó: Hôm nay trên máy tính = Danh sách/Ma trận + lịch giờ 2 cột; bỏ Ưu tiên, "Việc nặng", gắn việc vào project, chia Công việc/Cá nhân, chọn màu project. Việc còn mở: sửa theo audit (Phase 1.5), Phase 2 nhắc việc (có thể nhắc cả định kì + sự kiện qua Telegram). Phần dưới đây là ghi chú cũ (2026-10-17).

### (ghi chú cũ)

**Trạng thái:** **giao diện mới (Phase 1.5) đã code xong và chạy được** (Fraunces + Inter, nâu+teal sáng / 2 màu teal tối, thanh dưới, bảng trượt). Dữ liệu vẫn trên Supabase thật (bảng `dyn_*`); `npm run demo` xem được không cần đăng nhập. **Chưa thử với tài khoản thật và chưa thử trên iPhone** (chỉ kiểm tra bằng chế độ demo + trình duyệt giả lập iPhone). Chưa push, chưa có repo GitHub.

**Việc tiếp theo (theo thứ tự):**
1. 👤 **Bạn thử app thật:** `npm run dev` (http://localhost:5190), đăng nhập bằng tên + PIN, dùng vài ngày, ghi lại chỗ bất tiện (sai chỗ nào, bấm khó chỗ nào, thiếu gì) rồi báo Claude chỉnh. Nên thử cả vuốt trên điện thoại thật (qua `npm run dev -- --host` hoặc sau khi deploy).
2. 👤 Tạo repo GitHub + bật Pages (Source: GitHub Actions) rồi bảo Claude push; cài app lên iPhone (Safari → Chia sẻ → Thêm vào MH chính). Cần có app trên iPhone trước khi làm thông báo đẩy.
3. 🤖 **Phase 2 — Nhắc việc** (xem checklist bên dưới). Cần bạn tạo bot Telegram qua @BotFather và (có thể) cấp quyền deploy Edge Function trên Supabase.
4. Việc nhỏ còn lại của giao diện: bộ màu project (tím `#a855f7`, xanh lá `#22c55e` vẫn tươi, bạn bảo "chưa cần"); logo thật; nhập tiếng Việt tự nhiên, việc lặp lại (Phase 2).

**Việc bạn làm song song (không chặn nhau):** đăng nhập thử bằng tài khoản thật (`npm run dev`), tạo bot Telegram qua @BotFather (cho Phase 2).

**Khi mở session mới:** đọc mục này, rồi `design/mockup-final.html` (nguồn sự thật cho giao diện) và plan `C:\Users\PC\.claude\plans\okay-t-i-mu-n-l-m-rippling-taco.md` (chi tiết kỹ thuật; lưu ý plan còn ghi navy/Source Serif, **đã được thay bằng nâu+teal / Fraunces** như bảng "Quyết định đã chốt" bên dưới).

---

## 🗺️ Lộ trình & tiến độ

Ký hiệu: `[x]` xong · `[ ]` chưa làm · 👤 = việc **bạn** tự làm (Claude không làm thay được).

### Phase 0 — Setup ✅
- [x] Research các app to-do (Todoist, TickTick, Things 3, Vikunja, Super Productivity) → chọn tính năng
- [x] Dựng dự án Vite + React + TypeScript + Tailwind + PWA
- [x] Thiết kế database (bảng `dyn_*`, có sẵn chỗ cho mọi phase) + bảo mật RLS
- [x] Đăng nhập tên + PIN dùng chung với 2 app kia
- [x] Workflow tự deploy lên GitHub Pages
- [x] 👤 Chạy phần **DyNAMic** trong `D:\AI Work\supabase_schema.sql` trên Supabase (xong 2026-10-17, đã kiểm tra bảng `dyn_*` tồn tại)
- [ ] 👤 Đăng nhập thử trên máy (`npm run dev` → http://localhost:5190)
- [ ] 👤 Tạo repo GitHub + bật Pages (Source: GitHub Actions) → Claude push code khi bạn yêu cầu
- [ ] 👤 Cài app lên iPhone (Safari → Chia sẻ → Thêm vào MH chính)
- [x] Logo thật của bạn (`DyNAMic logo2.png`, chữ N ruy-băng teal + chuông vàng) đã thành icon app (2026-10-21). Icon trong `public/` sinh từ file đó (bo góc trong suốt cho icon thường, đáy teal cho apple/maskable); không còn `logo.svg` / `pwa-assets.config.ts`

### Phase 1 — Quản lý việc (MVP) ✅
- [x] Danh sách: Hôm nay · Sắp tới (14 ngày) · Inbox · Quá hạn · Tất cả · Đã xong · Tìm kiếm
- [x] Khu vực (Công việc / Cá nhân / tự thêm) và Project, có % tiến độ
- [x] Task: deadline (cả ngày hoặc có giờ), ưu tiên, tag, ghi chú, trạng thái Cần làm/Đang làm/Xong
- [x] Subtask/checklist → tiến độ tự tính; không có subtask thì kéo thanh %
- [x] Đánh dấu Khẩn cấp / Quan trọng (chuẩn bị cho Eisenhower)
- [x] Ô thêm nhanh: `!1` `!2` `!3` = ưu tiên, `#tag` = gắn tag
- [x] Tìm không dấu, lọc theo ưu tiên / tag, dark mode, giao diện iPhone
- [ ] 👤 Dùng thử vài ngày, ghi lại chỗ thấy bất tiện → báo Claude chỉnh

### Phase 1.5 — Thiết kế lại UI/UX (làm trước Phase 2) ✅ *code xong, chờ bạn thử thật*
Plan: `C:\Users\PC\.claude\plans\okay-t-i-mu-n-l-m-rippling-taco.md`. Lý do: giao diện Phase 1 chưa đủ đơn giản/dễ dùng. Ngôn ngữ thiết kế: Opennote (styles.refero.design) chỉnh cho điện thoại — Fraunces + Inter (Source Serif 4/Lora chỉ là bản thử), giấy kem; màu nhấn nâu đậm (sáng) / teal (tối); bố cục thanh dưới + bảng trượt. Plan file còn ghi navy: **navy đã bị thay bằng nâu/teal**.
Các bản mockup (mở bằng Chrome, giữ lại để so sánh): `design/mockup-v1-nomnam.html` · `design/mockup-v2-navy.html` · `design/mockup-v3.html` (Source Serif 4) · `design/mockup-v3-lora.html` (y hệt nhưng serif = Lora)
- [x] Mockup v1 (kiểu NomNam, xanh chàm): "khá ổn" nhưng quá giống NomNam
- [x] Mockup v2 (Opennote, serif + Inter, navy): chữ hơi to, navy không hợp nền kem
- [x] Mockup v3: chữ nhỏ lại (tên việc 15px, tiêu đề 24px), ngày chỉ là dòng nhỏ; **sáng = nâu đậm `#512906` trên giấy kem, tối = teal `#3dd6c4` trên nền than `#121516`**
- [x] v3 chỉnh lần 2: bản tối **nền dark teal `#0c2a2c`** (các sắc độ teal là gam chủ đạo, chữ trắng); vệt dạ quang vàng bao **trọn cụm từ** ("buổi sáng", "buổi chiều", "Xong hết rồi"); thêm bản font Lora
- [x] v3 chỉnh lần 3: nền sáng **trắng ngà `#fbf6e9`** (đường kẻ ấm `#e7dfcb`); câu chào "Chào buổi sáng" thu nhỏ còn 16px, tiêu đề trang 20px; bản tối dark teal được duyệt ("ok")
- [x] Trang so sánh font `design/fonts-compare.html` (Source Serif 4, Lora, Newsreader, Fraunces, Playfair Display, chỉ Be Vietnam Pro) — vì Source Serif 4 và Lora nhìn giống nhau
- [x] Thêm Hind vào trang so sánh. Lưu ý: Hind **không có gói tiếng Việt** (chỉ devanagari/latin); chữ có 2 dấu chồng (ắ ằ ế ề…) bị lệch dấu → không nên dùng cho app tiếng Việt
- [x] **Font chốt: Fraunces** (serif cho tiêu đề/số/tên khu vực) + Inter (chữ việc, nhãn)
- [x] Trang so sánh màu sáng `design/colors-compare.html`: 6 bảng nâu/vàng/gold, đậm và trầm (A nâu cà phê, B vàng đồng đậm, C nâu+gold, D đồng đỏ+gold, E sô-cô-la+vàng đồng, F vàng olive đậm)
- [x] Tham khảo Refero (styles.refero.design): Superhuman (parchment `#f2f0eb`, Midnight Wine `#421d24`, Deep Lagoon `#0c4243`, mực ấm `#292827`), Cursor (mực ấm `#26251e`, Amber `#c08532` chỉ để điểm xuyết vì chữ kem trên đó chỉ 3,1:1). Không có style Refero nào là teal tối thuần.
- [x] Trang so sánh vòng 2 `design/colors-compare-2.html`: sáng C/G(rượu vang+gold)/H(nâu+teal lagoon); tối D1 (#0c2a2c) / D2 (#0f4a4d) / D3 (#17595d) / D4 (đúng 2 màu teal). Người dùng muốn tối **không quá tối** như màn hình IDE.
- [x] **Chốt màu**: sáng = **H · nâu + teal lagoon** (nền `#fbf6e9`, mực `#26251e`, nút nâu `#4a2c0a`, thẻ/tiến độ/tab teal `#0c4243`); tối = **D4 · đúng 2 màu teal** (nền `#0f4a4d`, điểm nhấn/thẻ nổi `#a8f0e6`, chữ trắng)
- [x] Mockup bản cuối `design/mockup-final.html` (Fraunces + H sáng + D4 tối, 6 màn hình)
- [x] Người dùng duyệt mockup bản cuối ("code đi"; thẻ "Nên làm trước" bản tối không chói; màu project tím/xanh lá giữ nguyên, chưa cần đổi)
- [x] **Nền tảng (code xong 2026-10-17)**: Fraunces (opsz) + Inter tự host qua `@fontsource-variable` (có subset vietnamese); token màu H sáng / D4 tối trong `src/index.css` (biến CSS, đổi theme bằng class `dark`); `ui/Sheet` (vaul), `ui/Chip`, `ui/ProgressLine`; `BottomNav`, `PageHeader`; toast Hoàn tác (sonner)
- [x] **Màn Hôm nay**: câu chào theo giờ (cụm "buổi sáng/trưa/chiều/tối" bôi dạ quang), dòng tóm tắt + chuỗi ngày, thẻ "Nên làm trước" (Xong / Dời), tối đa 2 nhắc phụ, Quá hạn / Có giờ / Trong ngày, "Đã xong hôm nay" gập sẵn; vuốt phải = Xong, vuốt trái = Ngày mai / Xóa; dấu tích vẽ như nét bút. Logic ở `src/lib/insights.ts`, thao tác ở `src/lib/actions.ts`
- [x] **Thêm việc + Chi tiết việc** thành bảng trượt: chip ngày / khu vực / ưu tiên, "Thêm chi tiết" gập sẵn, thêm liên tiếp không đóng bảng, vẫn hiểu `!3 #tag`; xóa có Hoàn tác (khôi phục cả subtask + tag)
- [x] **Sắp tới** (dải ngày + nhóm theo ngày), **Dự án** (tìm kiếm không dấu, Inbox/Đã xong, khu vực + project có %), trang Inbox / Đã xong / Khu vực / Project, **Cài đặt**; cột trái cho máy tính; đã xóa các trang/thành phần cũ (Sidebar, TaskEditor, QuickAdd, ListPages cũ, bộ lọc cố định)
- [x] Logo tạm (đã thay bằng logo thật 2026-10-21)
- [x] Kiểm tra: lint 0 cảnh báo, build qua (bản build không chứa code demo), duyệt ảnh ở 390×844 + 1280×800 sáng/tối, 11 kiểm tra thao tác chạm đều đạt (vuốt, Hoàn tác xong/xóa, Dời, thêm liên tiếp, đổi theme)
- [x] Sửa lỗi phát hiện khi test: "Dời sang hôm nay" cho việc có giờ đã qua thì chuyển thành việc cả ngày hôm nay (trước đây vẫn bị coi là quá hạn)
- [ ] 👤 Thử trên iPhone, xác nhận "đơn giản, dễ dùng"
- [ ] **Sửa theo báo cáo `npm run audit` (2026-10-24)**: (1) toast "Hoàn tác" che tiêu đề tháng + nút ‹ › ở Sắp tới → dời xuống gần thanh dưới hoặc rút ngắn thời gian; (2) nút ‹ › (36px), nút tích tròn ở Sắp tới (40px), tên việc ở thẻ "Nên làm trước" (cao 24px), nút Xong/Dời (cao 40px) → tối thiểu 44px; (3) ô Tìm việc 14px → 16px (iPhone tự phóng to); (4) chữ <12px: nhãn thanh dưới 11.5px, "QUÁ HẠN/CÓ GIỜ", "Đang làm" 11px → tăng ~12.5px; (5) chữ "CN" lịch bản tối tương phản 3.73:1 → ≥4.5:1; (6) kiểm tra thanh dưới có che dòng cuối trang không (chưa chắc, script báo `main` padding-bottom 0)
- [ ] Nhận xét 3 người dùng ảo (Lan/bác Hùng/Minh, chấm 3–3.5/5): ai cũng thiếu **nhắc việc + việc lặp** → ưu tiên Phase 2; Minh thêm thiếu habit + Kanban (Phase 3–4); thêm việc mất 6–7 thao tác (hơi nhiều); thêm đồ án + 3 subtask mất 15 thao tác
- [x] **Sắp tới kiểu TickTick** (2026-10-24): lịch cả tháng ở trên (T2→CN, chấm màu project/khu vực, chấm đỏ = quá hạn, vuốt ngang / ‹ › đổi tháng, nút "Hôm nay"), dưới là danh sách việc của ngày đang chọn ở dạng gọn (`TaskRow dense`: chữ 14px, nhãn Project / 💼 Công việc / 🏠 Cá nhân / Inbox bên phải). Ngày chọn nằm trên URL `?day=&month=` → bảng Thêm việc tự đặt hạn vào ngày đó. Chọn hôm nay thì hiện cả Quá hạn. Bỏ mục "Chưa có deadline" ở trang này (vẫn xem ở Inbox / Dự án)
- [x] **Kéo thả đổi thứ tự** (2026-11-03): tay nắm ⋮⋮ cuối dòng (`SortableTaskRows` trong `TaskGroup.tsx`, `Reorder` của motion); lưu vào `sort_order` (`useReorderTasks`, `reorderPatch`). Có ở Hôm nay (trong từng khu vực), Sắp tới (ngày đang chọn), Inbox, Project, Khu vực. Các danh sách này giờ xếp **theo thứ tự tự kéo** (`compareManual`), không tự xếp theo giờ nữa; việc mới nằm cuối
- [x] Hôm nay (2026-11-03): **bỏ thẻ to "Nên làm trước"** (người dùng thấy nó làm mình bỏ qua việc đó) → tô sáng ngay dòng việc trong danh sách (nền teal nhạt `bg-hl-row` + vạch trái teal + nhãn "★ Nên làm trước"), đã xóa `FocusCard`; hàng việc gọn hơn (cao 48px, py-2); tiêu đề nhóm Công việc / Cá nhân to hơn (Fraunces 22px, không viết hoa)
- [x] **Ma trận Gấp × Tốn công** trên Hôm nay (2026-11-03, ý của người dùng): nút chuyển "☰ Danh sách | ▦ Ma trận" (nhớ bằng localStorage `dyn.todayView`). Ngang: trái chưa gấp / phải gấp (cờ `is_urgent`); dọc: trên tốn công / dưới nhẹ (cột mới **`is_heavy`** boolean, null = tự đoán: có subtask = nặng, `isHeavy()`). 4 ô: Lên kế hoạch · Bắt tay ngay · Lúc rảnh · Làm luôn. Kéo việc sang ô khác = đổi 2 cờ. Chip "🔥 Gấp" + "🏋️ Tốn công" ở bảng Thêm việc, "🏋️ Tốn công" ở bảng chi tiết. `src/components/TodayMatrix.tsx`
- [x] 👤 Chạy SQL thêm cột `is_heavy` (xong 2026-11-03) (dòng `alter table public.dyn_tasks add column if not exists is_heavy boolean;` trong `D:\AI Work\supabase_schema.sql`) — chưa chạy thì kéo trong ma trận / chip Tốn công sẽ báo lỗi lưu
- [x] App tự cập nhật khi quay lại tab (`registerSW` trong `main.tsx`): tab mở cả ngày trên máy công ty trước đây cứ chạy bản cũ
- [x] **Bỏ hashtag khỏi giao diện** (2026-11-15): hết ở dòng việc, bảng Thêm việc / Chi tiết, Cài đặt
- [x] **Bỏ cờ ⚑ Ưu tiên** (2026-11-15): chỉ còn 🔥 Gấp. Vòng tích viền cam = việc gấp; "Nên làm trước" + `compareTasks` xét Gấp thay vì priority. Gõ `!` (hoặc `!1..3`) ở ô Thêm việc = Gấp. Bỏ luôn chip ⭐ Quan trọng. Cột `priority` / `is_important` vẫn trong DB
- [x] **"Tốn công" → "Việc nặng"** (trục ma trận: Nặng / Nhẹ; cột vẫn là `is_heavy`). Chip 🔥 Gấp + 🏋️ Việc nặng nằm ngay hàng chip đầu của bảng Chi tiết
- [x] **Gắn việc vào project** (2026-11-15): chip "Khu vực · Project" ở bảng Chi tiết mở bảng chọn khu vực + chip project (`ProjectChips`); bảng Thêm việc hiện chip project khi đã chọn khu vực; trang Project có nút "Thêm việc có sẵn vào project" (`PickTasksSheet`: tìm không dấu, tích nhiều việc, Hoàn tác)
- [x] **Chia Công việc (trên) / Cá nhân (dưới)** ở mọi danh sách: Hôm nay, Sắp tới (cả Quá hạn), trong từng ô Ma trận, kết quả tìm kiếm, Đã xong. Dùng chung `groupByArea` (`src/lib/groups.ts`) + `AreaSplit` (`TaskGroup.tsx`)
- [x] **Ma trận: kéo đổi chỗ trong cùng ô** + thả vào giữa danh sách khi sang ô khác (`sort_order` = trung điểm 2 việc kề). Sửa lỗi kèm theo: việc mới tạo không gửi `sort_order` lên server (bị mặc định 0) → giờ gửi `Date.now()` để việc mới nằm cuối và kéo thả tính đúng

- [x] **Workspace máy tính + lịch giờ Hôm nay** (2026-11-15, mockup `design/mockup-desktop-2.html`): từ 1280px (`useWide`, `src/lib/useWide.ts`) Hôm nay chia 2 cột — trái Danh sách | Ma trận, phải `DayTimeline` (6:00–23:00, ô 1 tiếng, vạch nửa giờ, vạch Bây giờ, dấu cam "⏰ hạn" cho việc có hạn giờ chưa xếp). Kéo dòng việc (HTML5 DnD) hoặc việc trong ma trận sang lịch = xếp **giờ dự định làm** (`start_at`, deadline giữ nguyên); kéo khối để dời, kéo mép dưới đổi thời lượng (`plan_minutes`, bước 30'), × để bỏ; có Hoàn tác. Màu khối chỉ theo khu vực (Công việc / Cá nhân), không theo project. Việc xếp giờ hôm nay tự vào danh sách Hôm nay (`todayActive`). Mục gập "Kéo thêm việc khác" (Inbox + 14 ngày). Chi tiết việc trên màn rộng = cột phải (`TaskPanel`, Esc/X), ở Hôm nay đè lên lịch giờ. Chip "🕑 Làm lúc" trong chi tiết (cách đặt giờ trên iPhone). Màn hẹp/iPhone: thêm lựa chọn "🕑 Theo giờ" (chỉ xem). Logic ở `src/lib/plan.ts`
- [x] **Lịch giờ 2 cột + chia 50-50** (2026-11-15, theo góp ý): máy tính chia Danh sách/Ma trận | Lịch giờ **50-50**; lịch thành **2 cột 4:00–14:00 | 14:00–24:00** (`TWO_COLS` trong `src/lib/plan.ts`), mỗi giờ co giãn vừa chiều cao khung (tối thiểu 40px) để xem trọn ngày không cuộn; việc vắt qua 14:00 hiện ở cả 2 cột. Kéo khối theo dõi chuột trên cả cửa sổ (`timelinePoint`) nên dời được sang cột kia. Kéo từ ma trận có **thẻ nổi theo chuột** (việc gốc bị che khi ra khỏi cột trái, trước đó trông như "không kéo được"). Khối thấp + hẹp ẩn giờ để hiện tên (container query). Điện thoại: 1 cột 4–24 cuộn
- [x] 👤 Chạy SQL thêm cột `plan_minutes` (xong 2026-11-15) (dòng `alter table public.dyn_tasks add column if not exists plan_minutes smallint;` trong `D:\AI Work\supabase_schema.sql`). Chưa chạy thì kéo việc vào lịch vẫn được (dùng `start_at` có sẵn), nhưng **đổi thời lượng** sẽ báo lỗi
- [x] **Lịch (đổi tên từ Sắp tới) + lịch định kì + sự kiện quan trọng** (2026-11-15, plan `C:\Users\PC\.claude\plans\oky-bay-gi-vi-c-tidy-starlight.md`, mockup `design/mockup-upcoming-routines.html`, màu định kì **B đất nung** `#a3532b` / tối `#ffba92`). Dữ liệu: định kì dùng lại `dyn_habits` (thêm `repeat_kind`, `month_day`, `start_time`, `duration_minutes`, `starts_on`, `notes`), mỗi buổi 1 dòng `dyn_habit_logs` (`status` done/skipped/moved + `start_time`/`duration_minutes` khi đổi giờ riêng buổi đó), sự kiện ở bảng mới `dyn_events`. Logic thuần ở `src/lib/routines.ts` (`routineOn`, `occurrencesOn`, `monthStats`, `nextEventDate`, `upcomingEvents`…), thao tác có Hoàn tác ở `src/lib/routineActions.ts`, URL `?routine=&on=` (chi tiết buổi) và `?sched=routine|event[:id]` (bảng thêm/sửa) ở `src/lib/useSchedule.ts`. Giao diện: `pages/CalendarPage.tsx` (lưới to `MonthGrid` ≥1280px, lịch nhỏ có chấm trên điện thoại, công tắc ẩn/hiện định kì nhớ bằng localStorage `dyn.showRoutines`), `pages/SchedulePage.tsx`, `components/ScheduleSheets.tsx`, `RoutinePanel.tsx`, `ScheduleBits.tsx` (thẻ sự kiện/định kì, dòng báo `EventBanner` ở Hôm nay có "+ Việc chuẩn bị" và × ẩn tới hôm sau), khối `RoutineBlock` + dải "Cả ngày" trong `DayTimeline.tsx`
- [x] 👤 Chạy SQL lịch định kì + `dyn_events` (xong 2026-11-15, đã kiểm tra `dyn_events` tồn tại) (cuối phần `dyn_habit_logs` trong `D:\AI Work\supabase_schema.sql`, và `dyn_events` đã thêm vào vòng lặp RLS) — dán cả phần DyNAMic vào SQL Editor rồi Run (idempotent)

- [x] **Nói để thêm việc — mức 1** (2026-12-12): nút 🎤 **riêng cạnh nút Thêm việc** (thanh dưới điện thoại = nút giữa chia đôi [+ | 🎤]; cột trái máy tính = nút Thêm việc ngắn lại + ô 🎤), bấm là bắt đầu nghe ngay trong cú bấm rồi mở bảng (`useVoiceAdd`); trong ô bảng Thêm việc cũng có 🎤. Web Speech API của trình duyệt (`vi-VN`), một bộ nghe dùng chung cả app (`src/lib/useSpeech.ts`, `useSyncExternalStore`), chữ nghe được nối vào ô; không hỗ trợ → focus ô + nhắc bấm 🎤 trên bàn phím iPhone. Không AI, không server. Nói từng việc một (bảng không đóng sau mỗi lần thêm)
- [x] 👤 Thử nút 🎤 trên iPhone mở từ màn hình chính (2026-12-12): **chạy tốt**, lưu đúng (iOS 18 cho web app dùng Web Speech). Nếu sau này muốn tách nhiều việc trong 1 lần nói → **mức 2**: Edge Function + model nhẹ (Haiku) tách việc + hiểu ngày (👤 cần khóa API dán vào Supabase secrets; Claude API không nhận audio nên vẫn chép chữ ở trình duyệt)

### Phase 2 (mới, 2026-12-12) — Làm xong việc tồn đọng: Tiêu điểm + widget
Người dùng không làm việc theo giờ → nhắc đúng giờ ít tác dụng. Hướng mới: luôn thấy việc còn nợ + đẩy làm cho xong.
- [x] **Tiêu điểm hôm nay** (2026-12-12, mockup `design/mockup-focus.html`): dải đầu trang Hôm nay (trên Danh sách / Ma trận), tối đa **3 việc chưa xong** (xong rồi thì chọn thêm được). Cột **`focus_on date`**. Chọn bằng: nút "Chọn việc" (bảng gợi ý quá hạn → Làm luôn → Bắt tay ngay → treo lâu, có tìm không dấu), chip 🎯 trong Chi tiết, kéo việc từ ma trận / dòng việc (máy tính) thả vào dải. Tiêu điểm hôm trước chưa xong **không tự chuyển**: thẻ hỏi Giữ / Bỏ từng việc. Xong hết → dải teal đậm + chuỗi ngày. Nhãn "Bước tiếp: <subtask>" và "Treo N ngày" (≥7 ngày). Việc tiêu điểm tự vào Hôm nay (`todayActive`), có ★ trong ma trận, nhãn 🎯 ở dòng việc. **Bỏ "★ Nên làm trước"** (`pickFocus`). Code: `src/lib/focus.ts`, `src/components/FocusStrip.tsx`
- [x] 👤 Chạy SQL thêm cột `focus_on` (xong 2026-12-12). Đã push Tiêu điểm
- [x] **Sửa giao diện theo guideline chung** `D:\AI Work\guidelines\` (UI-UX-app-guideline, chuan-iOS-Apple, mau-sac). Mockup `design/mockup-guideline.html` (2026-12-12; ảnh `design/shots/gl-*.png`, ảnh app trước khi sửa `now-today-*.jpg`): 15 điểm chưa đúng, lớn nhất là nhiều màu nhấn (nâu + teal + ~8 mảng màu ở Hôm nay), thẻ Tiêu điểm chưa phải thẻ nổi bật, không có tiêu đề trang to 30–34px, chữ IN HOA (lớp `label`), viền khắp nơi, thanh chọn tô đặc. Người dùng chọn **A · giữ màu DyNAMic** (2026-12-14), giữ Fraunces, dòng việc kiểu thẻ nhóm → **đã code**: nâu bỏ, teal là màu nhấn duy nhất (`--brand` = teal); token thẻ `bg-alt` / ô trong thẻ `bg-alt2` / nền nhấn nhạt `bg-tint`; cỡ chữ `text-fn` 13 · `text-btn` 15 · `text-3xl` 32; tiện ích `card`, `btn-tint`; `label` hết IN HOA; chip tròn không viền (chọn = nền nhạt + chữ teal); sheet bo 22px; `PageHeader` tiêu đề 32px + `sub`; Tiêu điểm = thẻ teal đậm (PenCheck `hero`); thẻ hỏi lại / sự kiện = thẻ xám; ma trận 4 ô chung màu, icon nhỏ mang màu nghĩa; dòng việc nằm trong thẻ nhóm (`rows card`, kẻ mảnh `.row-sep`), nhãn "Gấp" bằng chữ; thanh chọn kiểu iPhone; thanh tab mờ kính, nút [+ | 🎤] tròn; cột trái máy tính nền thẻ; `prefers-reduced-motion`. Còn lại (chưa làm): các trang Lịch / Dự án / Cài đặt / bảng Thêm việc vẫn còn viền + nút cũ ở vài chỗ
- [x] **Sau 10 câu hỏi** (2026-12-14): (1) bỏ dấu Gấp ở danh sách (vòng cam + chữ "Gấp"), Gấp chỉ thể hiện bằng ô ma trận + chip trong Chi tiết; (2) **Inbox phân loại một chạm**: mỗi dòng có nút 💼 / 🏠 (`TriageButtons` trong `TaskRow.tsx`, prop `triage`), có Hoàn tác; (3) **việc treo đỏ dần theo tuần** kể từ ngày tạo: tuần 1 bình thường, tuần 2 đỏ nhạt, tuần 3 đỏ vừa, từ tuần 4 đỏ đậm (nền dòng + viền vòng tích + chữ "Treo N tuần"; `staleLevel`/`staleBg`/`staleRing` trong `src/lib/focus.ts`, màu `--stale`), có ở danh sách, ma trận
- [ ] **Làm app vui hơn** (ý người dùng 2026-12-14, cảm hứng từ NNgize `D:\AI Work\Web app 5`): mockup `design/mockup-fun.html` (bấm thử được; ảnh `design/shots/fun-*.png`) gồm **A** nút ▶ "Bắt đầu làm" → chế độ đang làm toàn màn hình (đồng hồ đếm lên / 25-45-60', tick bước con + vòng %, lưu thời gian đã làm), **B** hiệu ứng xong việc (tích vẽ nét, nháy, +1, trượt đi, vòng % ngày nảy; đủ 3 tiêu điểm → giấy màu + chuỗi ngày; công tắc tắt trong Cài đặt), **C** ma trận sống (vạch nhiệt theo số việc, ô gấp trống sáng viền), **D** tổng kết tuần (cột việc xong/ngày, 3 số, việc treo đã xử lý, việc của từng lính = project mang tên họ). Người dùng duyệt cả 4 → **đã code (2026-12-14)**: **A** `src/lib/work.ts` (trạng thái trong localStorage `dyn.working`, tạm dừng / đếm ngược 25-45-60' kêu "ting" khi hết giờ) + `components/WorkMode.tsx` (`WorkHost` toàn màn hình teal / thanh nhỏ khi thu nhỏ, Esc = thu nhỏ; `PlayButton` ở Tiêu điểm, dòng việc + ma trận khi rê chuột trên máy tính, nút "Bắt đầu làm" trong Chi tiết); mỗi lần dừng ghi 1 dòng bảng **`dyn_work_logs`** (`useWorkLogs`/`useAddWorkLog`, chưa có bảng thì trả rỗng + báo khi lưu). **B** `src/lib/fx.ts` (rung, "+1", dòng `data-fx-row` nháy rồi trượt đi, `PenCheck` chờ 420ms; vòng % ngày nảy; xong hết tiêu điểm → `Celebration.tsx` + giấy màu), công tắc Cài đặt → Giao diện (`dyn.fun`). **C** ma trận: mỗi việc 1 dòng (tên cắt bớt, chữ 14px, hạn / "2 tuần" / chấm project nằm ngang bên phải), số việc to bên phải tiêu đề ô, bỏ dòng gợi ý, tên khu vực chỉ hiện khi ô có cả 2 khu vực, vạch nhiệt ở đáy + nền ô gấp nóng dần, ô gấp trống = viền teal "✓ Trống rồi — giỏi!". **D** `components/StatsCard.tsx` ở trang Khu vực (Công việc / Cá nhân) + trang Project: cột việc xong 7 ngày, 3 ô số (việc xong · đã làm ▶ · đang mở/trễ hạn), "Đã xử lý N việc treo", "Theo project" (chữ cái đầu + thanh tiến độ, bấm mở project)
- [x] Tạo bảng `dyn_work_logs` trên Supabase (2026-12-15, Claude chạy trong SQL Editor theo yêu cầu người dùng, sau khi người dùng tự đăng nhập; SQL giống phần trong `D:\AI Work\supabase_schema.sql`, đã kiểm tra bảng tồn tại và anon bị chặn)
- [ ] **Widget Scriptable** (người dùng đã quen Scriptable): 3 việc tiêu điểm to nhất + số việc còn nợ Công việc / Cá nhân, cỡ nhỏ / vừa / lớn / màn hình khóa; đăng nhập tên + PIN 1 lần, lưu phiên trong Keychain, đọc thẳng Supabase (RLS). Mockup trước
- [ ] Để sau: thông báo / Telegram (nếu cần, chỉ 1 thông báo nhẹ mỗi ngày)

### Phase 2 cũ — Nhắc việc theo giờ *(tạm gác, xem trên)*
- [ ] Bảng `dyn_reminders`: nhiều lần nhắc / 1 việc; mặc định nhắc trước deadline 15 phút
- [ ] Web Push: tạo khóa VAPID, nút "Bật thông báo" trong Cài đặt, lưu thiết bị vào `dyn_push_subscriptions`
- [ ] Telegram bot: 👤 tạo bot qua @BotFather → nút "Kết nối Telegram" trong app
- [ ] Edge Function `send-reminders` + pg_cron chạy mỗi phút → gửi push + Telegram (nút ✅ Xong / ⏰ +15 phút / +1 giờ)
- [ ] Edge Function `telegram-webhook`: nhận bấm nút, lệnh `/today`, `/add`
- [ ] Việc lặp lại (hằng ngày / tuần / tháng / tùy chỉnh): bấm Xong → tự tạo lần sau
- [ ] Tóm tắt 7h sáng qua Telegram: việc hôm nay + quá hạn + habit
- [ ] 👤 Test trên iPhone thật: nhận thông báo khi app đang đóng

### Phase 3 — Cách xem & theo dõi tiến độ
- [ ] Kanban 3 cột (Cần làm / Đang làm / Xong), kéo thả
- [ ] Ma trận Eisenhower 4 ô, kéo thả giữa các ô
- [ ] Lịch tuần/tháng trong app, kéo việc sang ngày khác để đổi deadline
- [ ] Dashboard: số việc xong theo ngày/tuần, tỷ lệ đúng hạn, % từng project, streak

### Phase 4 — Habit tracker
- [ ] Tạo thói quen (ngày nào trong tuần, mục tiêu số lần/ngày, giờ nhắc)
- [ ] Check-in hằng ngày, heatmap kiểu GitHub, streak hiện tại & kỷ lục
- [ ] Nhắc habit qua push/Telegram (nút "✅ Đã làm")

### Phase 5 — Tích hợp ngoài app (iPhone)
- [ ] ICS feed → 👤 subscribe trong Lịch iPhone / Google Calendar (chỉ để xem; Google làm mới chậm vài giờ)
- [ ] Widget màn hình chính bằng app **Scriptable** (việc hôm nay + số việc quá hạn)
- [ ] Siri Shortcut "Thêm việc" (nói với Siri để thêm task)

### Phase 6 — Để sau (tùy chọn)
- [ ] Pomodoro / bấm giờ tập trung
- [ ] Nhập tiếng Việt tự nhiên ("họp thứ 6 3h chiều")
- [ ] Sao lưu / xuất dữ liệu JSON
- [ ] Đồng bộ 2 chiều Google Calendar, hoặc bọc app native (Capacitor) cho widget/push xịn hơn

---

## 📌 Quyết định đã chốt
| Ngày | Quyết định |
|---|---|
| 2026-10-17 | Nhắc việc qua **Web Push (PWA) + Telegram bot**; lịch qua **ICS 1 chiều**; tính năng nâng cao: **Habit + Eisenhower + Kanban** |
| 2026-10-17 | Dùng chung Supabase + đăng nhập tên/PIN với NAMONEY & NomNam |
| 2026-10-17 | Tên app: **DyNAMic**; tiền tố bảng: **`dyn_`** |
| 2026-10-17 | Schema dùng chung cho mọi app đặt ở **`D:\AI Work\supabase_schema.sql`** |
| 2026-10-17 | Giao diện mới: phong cách Opennote chỉnh cho điện thoại; **font Fraunces (tiêu đề/số) + Inter (chữ việc)**; thanh dưới + bảng trượt; ngày chỉ là dòng phụ, câu chào 16px |
| 2026-10-17 | **Theme sáng H**: nền ngà `#fbf6e9`, mực ấm `#26251e`, nút nâu `#4a2c0a`, thẻ/tiến độ/tab teal `#0c4243`. **Theme tối D4**: đúng 2 màu teal (nền `#0f4a4d`, điểm nhấn `#a8f0e6`), chữ trắng |
| 2026-11-15 | Người dùng **tự chọn màu project** (12 màu tông vừa, không đậm). Màu cũ tím `#a855f7` / xanh lá `#22c55e` của project đã có vẫn giữ cho tới khi đổi |
| 2026-10-17 | Màu project: xanh dương đậm `#1e4f8f` (bản tối `#7db4ff` để đủ tương phản), thay xanh dương nhạt `#0ea5e9` |
| 2026-10-17 | Không dùng Hind (không có gói tiếng Việt); không dùng navy (không hợp nền ngà) |
| 2026-11-15 | **Bỏ mức Ưu tiên**, chỉ dùng cờ **Gấp**; "Tốn công" đổi thành **"Việc nặng"** (Nặng / Nhẹ) |
| 2026-12-12 | **Phase 2 đổi hướng**: không nhắc theo giờ (người dùng không làm theo giờ). Thay bằng **Tiêu điểm hôm nay** (≤3 việc chưa xong, không tự chuyển ngày) + **widget Scriptable**. Thông báo nếu có thì là Web Push của chính app, Telegram không bắt buộc |
| 2026-12-12 | Nói để thêm việc = nhận giọng nói của trình duyệt (không AI); chạy tốt trên iPhone mở từ màn hình chính |
| 2026-12-14 | (Trả lời 10 câu hỏi) **Ma trận Gấp × Nặng là phần cốt lõi**, dùng tốt. **Máy tính = nơi check việc chính**; điện thoại chủ yếu để ghi nhanh (🎤) khi chợt nhớ. Việc treo lâu vẫn giữ (chưa biết xử lý sao). Cờ Gấp "ít ý nghĩa" vì ma trận đã thể hiện. Inbox = chỗ chờ phân loại vào Công việc / Cá nhân. **Lịch định kì và Thói quen là một** (tracker GYM, chạy bộ, đá banh, thói quen tốt kiểu "xem video AI 1 tiếng/ngày") → Phase 4 gộp vào lịch định kì. Widget chưa rõ để làm gì. **Không cần xuất JSON**, để trên Supabase là được. Ý mới: **giao việc cho lính** trong project Công việc |
| 2026-10-24 | **Không cần hashtag (#tag)**: người dùng không dùng → bỏ khỏi giao diện (dòng việc, bảng Thêm việc / Chi tiết, bộ lọc). Bảng `dyn_tags` / `dyn_task_tags` cứ để nguyên trong DB, không cần xóa |

## 📝 Nhật ký
- **2026-10-17** — Research + plan. Xong Phase 0 & 1 (code). Chuyển sang Supabase dùng chung, đăng nhập tên + PIN, đổi tên DyNAMic, tách schema ra file chung. 
- **2026-10-17** — Đã chạy schema trên Supabase (bảng `dyn_*` OK). Thêm chế độ demo `npm run demo` (dữ liệu mẫu, không cần đăng nhập). Người dùng thấy giao diện chưa đủ đơn giản → thiết kế lại UI/UX trước khi làm Phase 2.
- **2026-10-17** — Chốt hướng thiết kế (cùng họ NomNam, màu nhấn xanh chàm, thanh dưới + bảng trượt, màn Hôm nay có câu chào/tóm tắt/gợi ý). Xong mockup tĩnh, chờ người dùng duyệt.
- **2026-10-17** — Người dùng thấy mockup v1 giống NomNam → đổi sang phong cách Opennote (navy, serif, giấy kem, dùng chủ yếu trên điện thoại). Xong mockup v2, chờ duyệt.
- **2026-10-17** — Vài vòng góp ý (chữ to, navy không hợp nền ngà, dạ quang phải bao trọn cụm từ, nền tối phải là teal chứ không đen): so sánh font (Fraunces thắng), so sánh màu 2 vòng, tham khảo Refero. **Chốt**: Fraunces + Inter, sáng = nâu + teal lagoon (H), tối = 2 màu teal (D4). Xong `design/mockup-final.html`; đổi xanh dương project sang đậm. Chưa code giao diện mới. Bước tiếp: duyệt mockup cuối → code "Nền tảng" (xem mục "Đang ở đâu").
- **2026-10-17** — Người dùng duyệt mockup cuối ("code đi"). **Code xong toàn bộ giao diện mới** (nền tảng, Hôm nay, bảng trượt Thêm việc/Chi tiết, Sắp tới, Dự án, Cài đặt, cột trái desktop). Lint sạch, build qua, 11/11 kiểm tra thao tác chạm đạt; sửa 1 lỗi thật ("Dời sang hôm nay" cho việc có giờ đã qua) và để khay vuốt ẩn không nhận bàn phím (`inert`). Logo tạm đổi sang nâu + teal. Chưa thử với tài khoản thật / iPhone thật, chưa push. Bước tiếp: bạn dùng thử rồi báo chỗ cần chỉnh → Phase 2 (nhắc việc).
- **2026-10-21** — Tạo repo GitHub, push lần đầu (Pages bằng GitHub Actions). Thay logo tạm bằng logo thật `DyNAMic logo2.png` (icon PWA, apple-touch, favicon, logo trong app), push lại.
- **2026-10-22** — Sửa icon (tràn viền, không còn viền trắng; đổi tên file `-v3` để iPhone tải lại). Trang đăng nhập: đọc tên/PIN thẳng từ ô (iPhone tự điền), màu ô tự điền theo theme, thanh trạng thái `default` như NomNam, `min-h-dvh`. Sự cố "chạm ô đăng nhập không hiện bàn phím" khi mở từ màn hình chính: chẩn đoán cho thấy ô có nhận focus, NomNam cũng bị → **lỗi iOS 18.1.1, khởi động lại iPhone là hết**. Đã gỡ khung chẩn đoán. Người dùng bắt đầu dùng thử trên iPhone.
- **2026-10-24** — Theo góp ý (thích màn to-do của TickTick): làm lại trang Sắp tới thành lịch tháng + danh sách gọn có nhãn project/khu vực. Lint sạch, build qua, kiểm tra bằng demo (sáng/tối, chọn ngày, thêm việc vào ngày đã chọn, đổi tháng). Chưa commit/push.
- **2026-10-24** — Thêm `npm run audit` (Playwright + Chrome có sẵn): quét tĩnh + 3 người dùng ảo (Lan, bác Hùng, Minh). Sửa demo backend (thêm việc thiếu `created_at` làm sập bảng chi tiết — chỉ ở demo). Chưa commit.
- **2026-10-24** — Commit + push (2 commit: Sắp tới kiểu TickTick; audit + CLAUDE.md) → GitHub Pages tự deploy. Bước tiếp: bạn thử trên iPhone, rồi Phase 2.
- **2026-10-24** — Chỉnh UI theo kết quả audit: thang chữ chung 12/14/16/18/22/28 (trước có 13 cỡ, định nghĩa trong `@theme` ở `src/index.css`; không dùng `text-[..px]` nữa); sửa `font: inherit` đè cỡ chữ (đưa vào `@layer base`); toast Hoàn tác xuống ngay trên thanh dưới (không che nút đổi tháng); nút ≥44px; lịch chỉ còn 1 chấm (đỏ quá hạn / teal có việc / nhạt xong hết), CN cùng màu; hàng việc dense dùng chung bố cục với Hôm nay (nhãn project xuống dòng phụ). Lint sạch, build qua, audit: vùng chạm 64→24, hết chữ nhỏ, hết lỗi đổi tháng. Chưa commit.
- **2026-10-24** — Theo góp ý: hàng việc ở Sắp tới chỉ còn **một dòng** (vòng tích + tên + giờ + chấm màu project/khu vực, giống TickTick); bỏ hiển thị hashtag ở mọi danh sách (tag vẫn còn trong bảng chi tiết + Cài đặt). Đã commit + push.
- **2026-10-24** — Màu ưu tiên riêng cho vòng tích (cao cam đỏ / vừa vàng / thấp xanh dương; đỏ rượu chỉ dành cho quá hạn). Làm lại đầu trang Hôm nay: vòng tiến độ lớn (`ui/ProgressRing`) + dải tuần mini (`WeekStrip`, `weekStrip()` trong insights) + danh sách việc **chia theo khu vực** (💼 Công việc / 🏠 Cá nhân / khu vực tự thêm / Chưa phân loại; trong mỗi nhóm: quá hạn → có giờ theo giờ → cả ngày; nhóm hiện "n quá hạn" màu đỏ). Đã thử dòng thời gian theo buổi + vạch "Bây giờ" rồi bỏ vì người dùng thấy lộn với việc cá nhân/công việc. Đã commit + push. Người dùng chưa ưng trang Hôm nay, sẽ dùng vài ngày rồi góp ý thêm.
- **2026-11-03** — Kéo thả đổi thứ tự việc (chuột + chạm đều thử đạt ở demo). Máy công ty không thấy Hôm nay chia Công việc/Cá nhân: khả năng cao là tab cũ chạy bản trước 24/10 (app không tự kiểm tra bản mới) → thêm tự cập nhật khi quay lại tab. Lint sạch, build qua.
- **2026-11-03** — Hôm nay: bỏ thẻ "Nên làm trước", tô sáng dòng việc tại chỗ; hàng việc gọn hơn; tiêu đề khu vực to hơn. Mockup 4 bố cục khác cho trang ở `design/today-layouts.html` (A nút chuyển Công việc/Cá nhân · B thẻ khu vực gập được · C chia theo mức gấp · D ma trận 4 ô), người dùng chọn **D2 (Gấp × Tốn công)** → đã code, nằm sau nút chuyển Danh sách / Ma trận. Người dùng đã chạy SQL `is_heavy`. Đã commit + push.
- **2026-11-15** — Bỏ Ưu tiên + hashtag khỏi giao diện; "Tốn công" → "Việc nặng"; gắn việc vào project (chip trong bảng Chi tiết + "Thêm việc có sẵn" ở trang Project); chia Công việc/Cá nhân ở mọi danh sách và trong ma trận; kéo đổi chỗ trong ô ma trận; sửa `sort_order` của việc mới. Lint sạch, build qua, thử bằng demo (sáng/tối, kéo chuột trong ô + sang ô khác), audit không có lỗi mới. Chưa commit/push.
- **2026-11-15** — Tiêu đề khu vực mới (`AreaHeading`): icon nét mảnh lucide trong ô bo góc nền nhạt (Công việc = `BriefcaseBusiness`, Cá nhân = `House`, khu vực tự thêm = `Folder`, Chưa phân loại = `Inbox`) + tên khu vực cùng màu riêng (token `--area-work` xanh dương mực / `--area-life` xanh lá rừng, có bản tối); ma trận hiện tiêu đề khu vực 16px và tên project dưới mỗi việc. Chưa commit/push.
- **2026-11-15** — **Chọn màu project**: nút 🎨 (hoặc bấm chấm màu cạnh tên) ở trang Project mở bảng 12 màu tông vừa, sắc độ cách xa nhau (`ColorPicker`, bảng `PROJECT_COLORS` trong `src/lib/projects.ts` là `{ value, name }`; bản đậm đầu tiên bị chê "giống nhau quá"). Icon + màu khu vực mới dùng ở **mọi nơi** (`AreaLabel`): trang Dự án, trang Khu vực, dòng phụ trang Project, cột trái máy tính, chip khu vực ở bảng Thêm việc / Chi tiết. `areaColor` / `areaLike` ở `src/lib/groups.ts`. Đã bỏ ô sửa emoji khu vực trong Cài đặt (người dùng không cần), thay bằng ô icon chỉ để xem (`AreaIcon`). Công việc / Cá nhân nhận theo emoji 💼 🏠 đã lưu trong DB hoặc theo tên. Chưa commit/push.
- **2026-11-15** — Bảng màu project đổi sang 12 màu tông vừa (bản đậm bị chê giống nhau); icon Hôm nay đổi từ ngôi nhà sang mặt trời (`Sun`, tránh trùng icon Cá nhân). Đã commit + push.
- **2026-11-15** — Người dùng muốn tận dụng màn rộng trên máy tính (nội dung đang bị giới hạn `max-w-2xl` = 672px) nhưng iPhone giữ nguyên. Chọn: **chi tiết việc ở cột phải** + **Hôm nay: Danh sách và Ma trận cạnh nhau** (từ 1280px; khi mở chi tiết thì cột chi tiết thay chỗ ma trận). Mockup `design/mockup-desktop.html` (5 tab: 1440, mở chi tiết, 1280, Sắp tới + chi tiết, iPhone). Người dùng đổi ý: **Hôm nay = trái Danh sách | Ma trận, phải lịch giờ hôm nay (ô 1 tiếng), kéo việc sang để xếp giờ**. Chốt: giờ trên lịch = **giờ dự định làm** (dùng cột có sẵn `start_at`, thêm cột `plan_minutes`, null = 60), deadline giữ nguyên; khối mặc định 1 tiếng, kéo mép đổi (bước 30'); trái có mục gập "Kéo thêm việc khác" (Inbox + 14 ngày); chi tiết việc trượt ra đè lên lịch giờ; iPhone thêm lựa chọn "Theo giờ" + chip "🕑 Làm lúc". **Sắp tới → lịch thói quen + sự kiện quan trọng: bàn sau.** Mockup `design/mockup-desktop-2.html` được duyệt (màu khối lịch chỉ theo 2 gam Công việc / Cá nhân) → **đã code**. Lint sạch, build qua, thử bằng demo + Playwright (kéo từ danh sách → 14:00, kéo mép → 15:30, dời khối, mở/đóng chi tiết bằng Esc, kéo từ ma trận → 11:00, Inbox có cột chi tiết, 1024px giữ bố cục cũ, iPhone có tab Theo giờ), audit không lỗi mới. Đã commit + push. Plan: `C:\Users\PC\.claude\plans\t-i-d-ng-app-n-y-mellow-possum.md`.
- **2026-11-15** — Hỏi kỹ về trang Sắp tới mới (lịch định kì GYM/chạy bộ + sinh nhật/kỉ niệm), làm mockup `design/mockup-upcoming-routines.html`. Người dùng duyệt, chọn màu **đất nung**, đổi tên tab thành **Lịch** → đã code (xem checklist Phase 1.5). Lint sạch, build qua, thử bằng demo + Playwright (sáng/tối, 1440/1024/390; Đã làm bằng vòng tròn trên khối, kéo khối định kì 20:00 → 19:00, bỏ qua buổi, mở/đóng cột chi tiết bằng Esc, thêm định kì + sự kiện). Script audit đổi tab "Sắp tới" → "Lịch"; audit không lỗi console, còn 3 thao tác ngẫu nhiên trên dòng việc hết giờ chờ (phần code đó không đổi). Đã commit + push. 👤 Cần chạy SQL mới.
- **2026-12-12** — Người dùng muốn nói để ghi nhanh việc (chủ yếu trên iPhone, tự phân loại sau). Làm mức 1: nút 🎤 dùng nhận giọng nói của trình duyệt. Lint sạch, build qua; thử ở demo bằng giọng nói giả lập (chữ vào ô đúng, báo lỗi khi chặn micro, báo dùng mic bàn phím khi không hỗ trợ). Chưa thử iPhone thật, chưa commit/push. Thêm cấu hình `dynamic-demo` vào `.claude/launch.json`. Theo góp ý: thêm nút 🎤 riêng cạnh nút Thêm việc (bấm 1 lần là nghe), thử ở demo máy tính + 375px đạt.
- **2026-12-12** — Nút 🎤 thử trên iPhone: chạy tốt. Bàn lại Phase 2: người dùng không làm theo giờ → bỏ nhắc giờ, làm **Tiêu điểm hôm nay** + widget. Mockup `design/mockup-focus.html` (ảnh ở `design/shots/`) được duyệt → đã code. Lint sạch, build qua, thử ở demo (375px + 1440px): Giữ việc hôm qua, bỏ/chọn từ bảng gợi ý, chặn việc thứ 4, xong cả 3 → chúc mừng rồi chọn thêm được, chip trong Chi tiết, kéo từ ma trận thả vào dải. Chưa commit/push. 👤 Cần chạy SQL `focus_on`.
- **2026-12-12** — Người dùng chạy SQL `focus_on`; đã commit + push Tiêu điểm. So app với guideline chung mới (`D:\AI Work\guidelines\`), làm mockup `design/mockup-guideline.html` (Hôm nay danh sách, ma trận, chi tiết việc + bảng 15 điểm chưa đúng + điểm đã đúng). Chờ duyệt.
- **2026-12-14** — Người dùng chọn bảng màu A → code giao diện theo guideline (Hôm nay, Tiêu điểm, dòng việc, ma trận, thanh chọn, thanh tab, chi tiết việc, cột trái). Lint sạch, build qua, chụp demo 390px sáng/tối + 1440px (Hôm nay, Lịch, Dự án, Cài đặt). Chưa commit/push.
- **2026-12-14** — Sau 10 câu hỏi: bỏ dấu Gấp ở danh sách, Inbox một chạm, việc treo đỏ dần theo tuần; đã push (c3dbe60). Mockup 4 ý làm app vui hơn (`design/mockup-fun.html`), người dùng duyệt cả 4 → code A (Bắt đầu làm), B (hiệu ứng xong việc), C (ma trận 1 dòng + vạch nhiệt), D (biểu đồ trang Khu vực / Project). Lint sạch, build qua, thử bằng demo (390px + 1440px, sáng/tối). Chưa commit/push. 👤 Cần chạy SQL `dyn_work_logs`.
- **2026-12-16** — Phần "làm app vui hơn" đã push (f21ae1e). Sửa lỗi kéo thả trong ma trận: việc đang cầm bị ô cắt mất (do `overflow-hidden` thêm cho vạch nhiệt) → giờ nổi lên trên, nền đặc; cột ma trận khóa độ rộng `minmax(0,1fr)`. Kéo thử bằng chuột ở demo (1440px sáng/tối, 390px) đều đúng ô. Theo góp ý: dòng việc trong ma trận **bỏ số tuần treo / ngày trễ / giờ / chấm màu**, bên phải chỉ ghi **tên project bằng màu của nó** (lớp `.ptext` trong `index.css` tự chỉnh độ sáng cho đủ tương phản); nền đỏ dần theo tuần vẫn giữ, hạn + treo xem khi rê chuột. Thêm **thanh kéo giữa hai cột** Hôm nay trên máy tính (`components/ui/SplitPane.tsx`, nhớ bằng localStorage `dyn.todaySplit` theo %, mỗi bên tối thiểu 360px, bấm đúp = 50-50, phím ← →). Đã commit + push. Sau đó bỏ luôn chữ "Treo N tuần" ở dòng danh sách (`TaskRow`): chỉ còn màu đỏ đậm dần, rê chuột mới thấy số tuần. Đã push.
- **2026-12-27** — **Mở app nhanh hơn**: trước đây màn hình trắng vì chờ 4 lượt gọi server nối tiếp (làm mới token → `dyn_settings` → `dyn_areas` → tải việc), và mỗi lần quay lại tab thì `SIGNED_IN` làm xóa sạch dữ liệu đã tải. Giờ dùng ngay phiên + bản chụp dữ liệu lần trước (`src/lib/cache.ts`, localStorage `dyn.cache`, xóa khi đăng xuất; đổi kiểu dữ liệu bảng thì tăng `VERSION`), rồi tải bản mới phía sau; `ensureDefaults` chỉ chờ lần đầu trên máy (`dyn.booted`); font vào precache. Đo bằng server giả lập trễ 300ms: mở lại ~2 giây → ~0,2–0,5 giây, quay lại tab không còn nháy trắng, mất mạng vẫn xem được việc. Lint sạch, build qua. Đã commit + push. Chưa thử tài khoản thật.
- *(Ghi chú sự cố nhỏ: mockup đầu từng bị ghi đè nhầm; đã khôi phục thành `mockup-v1-nomnam.html`. Từ nay mỗi phiên bản mockup là một file riêng, không ghi đè.)*

---

## 🤖 Hướng dẫn cho Claude

Nói chuyện bằng **tiếng Việt**; người dùng không phải dev → giải thích đơn giản, đưa lệnh copy-paste được, nói rõ cái gì đã/chưa push. Plan chi tiết ban đầu: `C:\Users\PC\.claude\plans\okay-t-i-mu-n-l-m-rippling-taco.md`. **Cập nhật checklist + nhật ký ở trên mỗi khi xong việc.**

### Lệnh
- `npm run dev` → http://localhost:5190 (**không** dùng 5173: project khác của người dùng chạy ở đó)
- `npm run build` (tsc -b + vite build + service worker) · `npm run lint` (oxlint, phải 0 cảnh báo)
- `npm run audit` → quét UI/UX (font, cỡ chữ, vùng chạm, tương phản) + 3 người dùng ảo dùng thử ở chế độ demo; báo cáo ở `scripts/ux-audit/out/report.md` (cần Chrome; `-- --seed=N` để chạy ngẫu nhiên khác)

### Supabase (dùng chung với Web app1 NAMONEY `fin_*`, Web app2 NomNam)
- Schema chung: **`D:\AI Work\supabase_schema.sql`** (ngoài repo, không có trong git) — phần DyNAMic ở cuối file. Sửa bảng `dyn_*` thì sửa ở đó, giữ idempotent (`if not exists`, `drop policy if exists`). Người dùng tự dán vào SQL Editor; Claude không có (và không được xin) service_role key.
- Mọi bảng tiền tố **`dyn_`**, có `user_id` + RLS "own rows" + `revoke all from anon`.
- **Không** tạo trigger trên `auth.users`. Dữ liệu mặc định tạo ở client: `ensureDefaults()` trong `src/lib/api.ts`.
- URL + publishable key ở `.env`, **commit có chủ đích** (công khai được nhờ RLS). Không bao giờ đưa secret key vào repo/chat.
- Đăng nhập tên + PIN: `src/lib/auth.ts`, chép từ Web app1 — giữ đồng bộ với 2 app kia, **không đổi `EMAIL_DOMAIN`**. Cần "Confirm email" tắt (đang tắt). "Allow new users to sign up" vẫn bật (ảnh hưởng cả 3 app, người dùng tự quyết).
- Kiểm tra nhanh bảng đã tạo chưa: `GET <url>/rest/v1/dyn_tasks?limit=0` với publishable key → `PGRST205` = chưa có; `42501` = đã có (anon bị chặn, đúng ý).

### Quy ước code
- Vite 8 + React 19 + TS 6, Tailwind v4 (`src/index.css`; `btn-*`, `input`, `chip` định nghĩa bằng `@utility`), TanStack Query (optimistic update trong `src/lib/api.ts`), HashRouter, `base: './'`, vite-plugin-pwa `injectManifest` với `src/sw.ts` (tsconfig riêng `tsconfig.sw.json`).
- Không dùng `window.confirm()`/`prompt()` → `ConfirmButton` (bấm 2 lần) hoặc ô nhập tại chỗ.
- Không dùng `crypto.randomUUID` (lỗi trên http LAN) → `newId()` trong `src/lib/tasks.ts`.
- Trình sửa task mở bằng query `?task=<id>` (`useOpenTask`); service worker mở thông báo theo cách này.
- Ngày giờ lưu `timestamptz`; "cả ngày" = `all_day=true` + `due_at` 00:00 giờ địa phương. Logic ngày: `src/lib/dates.ts`.
- Kiểm tra giao diện không cần Supabase thật: script Playwright với backend giả lập (chặn `https://demo.supabase.co`) + `.env.local` tạm (`VITE_SUPABASE_URL=https://demo.supabase.co`) — **xóa `.env.local` sau khi test**.

### Deploy
Push `main` → `.github/workflows/deploy.yml` → GitHub Pages. **Chỉ push khi người dùng yêu cầu.** Repo: https://github.com/hoanganhkiet14021996/DyNAMic (đã push 2026-10-21), app tại https://hoanganhkiet14021996.github.io/DyNAMic/. `gh` CLI chưa cài, push bằng `git` (Git Credential Manager).

### Môi trường
iPhone người dùng: iOS 18.1.1. Nếu web app trên màn hình chính không hiện bàn phím (cả NomNam cũng bị) → khởi động lại iPhone, không phải lỗi code.
Windows 11. Không ghi file nguồn bằng PowerShell `Set-Content`/`Out-File` (thêm BOM, hỏng UTF-8) — dùng Edit/Write.
