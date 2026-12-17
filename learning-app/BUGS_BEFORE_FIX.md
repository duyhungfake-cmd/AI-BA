# BUGS_BEFORE_FIX.md — Báo cáo Lỗi & Điểm Cần Cải Thiện (Bản v1 trước khi sửa)

> File này ghi lại toàn bộ các lỗi giao diện, trải nghiệm (UX) và thiết kế cốt truyện được phát hiện ở phiên bản v1 của **PROTOCOL // AI-BA** trước khi tiến hành nâng cấp lên bản v2.

---

## 1. Lỗi Giao diện & Bố cục (UI / Layout Bugs)

| Mã lỗi | Mức độ | Vị trí | Mô tả lỗi trước khi sửa | Hướng khắc phục (v2) |
| :--- | :---: | :--- | :--- | :--- |
| **BUG-01** | Cao | `learning-app/styles.css` (`.client-header`, `.match-hud`) | Trên màn hình chiều ngang hẹp (~800px), khi trang tự cuộn xuống phần phản hồi cuối trận, thanh `<header>` sticky phía trên hơi che mất cạnh trên của thanh HUD trong trận (`Nút Kỹ năng` / `Thoát trận`). | Bổ sung `scroll-padding-top: 88px`, tăng khoảng thở trên stage và tối ưu chiều cao header gọn hơn. |
| **BUG-02** | Cao | `learning-app/styles.css`, `app.js` (Toàn trang) | **Quá nhiều chữ & bố cục dày đặc:** Nút chọn chế độ, thẻ vụ án, bảng chọn Đặc vụ và Cẩm nang hiển thị quá nhiều dòng mô tả cùng lúc, tạo cảm giác giống trang đọc tài liệu nặng nề thay vì game. | Tăng khoảng trắng (`padding`, `gap`), rút gọn 60–70% lượng chữ trên thẻ, ẩn chi tiết phụ vào mục mở rộng (Progressive Disclosure). |
| **BUG-03** | Cao | `learning-app/app.js` (`.agent-avatar`) | **Thiếu hình ảnh Đặc vụ:** Bản v1 chỉ hiển thị ô chữ viết tắt 2 ký tự (`BR`, `CI`, `SP`, `VI`) thay vì chân dung Đặc vụ phong cách Valorant. | Tạo bộ 8 ảnh chân dung chiến thuật cel-shaded lưu tại `learning-app/assets/agents/` và hiển thị ở Sảnh, Màn chọn Đặc vụ, Hội thoại trong trận và tab `AGENTS`. |

---

## 2. Lỗi Thiết kế Nội dung & Trải nghiệm Chơi (Gameplay / Lore Gaps)

| Mã lỗi | Mức độ | Vị trí | Mô tả lỗi trước khi sửa | Hướng khắc phục (v2) |
| :--- | :---: | :--- | :--- | :--- |
| **BUG-04** | Cao | `learning-app/data/agents-maps.js` | **Thiếu đội hình Đặc vụ:** Bản v1 mới chỉ có 4 Đặc vụ, chưa thể hiện đủ đội hình 4 vai trò chuẩn Valorant (2 Controller · 2 Sentinel · 2 Initiator · 2 Duelist). | Mở rộng lên **đủ 8 Đặc vụ** phủ trọn 4 vai trò: `BRIM-BA`, `VIPER-AI`, `CIPHER-SQL`, `KJ-API`, `SOVA-DATA`, `FADE-DEBUG`, `JETT-PY`, `PHOENIX-MVP`. |
| **BUG-05** | Cao | `learning-app/data/cases.js`, `drills.js`, `app.js` | **Vụ án bị đơn điệu kiểu độc thoại đề bài:** Phần lớn vụ án chỉ có 1 đoạn mô tả sự cố dài một chiều thay vì cảnh các Đặc vụ tranh luận, hỏi nhau kiến thức rồi gọi người chơi tham gia giải đáp. | Viết lại toàn bộ 14 Vụ án và câu hỏi thành **hội thoại bộ đàm (Squad Comms)** ngắn gọn: 2–3 Đặc vụ có ảnh chân dung hỏi đáp qua lại về kiến thức BA–AI rồi trực tiếp gọi biệt danh của bạn vào chốt lời giải. |

---

## 3. Lưu ý Vận hành (Environment Note)

| Mã | Vị trí | Hiện trạng trước khi sửa | Hướng khắc phục |
| :--- | :--- | :--- | :--- |
| **OPS-01** | Local server `http://127.0.0.1:8789` | Server kiểm thử tạm thời bị dừng sau bước QA nên tab đang mở ở `127.0.0.1:8789` sẽ không tải lại được nếu không mở trực tiếp file `index.html`. | Duy trì server cục bộ chạy nền để bạn F5 xem ngay, đồng thời vẫn đảm bảo mở trực tiếp `learning-app/index.html` không cần server hoạt động 100%. |

---

## 4. Ghi nhận Bổ sung trước bản nâng cấp v3 (Phản hồi người dùng)

| Mã | Mức độ | Mô tả vấn đề ở v2 trước khi sửa sang v3 | Hướng khắc phục (v3) |
| :--- | :---: | :--- | :--- |
| **BUG-06** | Cao | **Chỉ có 8 đặc vụ tự vẽ thay vì đủ 30 đặc vụ chính thức:** Bản v2 dùng ảnh tự vẽ AI cho 8 nhân vật giả lập thay vì dùng đủ 30 đặc vụ thật từ `https://playvalorant.com/en-us/agents/`. | Xóa toàn bộ ảnh tự vẽ cũ trong `assets/agents/`, lấy đủ danh sách & link ảnh gốc `cmsassets.rgpub.io` của cả **30 đặc vụ Valorant chính thức** (Astra → Yoru). |
| **BUG-07** | Trung bình | **Nhiều chế độ chơi thừa gây loãng:** Có tới 5 chế độ (`Unrated`, `Competitive`, `Spike Rush`, `Swiftplay`, `Deathmatch`) không cần thiết. | Loại bỏ toàn bộ chế độ thừa, chỉ giữ **1 chế độ duy nhất: `ĐẤU RANK`** để kiểm tra kiến thức & làm bài tập (chọn được phạm vi Tổng hợp hoặc từng mảng). |
| **BUG-08** | Cao | **Thiếu Kho Kiến thức có cấu trúc để học & tra cứu:** Chỉ có Flashcards ngắn rời rạc, chưa có kho bài học đầy đủ gắn thẳng với lộ trình 20 tháng. | Tạo mới `data/knowledge.js` và tab **`KHO KIẾN THỨC`** gồm 20 bài cốt lõi (5 nhóm chuyên đề, tìm kiếm nhanh, code mẫu có nút copy, lỗi hay gặp, đánh dấu Đã nắm và nút nhảy vào Đấu Rank test ngay). |
