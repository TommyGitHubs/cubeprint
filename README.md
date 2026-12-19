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
| Xuất ảnh | **⇪ Export SVG** |

Mọi thay đổi tự lưu vào `diagrams/<tên>.json`.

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
