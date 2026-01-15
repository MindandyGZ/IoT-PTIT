#include <Adafruit_SSD1306.h>
#include <Adafruit_GFX.h>
#include <DHT.h>
#include <Wire.h>
#include <BH1750.h>
#include <WiFi.h>
#include <PubSubClient.h>

// ========================== OLED ==========================
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET -1
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);

// ========================== CẢM BIẾN ==========================
#define DHTPIN 1
#define DHTTYPE DHT11
DHT dht(DHTPIN, DHTTYPE);
BH1750 lightMeter;

// ========================== CHÂN ĐIỀU KHIỂN ==========================
#define LED_WARN A2     // LED cảnh báo nhiệt độ >27°C
#define LIGHT_LED A0    // Đèn chiếu sáng

// ========================== WiFi & MQTT ==========================
const char* ssid = "Minh";
const char* password = "minat05@";

// Broker MQTT
const char* mqtt_server = "broker.emqx.io";
const int mqtt_port = 1883;

const char* mqtt_client_id = "ESP_Sensor_Client";
const char* mqtt_topic_data  = "esp/sensor/data";
const char* mqtt_topic_mode  = "esp/control/mode";
const char* mqtt_topic_light = "esp/control/light";
const char* mqtt_topic_state = "esp/state/light";

WiFiClient espClient;
PubSubClient client(espClient);

// ========================== BIẾN TRẠNG THÁI ==========================
bool autoMode = true;
bool lightState = false;
bool manualOff = false;
unsigned long manualOffTime = 0;
const unsigned long OFF_DELAY = 10UL * 60UL * 1000UL; // 10 phút
unsigned long wifiTimeout = 30000;

// ========================== KẾT NỐI WIFI ==========================
void setup_wifi() {
  Serial.print("🔌 Connecting to WiFi: ");
  Serial.println(ssid);

  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 0);
  display.println("Connecting Wi-Fi...");
  display.display();

  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  WiFi.setTxPower(WIFI_POWER_8_5dBm);

  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < wifiTimeout) {
    delay(500);
    Serial.print(".");
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n✅ WiFi connected!");
    Serial.print("IP: ");
    Serial.println(WiFi.localIP());

    display.clearDisplay();
    display.setCursor(0, 0);
    display.println("WiFi connected!");
    display.setCursor(0, 15);
    display.print("IP: ");
    display.println(WiFi.localIP());
    display.display();
    delay(1500);
  } else {
    Serial.println("❌ WiFi failed! Restarting...");
    ESP.restart();
  }
}

// ========================== CALLBACK MQTT ==========================
void callback(char* topic, byte* message, unsigned int length) {
  String msg;
  for (unsigned int i = 0; i < length; i++) msg += (char)message[i];

  Serial.print("📩 MQTT [");
  Serial.print(topic);
  Serial.print("] = ");
  Serial.println(msg);

  if (String(topic) == mqtt_topic_mode) {
    if (msg == "auto") {
      autoMode = true;
      Serial.println("🔄 Chế độ TỰ ĐỘNG");
    } else if (msg == "manual") {
      autoMode = false;
      Serial.println("🔧 Chế độ THỦ CÔNG");
    }
  }

  if (String(topic) == mqtt_topic_light && !autoMode) {
    if (msg == "on") {
      lightState = true;
      manualOff = false;
      digitalWrite(LIGHT_LED, HIGH);
      Serial.println("💡 Đèn bật thủ công");
    } else if (msg == "off") {
      lightState = false;
      digitalWrite(LIGHT_LED, LOW);
      manualOff = true;
      manualOffTime = millis();
      Serial.println("🕓 Đèn tắt thủ công — khóa tự bật 10 phút");
    }
    client.publish(mqtt_topic_state, lightState ? "on" : "off");
  }
}

// ========================== KẾT NỐI MQTT ==========================
void reconnect_mqtt() {
  while (!client.connected()) {
    Serial.print("🔗 MQTT connecting to ");
    Serial.print(mqtt_server);
    Serial.print(":");
    Serial.println(mqtt_port);

    if (client.connect(mqtt_client_id)) {
      Serial.println("✅ MQTT connected!");
      client.subscribe(mqtt_topic_mode);
      client.subscribe(mqtt_topic_light);
    } else {
      Serial.print("❌ Fail rc=");
      Serial.println(client.state());
      Serial.println("🔁 Retry in 5s...");
      delay(5000);
    }
  }
}

// ========================== SETUP ==========================
void setup() {
  Serial.begin(115200);

  // Dùng chung I2C SDA=8, SCL=9
  Wire.begin(8, 9);

  dht.begin();
  lightMeter.begin(BH1750::CONTINUOUS_HIGH_RES_MODE, 0x23, &Wire);

  pinMode(LED_WARN, OUTPUT);
  pinMode(LIGHT_LED, OUTPUT);
  digitalWrite(LED_WARN, LOW);
  digitalWrite(LIGHT_LED, LOW);

  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("⚠️ OLED not found!");
    for (;;);
  }

  setup_wifi();
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);
}

// ========================== LOOP ==========================
void loop() {
  if (WiFi.status() != WL_CONNECTED) setup_wifi();
  if (!client.connected()) reconnect_mqtt();
  client.loop();

  float tC = dht.readTemperature();
  float h = dht.readHumidity();
  float lux = lightMeter.readLightLevel();
  if (isnan(tC) || isnan(h) || isnan(lux)) return;

  // ========== LED CẢNH BÁO >27°C ==========
  static unsigned long lastBlink = 0;
  if (tC > 27) {
    if (millis() - lastBlink > 500) {
      digitalWrite(LED_WARN, !digitalRead(LED_WARN));
      lastBlink = millis();
    }
  } else {
    digitalWrite(LED_WARN, LOW);
  }

  // ========== KIỂM TRA KHÓA MANUAL ==========
  if (manualOff && (millis() - manualOffTime < OFF_DELAY)) {
    unsigned long remain = (OFF_DELAY - (millis() - manualOffTime)) / 1000;
    Serial.print("⏳ Khóa auto còn ");
    Serial.print(remain);
    Serial.println("s...");
  } else if (manualOff && (millis() - manualOffTime >= OFF_DELAY)) {
    manualOff = false;
    Serial.println("✅ Hết khóa — auto hoạt động lại");
  }

  // ========== ĐIỀU KHIỂN ĐÈN ==========
  if (autoMode && !manualOff) {
    if (lux < 100) {
      digitalWrite(LIGHT_LED, HIGH);
      lightState = true;
    } else {
      digitalWrite(LIGHT_LED, LOW);
      lightState = false;
    }
  }

  // ========== GỬI MQTT ==========
  String jsonData = "{\"tempC\":" + String(tC, 1) +
                    ",\"humidity\":" + String(h, 0) +
                    ",\"lux\":" + String(lux, 0) +
                    ",\"mode\":\"" + (autoMode ? "auto" : "manual") + "\"" +
                    ",\"light\":\"" + (lightState ? "on" : "off") + "\"}";
  client.publish(mqtt_topic_data, jsonData.c_str());

  // ========== OLED HIỂN THỊ ==========
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 0);
  display.print("Nhiet do: "); display.print(tC, 1); display.println("C");
  display.setCursor(0, 15);
  display.print("Do am: "); display.print(h, 0); display.println("%");
  display.setCursor(0, 30);
  display.print("Lux: "); display.println(lux, 0);
  display.setCursor(0, 45);
  if (manualOff)
    display.print("Khoa 10p");
  else
    display.print(autoMode ? "Auto " : "Manual ");
  display.print(" | ");
  display.print(lightState ? "Den: ON" : "Den: OFF");
  display.display();

  delay(500);
}
