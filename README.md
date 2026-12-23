# WorkPulse — Website Quan Sát Tiến Độ Công Việc

Website tĩnh 100% (HTML + CSS + JS thuần, không cần cài npm hay server) gồm **3 góc nhìn đồng bộ**:
- **📊 Tổng quan (Dashboard):** Biểu đồ vòng `%` hoàn thành, 4 thẻ chỉ số, thanh tiến độ theo từng nhánh lớn, danh sách việc cần chú ý / trễ hạn.
- **🧠 Sơ đồ tư duy (MindMap):** Kéo-thả nhánh, zoom, thu gọn/mở rộng, phím tắt `Tab` / `Enter` / `Space`, bảng chi tiết.
- **📋 Bảng Kanban:** Kéo-thả 3 cột *Chưa làm · Đang làm · Xong*, lọc theo nhánh & mức ưu tiên.
- **🔗 Chia sẻ qua Link:** Nén bảng hiện tại vào URL (`#share=...`) để gửi mở xem nhanh trên điện thoại mà không cần database.

## Cách 1: Deploy lên Cloudflare Pages (Nhanh nhất — 30 giây, không cần dòng lệnh)
1. Vào https://dash.cloudflare.com → **Workers & Pages** → **Create** → **Pages** → **Upload assets**.
2. Đặt tên dự án (vd `workpulse`) → **kéo thả nguyên thư mục `workboard_web/`** vào → bấm **Deploy site**.
3. Nhận ngay link `https://workpulse.pages.dev` miễn phí vĩnh viễn!

## Cách 2: Deploy lên Vercel (bằng CLI hoặc kéo thả)
```powershell
cd "c:\Users\lengo\Space\AI Editor\workboard_web"
npx vercel --prod
```
Hoặc push thư mục `workboard_web/` lên GitHub → vào https://vercel.com/new → Import repo là tự động lên sóng.
