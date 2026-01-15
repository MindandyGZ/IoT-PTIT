# Hướng Dẫn Chia Sẻ IoT Dashboard

## Cách 1: Sử dụng ngrok (Khuyến nghị)
1. Mở Folder chứa project
2. Mở CMD trong project đó
3. Chạy lệnh : python -m http.server 8080
4. Mở ngrok chạy lệnh : ngrok config add-authtoken <token>

5. 👉 Nếu lệnh chạy OK thì dùng tiếp: ngrok http 8080


---

## Cách 2: Sử dụng Live Server (VS Code Extension)

1. Cài đặt extension "Live Server" trong VS Code
2. Click chuột phải vào `index.html`
3. Chọn "Open with Live Server"
4. Vào Settings > Live Server > Host, đổi thành `0.0.0.0`

---

## Lưu Ý Quan Trọng

### Firewall
- Windows Firewall có thể chặn kết nối
- Nếu thiết bị khác không truy cập được:
  1. Mở Windows Defender Firewall
  2. Chọn "Allow an app through firewall"
  3. Cho phép Python hoặc ứng dụng server bạn dùng

### Cùng Mạng WiFi
- Tất cả thiết bị phải kết nối cùng mạng WiFi/LAN
- Không dùng được qua Mobile Data hoặc WiFi khác

### Tìm Địa Chỉ IP Của Bạn
Mở Command Prompt và chạy:
```bash
ipconfig
```
Tìm dòng "IPv4 Address" trong phần WiFi/Ethernet adapter

---

## Khắc Phục Sự Cố

### Lỗi: "python is not recognized"
- Cài đặt Python từ: https://www.python.org/downloads/
- Trong quá trình cài, tick vào "Add Python to PATH"

### Lỗi: "Address already in use"
- Port 8000 đang được sử dụng
- Đổi sang port khác: `python -m http.server 8080`

### Không Truy Cập Được Từ Thiết Bị Khác
1. Kiểm tra cùng mạng WiFi
2. Tắt Windows Firewall tạm thời để test
3. Kiểm tra lại địa chỉ IP (có thể thay đổi)
4. Thử ping địa chỉ IP từ thiết bị khác

---

## Chia Sẻ Ra Internet (Nâng Cao)

Để chia sẻ ra ngoài Internet, bạn có thể dùng:

### Ngrok (Miễn phí)
1. Tải ngrok: https://ngrok.com/download
2. Chạy server local trước
3. Chạy: `ngrok http 8000`
4. Ngrok sẽ cung cấp URL công khai như: `https://abc123.ngrok.io`

### Vercel/Netlify (Deploy thực)
- Đẩy code lên GitHub
- Deploy trên Vercel hoặc Netlify
- Có URL cố định, không cần chạy server

---

## Hỗ Trợ
- Kiểm tra console log nếu có lỗi
- Đảm bảo MQTT broker có thể truy cập từ mọi thiết bị
