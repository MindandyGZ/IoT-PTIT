# Sơ Đồ Hệ Thống IoT Dashboard

## Kiến Trúc Hệ Thống

```mermaid
graph LR
    A[ESP32-C3 Super Mini<br/>+ DHT11 Nhiệt độ/Độ ẩm<br/>+ BH1750 Ánh sáng<br/>+ OLED SSD1306<br/>+ LED Cảnh báo<br/>+ LED Chiếu sáng] -->|MQTT PubSub<br/>broker.emqx.io| B[MQTT Broker<br/>EMQ X]
    
    B -->|Subscribe Topics:<br/>esp/sensor/data| C[Web Server<br/>Backend]
    
    C -->|Python/Node.js<br/>Lưu dữ liệu| D[(MySQL<br/>Database)]
    
    C <-->|HTTP API<br/>Requests/Responses| E[User<br/>Web Dashboard]
    
    E -->|Control Commands| C
    C -->|Publish Topics:<br/>esp/control/mode<br/>esp/control/light| B
    B -->|MQTT Subscribe| A
    
    style A fill:#e1f5ff,stroke:#01579b,stroke-width:2px
    style B fill:#fff3e0,stroke:#e65100,stroke-width:2px
    style C fill:#f3e5f5,stroke:#4a148c,stroke-width:2px
    style D fill:#e8f5e9,stroke:#1b5e20,stroke-width:2px
    style E fill:#fce4ec,stroke:#880e4f,stroke-width:2px
```

## Luồng Dữ Liệu

### 1. ESP32 → MQTT Broker → Web Server → Database
- **Dữ liệu gửi đi** (Publish to `esp/sensor/data`):
  ```json
  {
    "tempC": 25.5,
    "humidity": 60,
    "lux": 150,
    "mode": "auto",
    "light": "on"
  }
  ```
- **Tần suất**: Mỗi 500ms

### 2. User → Web Dashboard → Web Server → MQTT Broker → ESP32
- **Điều khiển chế độ** (Publish to `esp/control/mode`):
  - `"auto"` - Tự động điều khiển đèn theo ánh sáng
  - `"manual"` - Điều khiển thủ công

- **Điều khiển đèn** (Publish to `esp/control/light`):
  - `"on"` - Bật đèn
  - `"off"` - Tắt đèn (khóa auto 10 phút)

### 3. ESP32 → MQTT Broker → Web Server
- **Trạng thái đèn** (Publish to `esp/state/light`):
  - `"on"` hoặc `"off"`

## Thành Phần Hệ Thống

### ESP32-C3 Super Mini
- **Cảm biến**:
  - DHT11 (GPIO 1): Đo nhiệt độ, độ ẩm
  - BH1750 (I2C): Đo cường độ ánh sáng
- **Thiết bị xuất**:
  - OLED SSD1306 (I2C SDA=8, SCL=9): Hiển thị dữ liệu
  - LED Warning (A2): Nhấp nháy khi nhiệt độ > 27°C
  - LED Light (A0): Đèn chiếu sáng tự động/thủ công
- **Kết nối**: WiFi + MQTT

### MQTT Broker
- **Server**: broker.emqx.io:1883
- **Topics**:
  - `esp/sensor/data` - Dữ liệu cảm biến
  - `esp/control/mode` - Điều khiển chế độ
  - `esp/control/light` - Điều khiển đèn
  - `esp/state/light` - Trạng thái đèn

### Web Server
- **Chức năng**:
  - Subscribe MQTT để nhận dữ liệu
  - Lưu dữ liệu vào MySQL
  - Cung cấp API cho Dashboard
  - Publish lệnh điều khiển qua MQTT
- **Công nghệ**: Python/Flask hoặc Node.js/Express

### Database (MySQL)
- Lưu trữ lịch sử dữ liệu cảm biến
- Bảng chính: sensor_data, control_history

### Web Dashboard
- Hiển thị dữ liệu real-time
- Điều khiển chế độ Auto/Manual
- Bật/tắt đèn
- Xem biểu đồ lịch sử

## Chế Độ Hoạt Động

### Chế Độ Auto
- Đèn tự động BẬT khi lux < 100
- Đèn tự động TẮT khi lux ≥ 100

### Chế Độ Manual
- User điều khiển đèn qua Dashboard
- Nếu tắt thủ công → khóa auto 10 phút

### Cảnh Báo Nhiệt Độ
- LED Warning nhấp nháy (500ms) khi nhiệt độ > 27°C
```
