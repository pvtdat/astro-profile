# Astro Profile

Profile/portfolio page được xây dựng bằng Astro và có thể deploy miễn phí lên GitHub Pages.

## Chạy local

Yêu cầu Node.js `>=22.23.4` (phiên bản ghi trong `.nvmrc`). Nếu dùng nvm:

```bash
nvm install 22.23.4
nvm use 22.23.4
```

```bash
npm install
npm run dev
```

Mở địa chỉ được Astro hiển thị, mặc định thường là:

```text
http://localhost:4321
```

## Build production

```bash
npm run build
npm run preview
```

## Supabase requests

Astro đọc cấu hình từ `.env` ở thư mục gốc, độc lập với `apps/admin/.env`.
Đặt `PUBLIC_SUPABASE_URL` và `PUBLIC_SUPABASE_PUBLISHABLE_KEY` trỏ đến cùng
project Supabase của Admin CMS (tương ứng với hai biến `NEXT_PUBLIC_SUPABASE_*`
trong admin), rồi khởi động lại `npm run dev`. Khi deploy, cấu hình hai biến
`PUBLIC_SUPABASE_*` trong môi trường frontend trước khi build/deploy.

Public portfolio dùng timeout 10 giây và thử lại một lần cho lỗi mạng, timeout
hoặc HTTP 408/429/500/502/503/504. Các request cùng query được gộp và kết quả
được cache 60 giây. Nếu upstream tạm lỗi, dữ liệu đã đọc thành công được dùng
thêm tối đa 5 phút; response rỗng thành công vẫn cập nhật cache bình thường.
Lỗi quyền truy cập/schema không được thử lại hay che bằng cache cũ.

Chạy kiểm thử xử lý request bằng `npm run test:supabase`.

## Nội dung cần chỉnh sửa

- `src/data/profile.ts`: thông tin cá nhân mặc định, email, CV và mạng xã hội.
- Tên, chức danh, tiêu đề/mô tả “Định hướng hiện tại”, avatar, chỉ số kinh nghiệm/lĩnh vực và từ khóa Hero: quản lý tại `/hero` trong Admin CMS sau khi chạy migrations `007` và `011`. Xem `apps/admin/README.md`.
- Nhóm công nghệ/kỹ năng: quản lý tại `/skills` trong Admin CMS sau khi chạy `supabase/migrations/008_skill_groups.sql`.
- `src/data/experience.ts`: kinh nghiệm làm việc.
- `src/data/projects.ts`: các dự án.
- `public/avatar-placeholder.jpg`: avatar ban đầu được tham chiếu trong dữ liệu seed của Hero; có thể thay bằng URL hoặc upload trong Admin CMS.
- `public/cv.pdf`: thêm CV nếu muốn hiển thị nút xem CV.

## Deploy GitHub Pages

1. Tạo repository trên GitHub.
2. Push toàn bộ source code lên nhánh `main`.
3. Vào `Settings > Pages`.
4. Chọn `Source: GitHub Actions`.
5. Workflow `.github/workflows/deploy.yml` sẽ tự động build và deploy.

`astro.config.mjs` tự xác định tên repository từ biến môi trường GitHub Actions, nên hỗ trợ cả:

- `username.github.io`
- Repository dạng `profile`, `portfolio`, v.v.
