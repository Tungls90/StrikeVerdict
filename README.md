# StrikeVerdict

Website tĩnh (Astro) chạy trên một máy chủ Node.js nhỏ (Express). Máy chủ lo bốn việc: link `/go/` tới sàn, chặn link theo quốc gia, nhận báo cáo lừa đảo, và lấy tin tức và tỷ giá mỗi giờ.

## Chạy trên máy
```
npm install
npm run build
npm start
```
Mở http://localhost:8788. Chép `.env.example` thành `.env` rồi điền `ADMIN_TOKEN` để vào được `/admin/`; thêm dòng `DATA_DIR=.data` để dữ liệu thử nằm trong thư mục dự án. Sửa nội dung xong thì chạy lại `npm run build`. Kiểm tra: `npm test` (sau khi build).

## Đưa lên Hostinger
1. hPanel, **Websites**, **Add website**, chọn **Web app**, rồi chọn tên miền
2. **Import your Git repository**, kết nối GitHub, chọn kho này
3. Kiểm tra các ô sau (Hostinger có thể tự nhận nhầm thành Astro):

| Ô | Giá trị |
|---|---|
| Framework preset | **Express** |
| Node version | **24** |
| Build command | `build` |
| Entry file | `server.js` |
| Package manager | npm |

4. **Environment variables**: `ADMIN_TOKEN` là mật khẩu trang quản trị, từ 24 ký tự ngẫu nhiên
5. **Deploy**. Từ đó, mỗi lần push lên nhánh `main` thì website tự cập nhật

Báo cáo lừa đảo nằm trong `strikeverdict-data/reports.db` ở thư mục home của hosting, nên deploy lại không mất. Đổi chỗ bằng biến `DATA_DIR`. Hãy sao lưu file này.

## Duyệt bài tin tức trên Telegram
Bài mới nằm trên GitHub (nhánh `article/...`). Máy chủ xem 3 phút một lần, gửi bài vào Telegram kèm nút **Đăng**, **Bỏ**; trả lời tin nhắn để yêu cầu sửa. Mã ở `server/approvals.js`. Cần ba biến trong **Environment variables** của Hostinger:

| Biến | Giá trị |
|---|---|
| `TELEGRAM_BOT_TOKEN` | Khóa của bot, lấy từ BotFather |
| `TELEGRAM_OWNER_ID` | Mã Telegram của người duyệt. Khi biến này còn trống, nhắn bất kỳ cho bot để biết mã của mình |
| `GITHUB_TOKEN` | Khóa GitHub loại fine-grained, chỉ cho kho này, quyền **Contents** và **Pull requests**: Read and write. Thiếu khóa này thì bot chỉ gửi link GitHub |

Không điền ba biến này trên máy cá nhân, vì bản chạy trên máy sẽ tranh việc với bản trên web.

## Ứng dụng xem click
Mở `/app/` trên máy tính hoặc điện thoại, cài thành ứng dụng, rồi nhập `ADMIN_TOKEN` một lần. Để thêm điện thoại, bấm **Kết nối điện thoại** trên máy tính rồi quét mã QR (mã dùng một lần, 10 phút). Thiết bị chỉ giữ thẻ đọc số click trong khoảng 13 tháng, tự gia hạn mỗi lần mở, và không lưu khóa. Mất máy thì đổi `ADMIN_TOKEN` để ngắt mọi thiết bị. Nút **Không đếm click của tôi** đánh dấu một trình duyệt để click của nó không bị tính (cookie `sv_mine`). Danh sách sàn lấy từ `src/data/brokers.ts` mỗi lần làm mới, nên sàn mới tự hiện sau khi đăng.

## Sửa ở đâu
| Việc | File |
|---|---|
| Link affiliate | `src/data/affiliate.json` (đổi `url`, đặt `affiliate: true` để nút được ghi là link trả tiền) |
| Thông tin sàn (phí, giấy phép, cảnh báo) | `src/data/brokers.ts` |
| Nội dung chi tiết của bài review | `src/data/details.ts`, `src/data/extras.ts` |
| Các vụ scam và blacklist | `src/data/scams.ts` |
| Nguồn tin, từ khóa lọc tin, tỷ giá cho biểu đồ nến | `server/news.js` |
| Email, tên người vận hành | `src/data/site.ts` |
| Tên miền | `src/data/site.ts`, `astro.config.mjs`, `public/robots.txt`, `homepage` trong `package.json` |
| Quốc gia bị chặn link | `src/data/restricted.json` |
| Bài hướng dẫn | `src/content/guides/*.md` |
| Bài tin tức tự viết | `src/content/news/*.md`. Chạy `npm run rates` trước để lưu tỷ giá cho biểu đồ và in ra số liệu để viết |
| Bài chiến lược | `src/content/strategies/*.md` |
| Màu, khoảng cách | `src/styles/tokens.css`, quy tắc ở `docs/brand-guidelines.md` |
| Máy chủ | `server.js`, `server/` |

## Cập nhật định kỳ
- Dữ liệu quốc gia (DB-IP, giấy phép CC BY 4.0, giữ dòng ghi nguồn ở chân trang): `npm update @ip-location-db/dbip-country-mmdb`, vài tháng một lần
- Tin tức tự cập nhật mỗi giờ. `npm run news` làm mới bản tin dự phòng `src/data/news.json`, dùng khi nguồn tin không trả lời
- Tin cũ ở trang `/news/` được máy chủ lưu trong `strikeverdict-data/news-archive.json` (tối đa 1000 tin), nên deploy lại không mất. `src/data/news-archive.json` là bản có sẵn ban đầu
- Không chạy `npm audit fix --force`: lệnh này hạ Astro xuống bản cũ

## Trước khi công bố
- Tạo hộp thư support@strikeverdict.com và gửi thử một email tới đó
- Kiểm tra nhãn hiệu cho tên StrikeVerdict
- Thêm link affiliate cho Quotex, Binomo khi có
- Khi đổi loại hợp đồng affiliate (chia doanh thu, CPA), sửa lại trang `src/pages/how-we-earn.astro`
- Nhờ luật sư xem danh sách quốc gia, trang Terms và Privacy
- Mở lại các cảnh báo ghi "Original not opened" để đối chiếu bản gốc
