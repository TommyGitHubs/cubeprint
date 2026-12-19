# Iso Studio

Vẽ sơ đồ system design kiểu isometric 3D (khối lục giác, DB hình trụ, điện thoại trên bệ,
chấm packet chạy dọc dây), có nhiều page như draw.io và chế độ Present đi từng step.

**HTML + JS thuần, không build, không cài thư viện.** Chỉ cần Node ≥ 20.

```bash
npm run dev        # mở http://127.0.0.1:5173
npm run validate   # kiểm tra diagrams/*.json và components/*.js
```

## Cách dùng

| Việc | Làm thế nào |
|---|---|
| Thêm khối | Kéo từ thư viện bên trái vào canvas, hoặc bấm vào ô |
| Nối dây | Phím **C**, bấm khối A rồi khối B (giữ Shift để nối liên tiếp) |
| Vùng / nhãn | Phím **R** kéo trên lưới · phím **T** bấm để đặt nhãn |
| Sửa | Chọn rồi chỉnh ở tab **Inspect**; double-click để sửa label |
| Page | Tab dưới canvas, **+ Page**, double-click để đổi tên |
| Step | Tab **Steps**: thêm step, chọn step rồi thêm khối → khối xuất hiện ở step đó |
| Trình chiếu | **▶ Present** (phím P), ← → để chuyển step, Esc để thoát |
| Xuất ảnh | **⇪ Export ▾** → SVG, PNG, JPG hoặc PDF (mặc định có grid; bỏ tick *Include grid* để tắt) |

Mọi thay đổi tự lưu vào `diagrams/<tên>.json`.

## Dùng trong team (qua git)

Mỗi người tự chạy editor trên máy mình; sơ đồ được chia sẻ qua repo git này. Không có server chung.

1. Cài [Node ≥ 20](https://nodejs.org), rồi `git clone` repo và `npm run dev`.
2. Mở `http://127.0.0.1:5173` (hoặc `localhost:5173`). Không cần `npm install`.
3. Vẽ xong: `npm run validate`, rồi commit file trong `diagrams/` và mở pull request như code bình thường.
4. Trước khi sửa một sơ đồ người khác cũng đang sửa, `git pull` trước. Mỗi node/link nằm trên một dòng
   (`iso/format.js`), nên conflict thường nhỏ và sửa tay được; sửa xong chạy `npm run validate -- --format`.

Lưu ý:
- Server chỉ nghe `127.0.0.1`, đồng nghiệp **không** mở được editor của bạn qua mạng — gửi họ link PR hoặc file SVG.
- Server từ chối request đến từ trang web khác (kiểm tra `Host`/`Origin`, lệnh ghi phải có header `X-Iso-Studio: 1`).
  Script tự viết muốn ghi qua API thì thêm header đó; còn sửa file `diagrams/*.json` trực tiếp thì không cần.
- Server không đi theo symlink và không cho editor bị nhúng vào trang khác (chống clickjacking).
  Đừng commit symlink — `npm run validate` sẽ báo lỗi.
- Font: editor dùng JetBrains Mono nếu máy đã cài, không thì dùng font monospace của hệ thống. Không tải gì từ internet.

### Review pull request

| PR sửa | Là gì | Review thế nào |
|---|---|---|
| `diagrams/**/*.json` | Dữ liệu thuần — editor không chạy được gì từ đây | Xem nội dung sơ đồ là đủ |
| `components/`, `iso/`, `editor/`, `tools/`, `index.html`, `package.json` | **Code thật**: chạy trong trình duyệt, và `npm run validate` import `components/` trong Node với toàn quyền trên máy bạn | Review như code, **trước khi** pull về và chạy `npm run dev` / `validate` |

Gợi ý: đặt `CODEOWNERS` cho các thư mục code ở trên để mọi PR chạm vào chúng cần người duyệt.
Sơ đồ mô tả kiến trúc nội bộ — giữ repo **private** và chỉ cấp quyền cho người cần.

## Làm việc với AI

Không có AI gắn trong app. Thay vào đó, mã nguồn được tổ chức để AI agent (Claude Code, …) sửa file trực tiếp:

- Sơ đồ là **JSON** (`diagrams/`) — AI viết/sửa, editor tự reload.
- Component là **một file nhỏ** (`components/`) ghép từ khối dựng sẵn trong `iso/primitives.js`.
- `npm run validate` báo lỗi cụ thể để AI tự sửa.
- Luật chơi cho AI: [AGENTS.md](AGENTS.md).

Ví dụ yêu cầu:
> Vẽ trang mới "URL shortener" trong diagrams/system-design.json: client, API, cache, DB, có 5 step.

> Tạo component `cdn` màu tím, icon globe, nhóm Network.

## Cấu trúc

```
index.html          editor
editor/             code của editor (canvas, store, panels)
iso/                tokens, lưới isometric, khối vẽ, schema, format
components/         mỗi file một loại khối (_template.js để copy)
diagrams/           sơ đồ (.json)
tools/serve.js      server local: file API + tự reload
tools/validate.js   kiểm tra
mockup/             mockup ban đầu
```
