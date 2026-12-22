# Self-hosted analytics

Astro tải `/tracker.js` từ chính domain profile bằng public site key trong
`src/layouts/BaseLayout.astro`. Tracker gửi sự kiện đến `/api/track`; route Astro
chuyển request đến API của Admin. Có thể đặt `ANALYTICS_API_URL` trên server
Astro để đổi URL đích; mặc định là endpoint Admin production. Khi đổi site key
hoặc URL API, deploy lại profile để áp dụng thay đổi.

To enable **Delete** in Analytics → Manage sites, apply
`supabase/migrations/010_analytics_site_delete.sql` after migration 009. The CMS
asks for confirmation and only deletes a site with no analytics records. If a
site has traffic, use **Disable** to stop recording while keeping its history.
Mở **Analytics** (`/analytics`) trong CMS để xem dữ liệu. Trang Analytics yêu cầu
tài khoản admin/editor; mục Traffic trong Dashboard dẫn đến trang này.

## Thiết lập thử nghiệm

1. Sao lưu Supabase. Chạy các migration hiện có theo thứ tự, sau đó chạy
   `supabase/migrations/009_analytics.sql` bằng Supabase SQL Editor. Migration
   chỉ thêm bảng/function, không thay các bảng hiện có. Để khôi phục, tắt API
   và khôi phục bản sao lưu; xóa bảng analytics sẽ làm mất dữ liệu của chúng.
2. Trên Admin server, cấu hình `NEXT_PUBLIC_SUPABASE_URL` (đã có),
   `SUPABASE_SERVICE_ROLE_KEY` và `ANALYTICS_HASH_SECRET` (chuỗi ngẫu nhiên bí
   mật ít nhất 32 ký tự). Không dùng prefix `NEXT_PUBLIC_` cho hai secret.
   Đổi hash secret sẽ tạo các visitor/session mới trong thống kê.
3. Tạo site ở **Analytics → Manage sites** hoặc bằng SQL Editor với hostname thực, viết thường, không gồm scheme,
   path hoặc port. Mỗi site có một hostname chính xác. Site key là công khai:

   ```sql
   insert into public.analytics_sites (name, domain)
   values ('My site', 'example.com')
   returning site_key;
   ```

   Bật/tắt bằng `update public.analytics_sites set enabled = false where
   domain = 'example.com';` (đổi `false` thành `true` để bật lại). Local có
   thể đăng ký `localhost` riêng; origin kiểm tra hostname, không phân biệt port.
4. Chạy Admin bằng `npm run dev:admin` (cổng 3001), và Astro bằng `npm run dev`
   với Node theo `.nvmrc`. Portfolio đã gắn tracker và public site key trong
   `BaseLayout.astro`; nếu dùng site khác, cập nhật site key và
   `ANALYTICS_API_URL`, rồi deploy Astro. Đặt các biến server trong môi trường Admin.
   Không đưa service-role key vào Astro hay client bundle.

Snippet tương đương, thay placeholder bằng giá trị thực:

```html
<script defer src="/tracker.js" data-site-id="PUBLIC_SITE_KEY"></script>
```

Kiểm tra một hard load và reload tạo hai bản ghi; gửi lại cùng event ID chỉ tạo
một bản ghi và không tăng bộ đếm session. Thử site bị tắt, origin sai, payload
sai và anonymous SELECT; kiểm tra API lỗi không ảnh hưởng trang. Kiểm tra cả
quyền `anon`/`authenticated` trực tiếp trên Supabase trước khi triển khai. Nếu
thiếu database thử nghiệm, các kiểm thử này chưa được coi là đạt.

Sau khi chạy migration, có thể chạy `supabase/tests/analytics_smoke.sql` trong
SQL Editor để kiểm tra RLS, quyền cơ bản, insert và duplicate của function.
Script dùng dữ liệu giả trong transaction rồi rollback; nó không thay thế kiểm
thử API, đăng nhập CMS hay tracker trong browser.

## Giới hạn và quyền riêng tư

Tracker dùng localStorage cho visitor và sessionStorage cho session, tạo session
mới sau 30 phút không có pageview trong tab. Nó tôn trọng Do Not Track, Global
Privacy Control và `window.analyticsOptOut = true` đặt trước script. Storage bị
chặn thì ID chỉ tồn tại trong lần tải trang. Tracker chỉ chạy khi browser có
nguồn ngẫu nhiên an toàn. Astro hiện dùng full navigation; chưa hỗ trợ Astro
ClientRouter, nên phải bổ sung và kiểm thử nếu sau này bật client navigation.

Tracker gửi path và title, hostname referrer, loại thiết bị; server bỏ query và
fragment khỏi path và chỉ lưu hostname referrer. Đường dẫn và tiêu đề vẫn có
thể chứa dữ liệu cá nhân: không bật trên trang có thông tin nhạy cảm trong các
trường này. Không lưu IP, nội dung biểu mẫu hoặc user-agent. Bộ lọc bot cơ bản
không hoàn hảo. Site key và Origin không phải xác thực mạnh: client giả mạo vẫn
có thể gửi dữ liệu. Database giới hạn 600 event mới/site/phút trên mọi instance;
cần bổ sung bảo vệ theo IP tại edge trước production để hạn chế spam và tránh
một nguồn làm cạn quota toàn site. API không thử lại event. Dashboard đọc dữ liệu
trên server sau khi xác thực; khoảng ngày được giới hạn ở 90 ngày và 20.000
pageview để tránh thống kê thiếu chính xác. Chọn khoảng ngắn hơn nếu vượt giới hạn.

Chưa có tác vụ xóa dữ liệu tự động. Chủ hệ thống phải xác nhận thời hạn lưu,
thiết lập lịch xóa và backup, chính sách consent/opt-out, privacy notice, quota
Supabase và kiểm thử hiệu năng trước khi dùng production. Chưa đo Lighthouse,
LCP, INP hoặc CLS. Cần hoàn tất các bước kiểm thử và vận hành trước production.
