Mục tiêu: Ẩn hoàn toàn domain `https://admin.pvtdat.io.vn` khỏi tab Network của trình duyệt trên web phim bằng cách cấu hình first-party proxy (rewrite) qua cùng domain Vercel.

Yêu cầu triển khai:

1. Kiểm tra framework của project:
   - Nếu là Next.js: thêm `rewrites()` trong `next.config.js` / `next.config.mjs`.
   - Nếu là Vite/React/SPA deploy trên Vercel: thêm/cập nhật `rewrites` trong `vercel.json`.
     Cấu hình rule:
   - `source`: `/api/track`
   - `destination`: `https://admin.pvtdat.io.vn/api/analytics/track`
     (Nếu dự án dùng nhiều endpoint con dưới `/api/analytics/`, dùng wildcard `/api/track/:path*` -> `https://admin.pvtdat.io.vn/api/analytics/:path*`).
2. Nếu là Next.js, ưu tiên đọc URL đích từ biến môi trường `process.env.ANALYTICS_API_URL` (fallback về URL cứng chỉ khi cần dev local) để tránh hardcode domain trong code.
3. Tìm toàn bộ chỗ gọi `https://admin.pvtdat.io.vn/api/analytics/track` ở frontend và đổi sang gọi relative path `/api/track` (giữ nguyên method, headers, body).
4. Kiểm tra lại build không lỗi và xác nhận không còn chuỗi `admin.pvtdat.io.vn` nào bị leak trong bundle/code frontend.
