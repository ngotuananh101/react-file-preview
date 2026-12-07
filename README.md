# File Preview

Component React/TypeScript để xem nội dung **đã có trong ứng dụng**. Thư viện không nhận URL, token hay thông tin đăng nhập, và không gọi `fetch`.

## Chạy dự án

Dùng Node.js 20+ và npm:

```sh
npm ci
npm test
npm run typecheck
npm run build
```

Bản build ESM kèm khai báo kiểu nằm trong `dist/`. Để cài vào ứng dụng khác trên máy, chạy `npm pack` sau khi build, rồi cài tarball bằng `npm install /path/to/ngotuananh2101-react-file-preview-0.1.0.tgz`. Ứng dụng cung cấp React 18 hoặc 19.

## Ví dụ tích hợp

```tsx
import { FilePreview } from '@ngotuananh2101/react-file-preview';

export function Attachment({ file }: { file: File }) {
  return <FilePreview content={file} alt="Tệp đính kèm của bài viết" className="preview" />;
}

export function Note({ text }: { text: string }) {
  return <FilePreview content={text} mimeType="text/plain" />;
}
```

| Prop | Ý nghĩa |
| --- | --- |
| `content: Blob \| string` | Ảnh phải là `Blob` (gồm cả `File`); văn bản nhận `Blob` hoặc chuỗi. |
| `mimeType?: string` | Bắt buộc đối với chuỗi. Nếu không truyền cho Blob, dùng `blob.type`. MIME riêng khác `blob.type` không rỗng sẽ báo lỗi. |
| `alt?: string` | Văn bản thay thế ảnh, mặc định `Image preview`. Nên truyền mô tả cụ thể nếu ảnh có ý nghĩa. |
| `className?: string` | Áp dụng cho phần tử đang hiển thị, kể cả trạng thái. |
| `initialSourceWidthPercent?: number` | Tỷ lệ chiều rộng ban đầu dành cho mã nguồn, mặc định 50%, giới hạn 20–80%. Chỉ dùng với HTML và Markdown. |

```tsx
<FilePreview content="# Xin chào" mimeType="text/markdown" initialSourceWidthPercent={40} />
```

Kéo vạch chia hoặc focus vào vạch và dùng phím ←/→ để đổi tỷ lệ. Home/End đặt mức nhỏ nhất/lớn nhất. Khi vùng hiển thị rộng không quá `38rem`, hai phần xếp dọc.

## Ngôn ngữ giao diện Excel

`locale` chỉ áp dụng cho giao diện xem Excel. Mặc định là `en-US` (tiếng Anh); truyền `locale="zh-CN"` để dùng tiếng Trung. Giá trị khác, kể cả `vi-VN`, quay về `en-US`. Tên sheet và nội dung ô không thay đổi.

```tsx
<FilePreview content={excelFile} locale="zh-CN" />
```

## Giao diện sáng và tối

`theme` nhận `"light"`, `"dark"` hoặc `"system"` (mặc định, tự theo dõi hệ điều hành). Ví dụ: `<FilePreview content={file} theme="dark" />`. Ảnh gốc không bị đổi màu. Theme Monaco dùng chung trong cùng trang; nên truyền cùng một theme cho các editor để tránh xung đột.

## Định dạng file được hỗ trợ

| Định dạng | MIME type | Cách hiển thị |
| --- | --- | --- |
| PNG, JPEG, GIF, WebP | `image/png`, `image/jpeg`, `image/gif`, `image/webp` | Ảnh với nút xoay, zoom và đặt lại vừa khung. |
| SVG | `image/svg+xml` | Mã XML trong Monaco bên trái, ảnh tương tác bên phải. |
| Video MP4, WebM, Ogg | `video/mp4`, `video/webm`, `video/ogg` | Video.js với nút phát, tua và chỉnh âm lượng. |
| Âm thanh MP3, WAV, Ogg, WebM, AAC, M4A, FLAC | `audio/mpeg`, `audio/wav`, `audio/x-wav`, `audio/ogg`, `audio/webm`, `audio/aac`, `audio/mp4`, `audio/flac` | Video.js ở chế độ chỉ âm thanh. |
| HTML | `text/html` | Mã nguồn trong Monaco và bản xem trước cách ly. |
| Markdown | `text/markdown` | Mã nguồn trong Monaco và bản xem trước cách ly. |
| Văn bản thuần, CSV, CSS và các định dạng văn bản khác | Mọi `text/*`, ví dụ `text/plain`, `text/csv`, `text/css` | Monaco chỉ đọc; tô màu nếu MIME đã được ánh xạ. |
| JSON và biến thể | `application/json` hoặc MIME có hậu tố `+json`, ví dụ `application/ld+json` | Monaco chỉ đọc. |
| XML và biến thể | `application/xml` hoặc MIME có hậu tố `+xml`, ví dụ `application/rss+xml` | Monaco chỉ đọc, ngoại trừ SVG có bản xem trước riêng. |
| YAML | `application/yaml`, `application/x-yaml` hoặc `text/yaml` | Monaco chỉ đọc. |
| JavaScript | `application/javascript` hoặc `text/javascript` | Monaco chỉ đọc, không thực thi mã. |
| Word DOCX | `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | AMIS `office-viewer`, xem tài liệu chỉ đọc. |
| Excel XLSX | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` | AMIS `office-viewer`, xem workbook và các sheet. |
| PowerPoint PPTX | `application/vnd.openxmlformats-officedocument.presentationml.presentation` | PPTXjs, xem từng slide. |
| PDF | `application/pdf` | PDF.js, xem từng trang trên canvas. |

Excel `.xls` (BIFF8, `application/vnd.ms-excel`) được chuyển cục bộ sang XLSX trước khi xem; một số tính năng Excel cũ có thể không giữ nguyên. DOCX tự thu nhỏ theo chiều rộng khung xem khi cần.

Component chọn cách hiển thị theo **MIME type**, không dựa vào đuôi file. `.doc`, `.ppt` và ZIP chưa hỗ trợ.

Renderer tài liệu nhận `File`/`Blob` cục bộ, không nhận URL. MVP cần bundler có hỗ trợ import asset `?url` (như Vite) để đóng gói worker PDF.js. PDF chưa có lớp chọn chữ, form hay annotation tương tác. Tài liệu Office có quan hệ ngoài (kể cả hyperlink ngoài) bị từ chối. Giới hạn Office: 64 MiB đầu vào, 128 MiB giải nén và 10.000 mục ZIP. Media nhúng trong PPTX không phát. Độ trung thực phụ thuộc engine và font có sẵn. Stylesheet của AMIS `office-viewer` 0.3.17 (Apache-2.0) được đóng gói để áp dụng trong iframe; nguồn: [AMIS](https://github.com/baidu/amis).

## Phạm vi và giới hạn

- `@videojs/react` (Video.js v10) và CSS đi cùng bundle, chỉ tải khi cần. Video/âm thanh nhận `Blob` hoặc `File` và phát qua object URL cục bộ, không autoplay, không nhận URL bên ngoài hoặc playlist HLS/DASH. Khả năng phát phụ thuộc codec và trình duyệt. Nếu có CSP, cho phép `blob:` trong `media-src`. Để thử trên demo, dùng mục chọn file cục bộ.
- Chọn renderer văn bản theo MIME cơ sở (bỏ tham số như `; charset=utf-8`); khi đối chiếu MIME riêng với `blob.type` vẫn so sánh toàn bộ giá trị sau khi trim và chuyển chữ thường. Không kiểm tra chữ ký byte.
- Blob văn bản được đọc toàn bộ dưới dạng UTF-8; ứng dụng nên giới hạn kích thước file. Monaco chỉ đọc hiển thị mã nguồn, tô màu cho các MIME đã ánh xạ và dùng chế độ văn bản thuần cho MIME lạ. Dùng `<pre>` trong khi tải Monaco hoặc nếu không khởi tạo được. `text/html`, `text/markdown` và `image/svg+xml` có bản xem trước bên cạnh. SVG nhận chuỗi hoặc Blob, hiển thị XML bên trái và ảnh qua object URL trong `<img>` bên phải, không đưa markup SVG vào DOM.
- Monaco được tải từ bundle của ứng dụng, không dùng CDN. Với Vite, cấu hình worker cục bộ tại entry của ứng dụng (trước khi mount editor):

  ```js
  import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker.js?worker';
  globalThis.MonacoEnvironment = { getWorker: () => new EditorWorker() };
  ```

  Nếu ứng dụng đã cấu hình Monaco, giữ cấu hình hiện có. Server demo đã có cấu hình worker.
- Bản xem trước HTML/Markdown chỉ giữ các thẻ định dạng cơ bản, bỏ thuộc tính HTML, CSS, script, form và tài nguyên nhúng. Link chỉ hiển thị nhãn, không điều hướng. HTML nhúng trong Markdown hiển thị dưới dạng text. Khung xem trước có sandbox và CSP chặn tải tài nguyên; không mô phỏng đầy đủ một trang web.
- Ảnh dùng trình giải mã của trình duyệt. Nếu có Content Security Policy, `img-src` cần cho phép `blob:`. Việc đọc Blob và tạo object URL chỉ diễn ra phía trình duyệt sau khi component mount.
- Thông báo trạng thái mặc định bằng tiếng Anh, chưa có API bản địa hóa. Không kèm modal, footer hoặc nút tải xuống.
