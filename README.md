# markdown-preview

Web app xem trước Markdown, hỗ trợ sơ đồ Mermaid, ERD, công thức KaTeX và bảng GFM. Miễn phí, không cần đăng nhập.

Demo: https://markdown-preview-black-eta.vercel.app

## Tính năng

- Cây thư mục lồng nhau ở thanh bên trái, kéo thả tài liệu vào thư mục.
- Toolbar: tạo mới, Upload `.md`, Import từ URL, Export `.md` / `.html` / `.zip`, Share qua link `/s/<id>`.
- Editor CodeMirror và preview chạy song song. Có 3 chế độ: Code, Song song, Preview.
- Preview zoom 40-300% và toàn màn hình.
- 3 theme: Sáng, Tối, Sepia.
- Tự lưu sau 800ms.

## Công nghệ

Vite, React, TypeScript, Mermaid, CodeMirror, Supabase (database và phiên ẩn danh).

## Chạy local

1. Tạo project Supabase, vào SQL Editor và chạy `supabase/schema.sql`.
2. Vào Authentication -> Sign In / Providers và bật **Allow anonymous sign-ins**.
3. Tạo file `.env`:

   ```bash
   cp .env.example .env
   ```

   Điền `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` (lấy ở Project Settings -> API Keys).
4. Cài và chạy:

   ```bash
   npm install
   npm run dev
   ```

Build production: `npm run build`.

## Lưu ý

- Mỗi trình duyệt có một phiên ẩn danh riêng. Xoá dữ liệu trình duyệt sẽ mất quyền sửa tài liệu cũ, nên dùng Export hoặc Share để giữ bản sao.
- HTML thô trong Markdown bị tắt để tránh XSS trên tài liệu public.
- Khi deploy, cần rewrite mọi đường dẫn về `index.html` (đã có `vercel.json`).

## Tác giả

[sinhnguyen777](https://github.com/sinhnguyen777)
