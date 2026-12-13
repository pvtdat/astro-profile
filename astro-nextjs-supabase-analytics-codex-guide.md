# Implementation Guide: Self-hosted Website Analytics
## Dành cho Codex — Astro + Next.js + Supabase

> Mục tiêu: triển khai hệ thống analytics first-party để thay thế GoatCounter, dùng Astro làm frontend, Next.js làm API/dashboard và Supabase PostgreSQL làm nơi lưu trữ. Tracking phải bất đồng bộ, nhẹ, không được làm chậm hoặc ảnh hưởng việc render/navigating website.
>
> **Nguyên tắc quan trọng:** Đây là hướng dẫn triển khai trong repository hiện có. Trước khi sửa code, Codex phải khảo sát cấu trúc dự án, conventions, cách deploy và Supabase hiện tại. Không tự ý tạo lại ứng dụng, thay framework, thay database hoặc ghi đè cấu hình đang chạy.

---

## 1. Kết quả cần đạt

Triển khai một hệ thống có các thành phần:

1. **Astro tracking snippet**: nhúng bằng một thẻ `<script defer>`, tự ghi nhận pageview.
2. **Tracking SDK**: JavaScript thuần, nhỏ, không phụ thuộc framework hoặc thư viện analytics lớn.
3. **Next.js API**: tiếp nhận event, xác thực site, validate và rate-limit ở mức phù hợp.
4. **Supabase PostgreSQL**: lưu sites, visitors, sessions, pageviews và dữ liệu tổng hợp nếu thực sự cần.
5. **Dashboard quản trị**: xem tổng views, visitors, sessions, xu hướng theo thời gian, trang phổ biến, referrer và thiết bị.
6. **Multi-site**: một hệ thống có thể theo dõi nhiều website, mỗi website có site key riêng.
7. **Privacy/security**: không thu thập dữ liệu nhạy cảm; không expose Supabase service-role key; có chính sách retention và quyền truy cập rõ ràng.

Mặc định triển khai **multi-site cho một chủ sở hữu/nhóm quản trị**. Không triển khai SaaS multi-tenant, billing hoặc public signup trừ khi repository hoặc yêu cầu hiện tại đã có các chức năng đó.

---

## 2. Quy tắc làm việc của Codex

### Bắt buộc khảo sát trước khi code

- Đọc `README`, `AGENTS.md` (ở root và các thư mục liên quan), `package.json`, lockfile và cấu hình build/deploy.
- Xác định Astro app và Next.js app nằm trong cùng repo hay các repo riêng.
- Xác định package manager đang dùng; giữ nguyên package manager và lockfile.
- Tìm cấu hình Supabase hiện tại, migrations, generated types, auth và RLS policies.
- Kiểm tra cách quản lý environment variables ở local, preview và production.
- Kiểm tra Astro routing: static pages, SSR, ClientRouter/View Transitions hoặc cách điều hướng client-side hiện có.
- Kiểm tra Next.js version và router đang dùng (App Router hay Pages Router).
- Không sửa các phần không liên quan. Không xóa hoặc thay thế bảng Supabase hiện có.
- Nếu frontend và backend ở hai repository, tạo phần triển khai tương ứng ở đúng repository; không giả định monorepo.

### Sau khảo sát

1. Tóm tắt cấu trúc hiện tại và kế hoạch thay đổi.
2. Liệt kê các file sẽ thêm/sửa.
3. Triển khai theo từng phần nhỏ, phù hợp conventions hiện có.
4. Tạo migration có thể chạy lặp an toàn khi phù hợp; không chạy destructive migration.
5. Chạy lint, typecheck, test và build theo scripts thực tế trong repository.
6. Báo cáo chính xác lệnh đã chạy, kết quả, các bước cấu hình còn cần người dùng thực hiện.

Nếu thiếu thông tin về domain deploy hoặc auth, dùng placeholder trong tài liệu/env example; không tự bịa domain, key hoặc thông tin production.

---

## 3. Kiến trúc mục tiêu

```text
Visitor browser
    |
    | loads Astro HTML/CSS normally
    |
    +-- tracker.js (defer, small, first-party if possible)
             |
             | async POST; never block render/navigation
             v
       Next.js tracking API
             |
             | validate payload, site key/domain, rate limit
             v
       Supabase PostgreSQL
             |
             +-- analytics_sites
             +-- analytics_pageviews
             +-- analytics_visitors
             +-- analytics_sessions
             |
             v
       Next.js protected dashboard/API
```

### Quy tắc hiệu năng

- Tracking không được là dependency của render.
- Không `await` tracking request trong luồng khởi tạo trang hoặc điều hướng.
- Không dùng synchronous XHR.
- Không tải dashboard/chart libraries trên website Astro.
- Không tải tracking script từ một CDN bên thứ ba nếu có thể serve từ domain first-party hoặc analytics subdomain do chủ sở hữu kiểm soát.
- Script dùng `defer`; nếu cần khởi tạo sau khi trang đã tương tác thì cân nhắc `requestIdleCallback` với fallback, nhưng không được làm mất pageview.
- Không gửi request lặp khi Astro client-side navigation phát nhiều lifecycle events.
- API lỗi, timeout hoặc bị chặn phải không ảnh hưởng website.
- Không đặt mục tiêu hiệu năng chưa đo thành cam kết. Đo trước/sau bằng Lighthouse và DevTools.

---

## 4. Database schema đề xuất

Codex phải kiểm tra schema hiện tại trước khi tạo migration. Dùng prefix `analytics_` để tránh xung đột.

### 4.1 `analytics_sites`

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK, default gen_random_uuid() |
| name | text | Tên website |
| domain | text | Hostname chuẩn hóa, unique khi phù hợp |
| site_key | text | Public identifier ngẫu nhiên, unique; không phải secret |
| enabled | boolean | default true |
| created_at | timestamptz | default now() |

Không lưu secret admin trong client. Site key chỉ dùng để nhận diện site, không phải cơ chế xác thực đủ mạnh.

### 4.2 `analytics_visitors`

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| site_id | uuid | FK analytics_sites |
| visitor_key_hash | text | Hash của visitor ID do client tạo |
| first_seen_at | timestamptz | |
| last_seen_at | timestamptz | |
| created_at | timestamptz | |

Unique index: `(site_id, visitor_key_hash)`.

Không lưu raw IP để tạo visitor ID. Nếu cần chống abuse, ưu tiên rate limiting ở edge/API gateway. Nếu có xử lý IP tạm thời, không persist trừ khi có lý do rõ ràng, chính sách và thời hạn xóa.

### 4.3 `analytics_sessions`

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| site_id | uuid | FK |
| visitor_id | uuid | FK |
| session_key_hash | text | Hash session ID |
| started_at | timestamptz | |
| last_seen_at | timestamptz | |
| landing_path | text | Path, không gồm query string mặc định |
| pageviews | integer | default 0 |

Unique index: `(site_id, session_key_hash)`.

Session timeout mặc định: 30 phút không hoạt động. Nếu session hết hạn, tạo session mới. Cần ghi rõ định nghĩa này trong dashboard/docs.

### 4.4 `analytics_pageviews`

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| site_id | uuid | FK |
| visitor_id | uuid nullable | FK |
| session_id | uuid nullable | FK |
| event_id | uuid | Idempotency key từ client |
| path | text | URL path đã chuẩn hóa |
| page_title | text nullable | Giới hạn độ dài |
| referrer_host | text nullable | Chỉ lưu hostname, nếu có |
| device_type | text nullable | desktop/mobile/tablet/unknown |
| browser | text nullable | Nhận diện tối giản hoặc bỏ qua |
| country_code | text nullable | Chỉ khi có nguồn đáng tin cậy từ proxy/edge |
| created_at | timestamptz | server timestamp |

Unique index: `(site_id, event_id)` để chống ghi trùng khi retry. Index cho `(site_id, created_at)`, `(site_id, path, created_at)`, `(site_id, session_id)`.

Không lưu query string mặc định vì có thể chứa email, token hoặc dữ liệu cá nhân. Không lưu full referrer URL; chỉ hostname. Không lưu nội dung form, fragment hoặc dữ liệu nhập của người dùng.

### 4.5 Tổng hợp dữ liệu

Không bắt buộc tạo `analytics_daily_stats` ở giai đoạn đầu. Với quy mô nhỏ/vừa, query có index và giới hạn date range là đủ. Nếu cần tối ưu sau này, dùng SQL view/materialized view hoặc scheduled aggregation có cơ chế refresh rõ ràng.

**Không cập nhật một dòng daily counter cho mọi pageview nếu nó tạo contention.** Chỉ thêm aggregation khi đo được vấn đề hiệu năng.

---

## 5. Supabase security

- Dùng Supabase server client trong Next.js API.
- `SUPABASE_SERVICE_ROLE_KEY` chỉ ở server runtime; tuyệt đối không có prefix `NEXT_PUBLIC_`, không đưa vào Astro bundle, HTML hoặc tracker.
- Bật RLS cho các bảng analytics.
- Public/anonymous role không được `SELECT`, `UPDATE`, `DELETE` trực tiếp các bảng analytics.
- Dashboard chỉ đọc dữ liệu sau khi xác thực admin/user được phép.
- Các thao tác ghi chỉ thực hiện qua Next.js API server-side.
- Nếu dùng service role để bypass RLS, API phải tự xác thực và authorize trước khi truy vấn.
- Không coi `site_key` là bí mật. Kết hợp domain allowlist, validation, rate limit và chống replay/duplicate.
- Không cho phép client gửi `site_id` tùy ý rồi truy cập dữ liệu site khác.
- Tạo index và FK hợp lý; migration phải có rollback note hoặc hướng khôi phục.
- Không cấp quyền rộng hơn cần thiết.

Nếu dự án đã có Supabase Auth/RLS conventions, tích hợp theo mô hình sẵn có thay vì tạo auth song song.

---

## 6. Tracking script

### 6.1 Cách nhúng vào Astro

Đề xuất snippet:

```html
<script
  defer
  src="https://ANALYTICS_HOST/tracker.js"
  data-site-id="PUBLIC_SITE_KEY"
></script>
```

Thay `ANALYTICS_HOST` và `PUBLIC_SITE_KEY` bằng giá trị thực khi deploy. Nếu Next.js app có thể serve static asset tại `/tracker.js`, ưu tiên dùng cùng origin analytics backend hoặc domain first-party phù hợp.

Không nhúng Supabase URL/key hoặc service-role key vào snippet.

### 6.2 Hành vi cần có

- Tạo visitor ID ngẫu nhiên bằng `crypto.randomUUID()` nếu trình duyệt hỗ trợ; fallback an toàn.
- Lưu visitor ID bằng localStorage hoặc cookie first-party theo chính sách privacy đã chọn.
- Tạo session ID; hết hạn sau 30 phút không hoạt động.
- Tạo event ID mới cho mỗi pageview.
- Gửi path, title, referrer hostname, device type ở mức tối thiểu.
- Bỏ query string và hash mặc định.
- Không thu thập PII, form values, nội dung trang riêng tư hoặc dữ liệu nhạy cảm.
- Dùng `fetch` bất đồng bộ với `keepalive: true`; fallback `navigator.sendBeacon` nếu phù hợp với payload/API.
- Có timeout/giới hạn payload; không retry vô hạn.
- Có thể retry tối đa một lần cho lỗi mạng transient, sử dụng cùng `event_id` để idempotency.
- Bỏ qua request nếu site disabled hoặc script thiếu site ID.
- Không gửi pageview nếu `navigator.doNotTrack`/Global Privacy Control được bật nếu chính sách sản phẩm chọn tôn trọng các tín hiệu này; ghi rõ hành vi trong docs.
- Hỗ trợ opt-out rõ ràng nếu cần, ví dụ `window.analyticsOptOut = true` trước khi script khởi chạy.

### 6.3 Astro client-side navigation

Nếu website dùng Astro ClientRouter/View Transitions, tracking phải ghi nhận cả lần tải đầu và mỗi lần điều hướng thành công.

- Đọc phiên bản Astro đang dùng và chọn lifecycle event chính thức phù hợp với phiên bản đó.
- Tránh đăng ký handler nhiều lần.
- Có cơ chế deduplicate theo URL + navigation lifecycle/event ID, không dùng cách chặn pageview hợp lệ chỉ vì URL giống nhau nếu user thực sự điều hướng lại.
- Nếu website chỉ dùng full-page navigation, không cần thêm listener SPA.
- Viết test/manual test cho cả hard navigation và client-side navigation.

### 6.4 Kích thước và tải

- Viết tracker bằng JavaScript thuần, không thêm React/Vue hoặc analytics SDK lớn.
- Mục tiêu ban đầu: dưới 5 KB gzip nếu khả thi; báo cáo kích thước thực tế sau build.
- Không tải polyfill lớn chỉ để hỗ trợ trình duyệt cũ.
- Không thêm CSS, font hoặc ảnh.
- Không can thiệp layout hoặc DOM ngoài việc đọc metadata cần thiết.

---

## 7. Next.js API

Dùng router hiện có. Với App Router, ưu tiên Route Handlers; với Pages Router, dùng API Routes.

### 7.1 Endpoint ghi event

`POST /api/analytics/track`

Payload đề xuất:

```json
{
  "siteId": "PUBLIC_SITE_KEY",
  "eventId": "uuid",
  "visitorId": "random-client-id",
  "sessionId": "random-client-session-id",
  "path": "/articles/example",
  "title": "Example article",
  "referrer": "https://search.example/",
  "deviceType": "desktop"
}
```

Server phải:

1. Kiểm tra method, content type và giới hạn body size.
2. Validate schema và giới hạn độ dài từng field.
3. Tìm site theo site key, kiểm tra `enabled`.
4. Kiểm tra `Origin`/`Referer` theo domain allowlist khi browser gửi; xử lý trường hợp header không có một cách thận trọng, không dựa vào CORS như cơ chế bảo mật duy nhất.
5. Chuẩn hóa path; loại query/hash.
6. Chuẩn hóa referrer thành hostname.
7. Tạo hash visitor/session ID ở server trước khi lưu.
8. Tính timestamp ở server; không tin timestamp client.
9. Upsert visitor/session theo unique key.
10. Insert pageview với idempotency key; duplicate event không làm tăng count.
11. Trả response nhỏ, ví dụ `204 No Content` khi thành công.
12. Không trả thông tin database/internal errors cho client.

### 7.2 Chống abuse

- Rate limit theo site và tín hiệu request phù hợp. Nếu deploy trên serverless, không dùng in-memory Map làm rate limiter production vì instance không chia sẻ state.
- Có thể dùng rate-limit provider/Redis/edge platform nếu đã có; nếu chưa, tạo interface để thay thế sau.
- Giới hạn payload và request frequency.
- Kiểm tra domain allowlist.
- Không tin device/browser/country do client gửi. Country chỉ lấy từ trusted proxy header nếu hosting provider hỗ trợ và đã cấu hình.
- Bot filtering ban đầu có thể lọc known bot user-agent và bất thường cơ bản; ghi rõ đây không phải bot detection hoàn hảo.
- Không dùng fingerprinting canvas/audio/font hoặc kỹ thuật theo dõi xâm lấn.

### 7.3 Endpoint dashboard

Các endpoint đọc dữ liệu phải yêu cầu đăng nhập và authorization:

- `GET /api/analytics/sites`
- `GET /api/analytics/overview?siteId=...&from=...&to=...`
- `GET /api/analytics/timeseries?siteId=...&from=...&to=...`
- `GET /api/analytics/top-pages?siteId=...&from=...&to=...`
- `GET /api/analytics/referrers?siteId=...&from=...&to=...`
- `GET /api/analytics/devices?siteId=...&from=...&to=...`
- `GET /api/analytics/realtime?siteId=...`

Validate date range, timezone và site authorization. Giới hạn tối đa date range và số rows trả về. Không expose dữ liệu analytics qua endpoint public.

---

## 8. Định nghĩa metrics

Dashboard phải ghi rõ cách tính để tránh hiểu nhầm:

- **Pageviews**: số pageview events hợp lệ, sau khi loại duplicate theo `event_id` và bot theo quy tắc đã công bố.
- **Unique visitors**: số visitor ID khác nhau trong date range. Đây là ước tính dựa trên first-party identifier, không phải số người thật tuyệt đối.
- **Sessions**: số session bắt đầu trong date range; session mới sau 30 phút không hoạt động.
- **Pages per session**: pageviews / sessions.
- **Top pages**: group theo normalized path.
- **Referrers**: group theo referrer hostname; direct traffic hiển thị là Direct/None.
- **Realtime visitors**: số visitor/session có `last_seen_at` trong cửa sổ gần đây, ví dụ 5 phút. Ghi nhãn “active in last 5 minutes”, không gọi là số online chính xác.
- **Daily trend**: thống nhất timezone (mặc định UTC hoặc timezone cấu hình của site). Hiển thị timezone trong dashboard.

Không cộng dồn unique visitors theo ngày để suy ra unique visitors của tháng; phải tính distinct trên toàn date range.

---

## 9. Dashboard UI

Tích hợp theo UI framework, component library và style conventions đang có. Không dựng một design system mới nếu dự án đã có.

### Trang tổng quan

- Site selector.
- Date range: 24 giờ, 7 ngày, 30 ngày, custom.
- Cards: Pageviews, Unique visitors, Sessions, Pages/session.
- Timeseries chart.
- Top pages.
- Referrers.
- Devices.
- Realtime active sessions (nếu dữ liệu đủ).

### Trạng thái UI

- Loading skeleton.
- Empty state khi chưa có dữ liệu.
- Error state có retry.
- Hiển thị timezone và định nghĩa realtime.
- Responsive mobile/desktop.
- Không đưa dashboard bundle vào Astro public pages.

### Quản lý site

- Tạo site: name + domain.
- Hiển thị site key sau khi tạo.
- Cho phép disable/enable site.
- Không hiển thị secret vì site key không phải secret.
- Domain phải normalize và validate.

---

## 10. Environment variables

Tạo/cập nhật `.env.example` với placeholder, không ghi secret thật.

Tên biến cần điều chỉnh theo conventions dự án:

```dotenv
# Next.js server only
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=

# Analytics
ANALYTICS_ALLOWED_ORIGINS=
ANALYTICS_SESSION_TIMEOUT_MINUTES=30
ANALYTICS_REALTIME_WINDOW_MINUTES=5
ANALYTICS_MAX_BODY_BYTES=8192

# Existing auth/session configuration should be reused.
```

- Không dùng `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY`.
- Nếu dùng anon key ở browser cho mục đích khác, vẫn phải giữ RLS đúng; tracker không cần Supabase key.
- Không commit `.env`, production secrets hoặc service-role key.
- Nếu dùng Supabase server client với cookie auth cho dashboard, tách client theo server/browser như tài liệu phiên bản Supabase SSR hiện tại của dự án.

---

## 11. Testing checklist

### Unit/integration

- Payload hợp lệ được ghi nhận.
- Payload sai schema bị từ chối.
- Site key không tồn tại/disabled bị từ chối.
- Domain không hợp lệ bị từ chối theo policy.
- Duplicate `event_id` không tạo pageview thứ hai.
- Visitor/session upsert đúng.
- Session hết hạn sau 30 phút inactivity.
- Query range không hợp lệ bị từ chối.
- User không có quyền không đọc được dashboard API.
- Public role không đọc trực tiếp bảng analytics.
- Không có service-role key trong built client assets.

### Browser/manual

- Hard load một trang: ghi đúng một pageview.
- Reload: ghi pageview mới.
- Điều hướng Astro client-side: mỗi navigation thành công ghi đúng một pageview.
- Back/forward: hành vi nhất quán.
- Tắt analytics API: website vẫn render và điều hướng bình thường.
- Chặn tracker bằng ad blocker: website vẫn hoạt động.
- Network chậm: không làm chậm nội dung chính.
- Mobile và desktop đều hoạt động.

### Performance

Đo trước/sau trên cùng môi trường và cùng trang:

- Lighthouse Performance.
- LCP, INP, CLS.
- TBT (chủ yếu là lab metric).
- Transfer size của tracker (compressed).
- Số request và thời gian request tracking.
- Kiểm tra tracker không tạo long task đáng kể.

Mục tiêu thiết kế:
- Tracker dưới 5 KB gzip nếu khả thi.
- Không có render-blocking request do analytics.
- Không làm tăng layout shift.
- Không chờ API response để hiển thị trang.

Không tuyên bố “không ảnh hưởng hiệu năng” nếu chưa đo. Ghi lại kết quả thực tế.

---

## 12. Privacy và vận hành

- Cung cấp privacy notice mô tả analytics, visitor/session identifier và thời hạn lưu trữ.
- Chọn và ghi rõ chính sách consent/opt-out theo yêu cầu pháp lý và đối tượng người dùng.
- Không thu thập dữ liệu nhạy cảm hoặc nội dung người dùng nhập.
- Có retention policy; ví dụ raw pageviews 6–12 tháng, sau đó xóa hoặc aggregate — thời hạn phải được chủ hệ thống xác nhận.
- Có migration và hướng dẫn backup.
- Có log server-side ở mức cần thiết; không log raw visitor IDs hoặc payload có dữ liệu cá nhân.
- Có thể thêm health check cho API.
- Theo dõi lỗi insert và tỷ lệ request bị từ chối.
- Nếu dùng Supabase free/limited tier, kiểm tra quota, storage, egress, database compute và giới hạn connection hiện hành trước khi production.

---

## 13. Thứ tự triển khai

### Phase 0 — Repository audit
- Khảo sát Astro, Next.js, Supabase, auth, deployment.
- Đưa ra kế hoạch và danh sách file.

### Phase 1 — Database
- Migration cho analytics tables, constraints, indexes, RLS.
- TypeScript types.
- Kiểm tra migration và quyền truy cập.

### Phase 2 — Tracking API
- Validation, domain allowlist, idempotency, upsert visitor/session, insert pageview.
- Tests cho success/error/security.

### Phase 3 — Tracker
- JavaScript thuần, script loader, pageview tracking.
- Astro integration và client navigation.
- Kiểm tra bundle size.

### Phase 4 — Dashboard API/UI
- Auth-protected endpoints.
- Overview, timeseries, top pages, referrers, devices, realtime.
- Loading/empty/error states.

### Phase 5 — Hardening
- Rate limit production phù hợp môi trường deploy.
- Bot filtering cơ bản.
- Privacy/retention.
- Performance measurement.
- Deployment documentation.

Không làm phase dashboard trước khi tracking data path hoạt động và được test.

---

## 14. Definition of Done

Chỉ coi là hoàn thành khi:

- [ ] Astro có thể nhúng tracker bằng một snippet.
- [ ] Tracker ghi pageview đúng cho full navigation và Astro client-side navigation (nếu dùng).
- [ ] Tracker không block render/navigation.
- [ ] API validate payload và site/domain.
- [ ] Duplicate event được xử lý idempotent.
- [ ] Supabase RLS và quyền truy cập được kiểm tra.
- [ ] Không có service-role key trong client bundle.
- [ ] Dashboard yêu cầu authentication.
- [ ] Metrics có định nghĩa rõ ràng.
- [ ] Tests, lint, typecheck, build đã chạy và kết quả được báo cáo.
- [ ] Đã đo performance trước/sau hoặc ghi rõ chưa thể đo.
- [ ] Có hướng dẫn env, migration, deploy, tạo site và nhúng script.
- [ ] Có privacy/retention notes.

---

## 15. Yêu cầu đầu ra cuối cùng từ Codex

Khi hoàn tất, hãy trả về:

1. Tóm tắt kiến trúc đã triển khai.
2. Danh sách file tạo mới/thay đổi.
3. SQL migration và cách chạy trên Supabase.
4. Environment variables cần cấu hình (chỉ tên biến, không in secret).
5. Cách tạo site và lấy public site key.
6. Snippet chính xác để nhúng vào Astro.
7. Cách chạy local và deploy production.
8. Kết quả lint/typecheck/test/build.
9. Kích thước tracker thực tế sau gzip.
10. Kết quả đo performance trước/sau nếu có.
11. Những giới hạn còn tồn tại và việc cần chủ hệ thống xác nhận.

**Bắt đầu bằng repository audit. Không được giả định cấu trúc repo hoặc tự ý thay đổi kiến trúc hiện hữu.**
