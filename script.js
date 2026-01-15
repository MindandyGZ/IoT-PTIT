// Chart.js is loaded via CDN in HTML and available globally
// mqtt is also loaded via CDN in HTML

// ========================== CONSTANTS & VARIABLES ==========================
// Use WSS (secure WebSocket) for HTTPS pages, WS for HTTP pages
const MQTT_BROKER = window.location.protocol === 'https:' 
  ? "wss://broker.emqx.io:8084/mqtt"  // Secure WebSocket for HTTPS (ngrok)
  : "ws://broker.emqx.io:8083/mqtt"   // Regular WebSocket for HTTP (localhost)

const TOPICS = {
  DATA: "esp/sensor/data",
  MODE: "esp/control/mode",
  LIGHT: "esp/control/light",
  STATE: "esp/state/light",
  ALERT: "esp/alert",
}

const MESSAGE_THROTTLE = 500 // Increased from 100ms to 500ms for better stability with ngrok
const MAX_DATA_POINTS = 40
const MAX_LOG_ENTRIES = 50 // For display purposes
const DATA_RETENTION_HOURS = 24 // Keep data for 24 hours
const AUTO_EXPORT_INTERVAL = 24 * 60 * 60 * 1000 // 24 hours in milliseconds
const LOG_TABLE_UPDATE_INTERVAL = 10 * 1000 // Update log table every 10 seconds
const SMOOTHING_WINDOW = 3 // Number of samples for moving average

let mqttClient = null
let chart = null
let logData = []
let lastMessageTime = 0
let lastLogTableUpdate = 0 // Track last time log table was updated
let lampMode = "auto"
let lampState = false
let manualOverride = false
let lockTimer = null
let mockInterval = null
let trainingData = []
let lastAutoExportTime = null
let autoExportTimer = null
let currentLux = 0 // Store current light level

// Smoothing buffers for sensor data
let sensorBuffer = {
  temp: [],
  humidity: [],
  lux: []
}

// ========================== INITIALIZATION ==========================
document.addEventListener("DOMContentLoaded", () => {
  initializeApp()
})

function initializeApp() {
  createNatureEffects()
  initChart()
  setupEventListeners()
  initializeDateTimeDisplay() // Initialize real-time date/time display
  initializeAutoThemeScheduler() // Initialize auto theme scheduler
  loadTrainingData() // Load AI training data
  loadLastExportTime() // Load last export time from localStorage
  initializeAutoExport() // Initialize auto-export timer
  connectMQTT()

  // Hide loading screen after 3 seconds if no connection
  setTimeout(() => {
    if (!mqttClient || !mqttClient.connected) {
      hideLoadingScreen()
      startMockData()
    }
  }, 6000)
}

// ========================== DATE & TIME DISPLAY ==========================
function initializeDateTimeDisplay() {
  updateDateTime()
  // Update every second
  setInterval(updateDateTime, 1000)
}

function updateDateTime() {
  const now = new Date()
  
  // Format date: Thứ X, DD/MM/YYYY
  const dayNames = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
  const dayName = dayNames[now.getDay()]
  const day = String(now.getDate()).padStart(2, '0')
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const year = now.getFullYear()
  
  const dateString = `${dayName}, ${day}/${month}/${year}`
  
  // Format time: HH:MM:SS
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')
  
  const timeString = `${hours}:${minutes}:${seconds}`
  
  // Update DOM
  const dateElement = document.getElementById('currentDate')
  const timeElement = document.getElementById('currentTime')
  
  if (dateElement) dateElement.textContent = dateString
  if (timeElement) timeElement.textContent = timeString
}

// ========================== NATURE EFFECTS ==========================
function createNatureEffects() {
  createLeaves()
  createFerns()
  createHostas()
  createMoss()
  createButterflies()
}

function createLeaves() {
  const leavesContainer = document.getElementById("leaves")
  const leafEmojis = ["🍃", "🍂", "🌿", "🍀"]

  for (let i = 0; i < 20; i++) {
    const leaf = document.createElement("div")
    leaf.className = "leaf"
    leaf.textContent = leafEmojis[Math.floor(Math.random() * leafEmojis.length)]
    leaf.style.left = Math.random() * 100 + "%"
    leaf.style.animationDelay = Math.random() * 8 + "s"
    leaf.style.animationDuration = Math.random() * 3 + 5 + "s"
    leavesContainer.appendChild(leaf)
  }
}

function createFerns() {
  const fernsContainer = document.getElementById("ferns")
  const fernEmojis = ["🌿", "🌾", "🎋"]

  // Create ferns positioned at edges and corners for shade effect
  const positions = [
    { left: "5%", top: "15%" },
    { left: "10%", top: "45%" },
    { left: "3%", top: "75%" },
    { right: "5%", top: "25%" },
    { right: "8%", top: "60%" },
    { right: "3%", top: "85%" },
    { left: "15%", top: "90%" },
    { right: "20%", top: "10%" }
  ]

  positions.forEach((pos, i) => {
    const fern = document.createElement("div")
    fern.className = "fern"
    fern.textContent = fernEmojis[Math.floor(Math.random() * fernEmojis.length)]
    Object.assign(fern.style, pos)
    fern.style.animationDelay = Math.random() * 4 + "s"
    fern.style.animationDuration = Math.random() * 2 + 3 + "s"
    fernsContainer.appendChild(fern)
  })
}

function createHostas() {
  const hostasContainer = document.getElementById("hostas")
  const hostaEmojis = ["🌱", "☘️", "🍀"]

  // Create hostas scattered around
  const positions = [
    { left: "8%", top: "30%" },
    { left: "12%", top: "65%" },
    { right: "10%", top: "40%" },
    { right: "7%", top: "70%" },
    { left: "20%", top: "20%" },
    { right: "25%", top: "55%" }
  ]

  positions.forEach((pos, i) => {
    const hosta = document.createElement("div")
    hosta.className = "hosta"
    hosta.textContent = hostaEmojis[Math.floor(Math.random() * hostaEmojis.length)]
    Object.assign(hosta.style, pos)
    hosta.style.animationDelay = Math.random() * 5 + "s"
    hosta.style.animationDuration = Math.random() * 2 + 4 + "s"
    hostasContainer.appendChild(hosta)
  })
}

function createMoss() {
  const mossContainer = document.getElementById("moss")
  const mossEmojis = ["🍄", "🌰", "🪨"]

  // Create small moss elements at bottom corners
  const positions = [
    { left: "2%", bottom: "10%" },
    { left: "5%", bottom: "5%" },
    { right: "3%", bottom: "8%" },
    { right: "7%", bottom: "3%" },
    { left: "18%", bottom: "2%" },
    { right: "22%", bottom: "4%" }
  ]

  positions.forEach((pos, i) => {
    const moss = document.createElement("div")
    moss.className = "moss"
    moss.textContent = mossEmojis[Math.floor(Math.random() * mossEmojis.length)]
    Object.assign(moss.style, pos)
    moss.style.animationDelay = Math.random() * 6 + "s"
    moss.style.animationDuration = Math.random() * 3 + 5 + "s"
    mossContainer.appendChild(moss)
  })
}

function createButterflies() {
  const butterfliesContainer = document.getElementById("butterflies")
  const butterflyEmojis = ["🦋", "🐛", "🐝"]

  for (let i = 0; i < 5; i++) {
    const butterfly = document.createElement("div")
    butterfly.className = "butterfly"
    butterfly.textContent = butterflyEmojis[Math.floor(Math.random() * butterflyEmojis.length)]
    butterfly.style.left = Math.random() * 80 + "%"
    butterfly.style.top = Math.random() * 60 + 20 + "%"
    butterfly.style.animationDelay = Math.random() * 12 + "s"
    butterfliesContainer.appendChild(butterfly)
  }
}

// ========================== CHART INITIALIZATION ==========================
function initChart() {
  const ctx = document.getElementById("sensorChart").getContext("2d")

  chart = new Chart(ctx, {
    type: "line",
    data: {
      labels: [],
      datasets: [
        {
          label: "Nhiệt độ (°C)",
          data: [],
          borderColor: "#ef4444",
          backgroundColor: "rgba(239, 68, 68, 0.1)",
          tension: 0.4,
          fill: true,
        },
        {
          label: "Độ ẩm (%)",
          data: [],
          borderColor: "#3b82f6",
          backgroundColor: "rgba(59, 130, 246, 0.1)",
          tension: 0.4,
          fill: true,
        },
        {
          label: "Ánh sáng (lx/100)",
          data: [],
          borderColor: "#f59e0b",
          backgroundColor: "rgba(245, 158, 11, 0.1)",
          tension: 0.4,
          fill: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 750,
        easing: "easeInOutQuart",
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: {
            color: "rgba(0, 0, 0, 0.1)",
          },
        },
        x: {
          grid: {
            color: "rgba(0, 0, 0, 0.1)",
          },
        },
      },
      plugins: {
        legend: {
          position: "top",
        },
      },
    },
  })
}

// ========================== EVENT LISTENERS ==========================
function setupEventListeners() {
  document.getElementById("toggleTheme").addEventListener("click", toggleTheme)
  document.getElementById("lampToggle").addEventListener("change", (e) => {
    toggleLamp(e.target.checked)
  })
  document.getElementById("autoMode").addEventListener("click", setAutoMode)
  document.getElementById("manualMode").addEventListener("click", setManualMode)
  document.getElementById("exportLog").addEventListener("click", exportLog)
  document.getElementById("clearLog").addEventListener("click", clearLog)
}

// ========================== MQTT CONNECTION ==========================
function connectMQTT() {
  try {
    console.log(`🔌 Connecting to MQTT broker: ${MQTT_BROKER}`)
    console.log(`📡 Protocol: ${window.location.protocol}`)
    
    mqttClient = window.mqtt.connect(MQTT_BROKER, {
      clientId: "WebClient_" + Math.random().toString(16).substr(2, 8),
    })

    mqttClient.on("connect", onMQTTConnect)
    mqttClient.on("message", onMQTTMessage)
    mqttClient.on("error", onMQTTError)
    mqttClient.on("close", onMQTTClose)
  } catch (error) {
    console.error("MQTT connection error:", error)
    hideLoadingScreen()
    startMockData()
  }
}

function onMQTTConnect() {
  console.log("✅ MQTT Connected")
  updateConnectionStatus(true)
  hideLoadingScreen()
  Object.values(TOPICS).forEach((topic) => {
    mqttClient.subscribe(topic)
  })
}

function onMQTTMessage(topic, message) {
  const now = Date.now()
  if (now - lastMessageTime < MESSAGE_THROTTLE) return
  lastMessageTime = now

  try {
    const data = JSON.parse(message.toString())
    switch (topic) {
      case TOPICS.DATA:
        const smoothedData = updateDashboard(data)
        addToLog(smoothedData)
        updateChart(smoothedData)
        updateAIInsights()
        break
      case TOPICS.ALERT:
        updateAlert(data.message)
        break
      case TOPICS.STATE:
        if (!manualOverride) {
          lampState = data.state === "on"
          updateLampUI()
        }
        break
    }
  } catch (error) {
    console.error("Message parsing error:", error)
  }
}

function onMQTTError(error) {
  console.error("❌ MQTT Error:", error)
  updateConnectionStatus(false)
}

function onMQTTClose() {
  console.log("🔌 MQTT Disconnected")
  updateConnectionStatus(false)
}

// ========================== SMOOTHING FILTER ==========================
function applySmoothingFilter(value, buffer) {
  // Add new value to buffer
  buffer.push(value)
  
  // Keep only last N samples
  if (buffer.length > SMOOTHING_WINDOW) {
    buffer.shift()
  }
  
  // Calculate moving average
  const sum = buffer.reduce((acc, val) => acc + val, 0)
  return sum / buffer.length
}

// ========================== DASHBOARD UPDATES ==========================
function updateDashboard(data) {
  const now = new Date().toLocaleTimeString("vi-VN")

  // Apply smoothing filter to sensor data
  const smoothedTemp = applySmoothingFilter(parseFloat(data.tempC), sensorBuffer.temp)
  const smoothedHumidity = applySmoothingFilter(parseFloat(data.humidity), sensorBuffer.humidity)
  const smoothedLux = applySmoothingFilter(parseFloat(data.lux), sensorBuffer.lux)

  // Display smoothed values with proper rounding
  document.getElementById("tempValue").textContent = `${smoothedTemp.toFixed(1)}°C`
  document.getElementById("tempTime").textContent = `Cập nhật: ${now}`
  document.getElementById("humidityValue").textContent = `${Math.round(smoothedHumidity)}%`
  document.getElementById("humidityTime").textContent = `Cập nhật: ${now}`
  document.getElementById("luxValue").textContent = `${Math.round(smoothedLux)} lx`
  document.getElementById("luxTime").textContent = `Cập nhật: ${now}`

  // Store current lux value for auto mode (use smoothed value)
  currentLux = Math.round(smoothedLux)
  
  // Create smoothed data object for other functions
  const smoothedData = {
    tempC: smoothedTemp.toFixed(1),
    humidity: Math.round(smoothedHumidity),
    lux: Math.round(smoothedLux),
    mode: data.mode,
    light: data.light
  }

  updateSensorStatus(smoothedData)
  updateSpecialEffects(smoothedData)

  if (!manualOverride) {
    lampMode = data.mode
    
    // Auto mode logic: control lamp based on light level (use smoothed value)
    if (lampMode === "auto") {
      const shouldTurnOn = currentLux < 100 // Turn on lamp if light is weak
      if (shouldTurnOn !== lampState) {
        lampState = shouldTurnOn
        // Send command to ESP to turn on/off lamp
        if (mqttClient && mqttClient.connected) {
          mqttClient.publish(TOPICS.LIGHT, lampState ? "on" : "off")
          console.log(`🤖 Auto mode: Đèn ${lampState ? 'BẬT' : 'TẮT'} (Ánh sáng: ${currentLux} lx)`)
        }
      }
    } else {
      lampState = data.light === "on"
    }
    
    updateLampUI()
  }
  
  // Return smoothed data for logging and charting
  return smoothedData
}

function updateSensorStatus(data) {
  const { tempC, humidity, lux } = data
  const alerts = []
  let alertLevel = "normal"

  let tempStatus = ""
  if (tempC > 28) {
    tempStatus = "🔥 Quá nóng! Cần làm mát"
    alerts.push("Nhiệt độ cao: " + tempC + "°C")
    alertLevel = "danger"
  } else if (tempC < 15) {
    tempStatus = "❄️ Quá lạnh! Cần sưởi ấm"
    alerts.push("Nhiệt độ thấp: " + tempC + "°C")
    alertLevel = "warning"
  } else {
    tempStatus = "✅ Nhiệt độ lý tưởng"
  }

  let humStatus = ""
  if (humidity > 85) {
    humStatus = "💧 Độ ẩm quá cao!"
    alerts.push("Độ ẩm cao: " + humidity + "%")
    if (alertLevel !== "danger") alertLevel = "warning"
  } else if (humidity < 30) {
    humStatus = "🏜️ Không khí khô!"
    alerts.push("Độ ẩm thấp: " + humidity + "%")
    if (alertLevel !== "danger") alertLevel = "warning"
  } else {
    humStatus = "✅ Độ ẩm phù hợp"
  }

  let luxStatus = ""
  if (lux > 15000) {
    luxStatus = "☀️ Ánh sáng rất mạnh!"
    alerts.push("Cường độ ánh sáng cao: " + lux + " lx")
    if (alertLevel !== "danger") alertLevel = "warning"
  } else if (lux < 100) {
    luxStatus = "🌙 Ánh sáng yếu"
  } else {
    luxStatus = "✅ Ánh sáng tốt"
  }

  document.getElementById("tempStatus").textContent = tempStatus
  document.getElementById("humidityStatus").textContent = humStatus
  document.getElementById("luxStatus").textContent = luxStatus
  updateAlertCard(alerts, alertLevel)
}

function updateAlertCard(alerts, level) {
  const alertCard = document.getElementById("alertCard")
  const alertContent = document.getElementById("alertContent")

  alertCard.className = "card alert-card"

  if (alerts.length > 0) {
    alertCard.classList.add(level)
    let content = "<ul>"
    alerts.forEach((alert) => {
      content += `<li>${alert}</li>`
    })
    content += "</ul>"
    if (level === "danger") {
      content += "<p><strong>🚨 Cần hành động ngay lập tức!</strong></p>"
    } else if (level === "warning") {
      content += "<p><strong>⚠️ Cần theo dõi</strong></p>"
    }
    alertContent.innerHTML = content
  } else {
    alertContent.innerHTML = "<p>Hệ thống hoạt động bình thường 🌿</p>"
  }
}

function updateSpecialEffects(data) {
  const { tempC, humidity, lux } = data

  const fogEffect = document.getElementById("fogEffect")
  if (humidity > 85) {
    fogEffect.classList.add("active")
  } else {
    fogEffect.classList.remove("active")
  }

  const heatWarning = document.getElementById("heatWarning")
  if (tempC > 28) {
    heatWarning.classList.add("active")
  } else {
    heatWarning.classList.remove("active")
  }

  const brightLight = document.getElementById("brightLight")
  if (lux > 15000) {
    brightLight.classList.add("active")
  } else {
    brightLight.classList.remove("active")
  }
}

// ========================== LAMP CONTROL ==========================
function toggleLamp(checked) {
  if (mqttClient && mqttClient.connected) {
    mqttClient.publish(TOPICS.LIGHT, checked ? "on" : "off")
  }
  manualOverride = true
  lampState = checked
  if (!checked) {
    startLockTimer()
  } else {
    clearLockTimer()
  }
  updateLampUI()
}

function setAutoMode() {
  lampMode = "auto"
  manualOverride = false
  clearLockTimer()
  if (mqttClient && mqttClient.connected) {
    mqttClient.publish(TOPICS.MODE, "auto")
    
    // Immediately check and control lamp based on current light level
    const shouldTurnOn = currentLux < 100
    if (shouldTurnOn !== lampState) {
      lampState = shouldTurnOn
      mqttClient.publish(TOPICS.LIGHT, lampState ? "on" : "off")
      console.log(`🤖 Chuyển sang Auto mode: Đèn ${lampState ? 'BẬT' : 'TẮT'} (Ánh sáng: ${currentLux} lx)`)
    }
  }
  updateLampUI()
}

function setManualMode() {
  lampMode = "manual"
  if (mqttClient && mqttClient.connected) {
    mqttClient.publish(TOPICS.MODE, "manual")
  }
  updateLampUI()
}

function updateLampUI() {
  const toggle = document.getElementById("lampToggle")
  const status = document.getElementById("lampStatus")
  const autoBtn = document.getElementById("autoMode")
  const manualBtn = document.getElementById("manualMode")
  const lockTimerDiv = document.getElementById("lockTimer")

  toggle.checked = lampState
  status.textContent = lampState ? "Bật" : "Tắt"

  if (lampMode === "auto") {
    autoBtn.classList.add("active")
    manualBtn.classList.remove("active")
    toggle.disabled = true
  } else {
    autoBtn.classList.remove("active")
    manualBtn.classList.add("active")
    toggle.disabled = false
  }

  if (lockTimer) {
    lockTimerDiv.style.display = "flex"
  } else {
    lockTimerDiv.style.display = "none"
  }
}

function startLockTimer() {
  let timeLeft = 600

  lockTimer = setInterval(() => {
    timeLeft--
    const minutes = Math.floor(timeLeft / 60)
    const seconds = timeLeft % 60
    document.getElementById("lockTime").textContent = `${minutes}:${seconds.toString().padStart(2, "0")}`

    if (timeLeft <= 0) {
      clearLockTimer()
      manualOverride = false
      updateLampUI()
    }
  }, 1000)

  updateLampUI()
}

function clearLockTimer() {
  if (lockTimer) {
    clearInterval(lockTimer)
    lockTimer = null
  }
}

// ========================== CHART UPDATES ==========================
function updateChart(data) {
  const time = new Date().toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  })

  chart.data.labels.push(time)
  chart.data.datasets[0].data.push(data.tempC)
  chart.data.datasets[1].data.push(data.humidity)
  chart.data.datasets[2].data.push(data.lux / 100)

  if (chart.data.labels.length > MAX_DATA_POINTS) {
    chart.data.labels.shift()
    chart.data.datasets.forEach((dataset) => dataset.data.shift())
  }

  chart.update("none")
}

// ========================== LOG MANAGEMENT ==========================
function addToLog(data) {
  const now = new Date()
  const entry = {
    timestamp: now.toLocaleString("vi-VN"),
    timestampMs: now.getTime(), // Store milliseconds for filtering
    tempC: data.tempC,
    humidity: data.humidity,
    lux: data.lux,
    mode: data.mode,
    light: data.light,
  }

  logData.unshift(entry)

  // Remove entries older than 24 hours
  cleanOldData()

  // Save to localStorage for persistence
  saveLogData()

  // Only update log table every 10 seconds to avoid too frequent updates
  const currentTime = Date.now()
  if (currentTime - lastLogTableUpdate >= LOG_TABLE_UPDATE_INTERVAL) {
    updateLogTable()
    lastLogTableUpdate = currentTime
  }
  
  // Always update data status info
  updateDataStatusInfo()
}

function cleanOldData() {
  const now = Date.now()
  const retentionMs = DATA_RETENTION_HOURS * 60 * 60 * 1000
  logData = logData.filter(entry => (now - entry.timestampMs) < retentionMs)
}

function saveLogData() {
  try {
    localStorage.setItem('iot_log_data', JSON.stringify(logData))
  } catch (error) {
    console.error('Error saving log data:', error)
  }
}

function loadLogData() {
  try {
    const saved = localStorage.getItem('iot_log_data')
    if (saved) {
      logData = JSON.parse(saved)
      cleanOldData() // Clean old data on load
      
      // Force clear table before loading to ensure fresh data
      const tbody = document.getElementById("logTableBody")
      if (tbody) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 2rem">Đang tải dữ liệu...</td></tr>'
      }
      
      updateLogTable()
      console.log(`✅ Đã tải ${logData.length} bản ghi từ lưu trữ`)
    }
  } catch (error) {
    console.error('Error loading log data:', error)
    logData = []
  }
}

function updateLogTable() {
  const tbody = document.getElementById("logTableBody")

  // Show only latest MAX_LOG_ENTRIES, but keep all data in memory
  const displayData = logData.slice(0, MAX_LOG_ENTRIES)
  
  if (displayData.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 2rem">Chưa có dữ liệu...</td></tr>'
  } else {
    // Check if we need to rebuild the entire table (initial load or clear)
    const hasPlaceholder = tbody.querySelector('tr[colspan]')
    const currentRowCount = tbody.querySelectorAll('tr:not([colspan])').length
    
    // Only rebuild on initial load or after clear
    if (currentRowCount === 0 || hasPlaceholder) {
      tbody.innerHTML = ''
      displayData.forEach((entry, index) => {
        const row = document.createElement("tr")
        row.innerHTML = `
          <td>${entry.timestamp}</td>
          <td>${entry.tempC}°C ${getTemperatureSticker(entry.tempC)}</td>
          <td>${entry.humidity}% ${getHumiditySticker(entry.humidity)}</td>
          <td>${entry.lux} lx ${getLightSticker(entry.lux)}</td>
          <td>${entry.mode === "auto" ? "🤖 Tự động" : "👤 Thủ công"}</td>
          <td>${entry.light === "on" ? "💡 Bật" : "🌙 Tắt"}</td>
        `
        tbody.appendChild(row)
      })
    } else {
      // Check if first row matches the latest data entry
      const firstRow = tbody.querySelector('tr:first-child')
      const firstCellText = firstRow ? firstRow.querySelector('td:first-child')?.textContent : null
      
      // Only add new row if data is actually new
      if (firstCellText !== displayData[0]?.timestamp) {
        // New data arrived, add new row at the top with simple smooth effect
        const firstEntry = displayData[0]
        const row = document.createElement("tr")
        row.innerHTML = `
          <td>${firstEntry.timestamp}</td>
          <td>${firstEntry.tempC}°C ${getTemperatureSticker(firstEntry.tempC)}</td>
          <td>${firstEntry.humidity}% ${getHumiditySticker(firstEntry.humidity)}</td>
          <td>${firstEntry.lux} lx ${getLightSticker(firstEntry.lux)}</td>
          <td>${firstEntry.mode === "auto" ? "🤖 Tự động" : "👤 Thủ công"}</td>
          <td>${firstEntry.light === "on" ? "💡 Bật" : "🌙 Tắt"}</td>
        `
        row.classList.add("smooth-entry")
        tbody.insertBefore(row, tbody.firstChild)
        
        // Smooth scroll to top to show new entry
        const logContainer = document.querySelector('.log-container')
        if (logContainer && logContainer.scrollTop > 0) {
          logContainer.scrollTo({
            top: 0,
            behavior: 'smooth'
          })
        }
        
        // Remove animation class after animation completes
        setTimeout(() => {
          row.classList.remove("smooth-entry")
        }, 500)
        
        // Remove excess rows from bottom
        if (tbody.children.length > MAX_LOG_ENTRIES) {
          const lastRow = tbody.lastChild
          lastRow.classList.add("smooth-fade-out")
          setTimeout(() => {
            if (tbody.contains(lastRow)) {
              tbody.removeChild(lastRow)
            }
          }, 300)
        }
      }
    }
  }
  
  // Update status text
  updateDataStatusInfo()
}

function updateDataStatusInfo() {
  const statusElement = document.getElementById('dataStatusInfo')
  const nextExportElement = document.getElementById('nextExportInfo')
  
  if (statusElement) {
    const totalRecords = logData.length
    const oldestRecord = logData.length > 0 ? new Date(logData[logData.length - 1].timestampMs) : null
    const timeRange = oldestRecord ? Math.floor((Date.now() - oldestRecord.getTime()) / (60 * 60 * 1000)) : 0
    statusElement.innerHTML = `<i class="fas fa-database"></i> Tổng: ${totalRecords} bản ghi (${timeRange} giờ dữ liệu)`
  }
  
  if (nextExportElement && lastAutoExportTime) {
    const now = Date.now()
    const timeSinceLastExport = now - lastAutoExportTime
    const timeUntilNextExport = AUTO_EXPORT_INTERVAL - timeSinceLastExport
    
    if (timeUntilNextExport > 0) {
      const hoursRemaining = Math.floor(timeUntilNextExport / (60 * 60 * 1000))
      const minutesRemaining = Math.floor((timeUntilNextExport % (60 * 60 * 1000)) / (60 * 1000))
      nextExportElement.innerHTML = `<i class="fas fa-clock"></i> Xuất tự động sau: ${hoursRemaining}h ${minutesRemaining}m`
    } else {
      nextExportElement.innerHTML = `<i class="fas fa-check-circle"></i> Sẵn sàng xuất tự động`
    }
  }
}

function getTemperatureSticker(temp) {
  if (temp > 30) return "🔥"
  if (temp > 25) return "☀️"
  if (temp > 20) return "🌤️"
  if (temp > 15) return "🌥️"
  return "❄️"
}

function getHumiditySticker(humidity) {
  if (humidity > 80) return "💧"
  if (humidity > 60) return "💦"
  if (humidity > 40) return "💨"
  return "🏜️"
}

function getLightSticker(lux) {
  if (lux > 2000) return "☀️"
  if (lux > 500) return "🌤️"
  if (lux > 100) return "🌥️"
  return "🌙"
}

function generateFormattedCSV() {
  const now = new Date()
  const dateStr = now.toLocaleDateString('vi-VN')
  const timeStr = now.toLocaleTimeString('vi-VN')
  
  // Calculate statistics
  const totalRecords = logData.length
  const oldestEntry = logData[logData.length - 1]
  const newestEntry = logData[0]
  const timeRangeHours = oldestEntry && newestEntry 
    ? ((newestEntry.timestampMs - oldestEntry.timestampMs) / (1000 * 60 * 60)).toFixed(1)
    : 0
  
  const avgTemp = (logData.reduce((sum, e) => sum + parseFloat(e.tempC), 0) / totalRecords).toFixed(1)
  const avgHumidity = (logData.reduce((sum, e) => sum + parseFloat(e.humidity), 0) / totalRecords).toFixed(1)
  const avgLux = Math.round(logData.reduce((sum, e) => sum + parseFloat(e.lux), 0) / totalRecords)

  // Create beautiful CSV table with proper formatting
  const separator = "─".repeat(120)
  const headers = ["Thời Gian", "Nhiệt Độ (°C)", "Độ Ẩm (%)", "Ánh Sáng (lx)", "Chế Độ", "Trạng Thái Đèn"]
  
  const csvLines = [
    "╔═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════╗",
    `║                                     BÁO CÁO DỮ LIỆU CẢM BIẾN IoT                                                     ║`,
    "╠═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════╣",
    `║ Ngày xuất: ${dateStr.padEnd(20)} │ Thời gian: ${timeStr.padEnd(20)} │ Tổng số bản ghi: ${String(totalRecords).padEnd(25)}║`,
    `║ Khoảng thời gian: ${timeRangeHours}h${' '.repeat(79 - timeRangeHours.length)}║`,
    "╠═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════╣",
    `║ Thống Kê Trung Bình:${' '.repeat(93)}║`,
    `║   • Nhiệt độ TB: ${avgTemp}°C${' '.repeat(97 - avgTemp.length)}║`,
    `║   • Độ ẩm TB: ${avgHumidity}%${' '.repeat(100 - avgHumidity.length)}║`,
    `║   • Ánh sáng TB: ${avgLux} lx${' '.repeat(97 - String(avgLux).length)}║`,
    "╚═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════╝",
    "",
    separator,
    headers.join(" │ "),
    separator,
    ...logData.map((entry) => {
      const mode = entry.mode === "auto" ? "Tự động" : "Thủ công"
      const light = entry.light === "on" ? "Bật" : "Tắt"
      return [
        entry.timestamp.padEnd(19),
        String(entry.tempC).padEnd(14),
        String(entry.humidity).padEnd(11),
        String(entry.lux).padEnd(16),
        mode.padEnd(11),
        light.padEnd(16)
      ].join(" │ ")
    }),
    separator,
    `Tổng số bản ghi: ${totalRecords}`,
    `Xuất lúc: ${dateStr} ${timeStr}`,
    ""
  ]

  return csvLines.join("\n")
}

function exportLog() {
  if (logData.length === 0) {
    alert("Không có dữ liệu để xuất!")
    return
  }

  const now = new Date()
  const csvContent = generateFormattedCSV()
  
  // Add BOM for UTF-8 to ensure Excel displays Vietnamese correctly
  const BOM = "\uFEFF"
  const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" })
  const link = document.createElement("a")
  link.href = URL.createObjectURL(blob)
  
  const fileName = `IoT_BaoCao_${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}.csv`
  link.download = fileName
  link.click()
  
  console.log(`✅ Đã xuất ${logData.length} bản ghi vào file: ${fileName}`)
}

function clearLog() {
  if (confirm("Bạn có chắc chắn muốn xóa tất cả dữ liệu?")) {
    logData = []
    localStorage.removeItem('iot_log_data')
    updateLogTable()

    chart.data.labels = []
    chart.data.datasets.forEach((dataset) => (dataset.data = []))
    chart.update()

    document.getElementById("aiContent").innerHTML = "<p>🤖 Đang thu thập dữ liệu để phân tích...</p>"
  }
}

// ========================== AUTO EXPORT ==========================
function loadLastExportTime() {
  try {
    const saved = localStorage.getItem('last_auto_export_time')
    if (saved) {
      lastAutoExportTime = parseInt(saved)
      console.log(`✅ Lần xuất cuối: ${new Date(lastAutoExportTime).toLocaleString('vi-VN')}`)
    }
  } catch (error) {
    console.error('Error loading last export time:', error)
  }
}

function saveLastExportTime() {
  try {
    lastAutoExportTime = Date.now()
    localStorage.setItem('last_auto_export_time', lastAutoExportTime.toString())
  } catch (error) {
    console.error('Error saving last export time:', error)
  }
}

function initializeAutoExport() {
  // Load saved data first
  loadLogData()
  
  // Check if we need to export immediately
  checkAndExportIfNeeded()
  
  // Set up recurring check every hour
  autoExportTimer = setInterval(() => {
    checkAndExportIfNeeded()
  }, 60 * 60 * 1000) // Check every hour
  
  // Update countdown display every minute
  setInterval(() => {
    updateDataStatusInfo()
  }, 60 * 1000) // Update every minute
  
  console.log('✅ Tự động xuất CSV được kích hoạt (mỗi 24 giờ)')
}

function checkAndExportIfNeeded() {
  const now = Date.now()
  
  if (!lastAutoExportTime) {
    // First time, set the time but don't export
    saveLastExportTime()
    return
  }
  
  const timeSinceLastExport = now - lastAutoExportTime
  
  if (timeSinceLastExport >= AUTO_EXPORT_INTERVAL) {
    if (logData.length > 0) {
      autoExportLog()
      console.log('✅ Tự động xuất CSV sau 24 giờ')
    }
    saveLastExportTime()
  } else {
    const hoursRemaining = Math.floor((AUTO_EXPORT_INTERVAL - timeSinceLastExport) / (60 * 60 * 1000))
    console.log(`⏰ Còn ${hoursRemaining} giờ đến lần xuất tự động tiếp theo`)
  }
}

function autoExportLog() {
  if (logData.length === 0) return

  const now = new Date()
  const csvContent = generateFormattedCSV()
  
  // Add BOM for UTF-8 to ensure Excel displays Vietnamese correctly
  const BOM = "\uFEFF"
  const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" })
  const link = document.createElement("a")
  link.href = URL.createObjectURL(blob)
  
  const fileName = `IoT_TuDong_${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}.csv`
  link.download = fileName
  link.click()
  
  // Show notification
  showNotification(`✅ Đã tự động xuất ${logData.length} bản ghi`)
  console.log(`✅ Tự động xuất file: ${fileName}`)
}

function showNotification(message) {
  const notification = document.createElement('div')
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: var(--accent-color);
    color: white;
    padding: 1rem 1.5rem;
    border-radius: 10px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
    z-index: 10000;
    animation: slideIn 0.3s ease-out;
  `
  notification.textContent = message
  document.body.appendChild(notification)
  
  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease-out'
    setTimeout(() => notification.remove(), 300)
  }, 3000)
}

// ========================== AI TRAINING DATA ==========================
async function loadTrainingData() {
  try {
    const response = await fetch('cay_ua_bong_training_data.json')
    trainingData = await response.json()
    console.log(`✅ Đã tải ${trainingData.length} mẫu dữ liệu huấn luyện cho cây ưa bóng`)
  } catch (error) {
    console.error('❌ Không thể tải dữ liệu huấn luyện:', error)
    trainingData = []
  }
}

function findClosestMatch(currentData) {
  if (trainingData.length === 0) return null

  let closestMatch = null
  let minDistance = Infinity

  trainingData.forEach(sample => {
    // Tính khoảng cách Euclidean có trọng số
    const humidityDiff = (currentData.humidity - sample.do_am) / 100 // Chuẩn hóa 0-100%
    const tempDiff = (currentData.tempC - sample.nhiet_do) / 50 // Chuẩn hóa khoảng -10 đến 40°C
    const luxDiff = (currentData.lux - sample.anh_sang) / 5000 // Chuẩn hóa 0-5000 lux
    
    const distance = Math.sqrt(
      Math.pow(humidityDiff * 1.2, 2) + // Độ ẩm quan trọng hơn
      Math.pow(tempDiff * 1.0, 2) + 
      Math.pow(luxDiff * 0.8, 2) // Ánh sáng ít quan trọng hơn
    )

    if (distance < minDistance) {
      minDistance = distance
      closestMatch = sample
    }
  })

  return { match: closestMatch, distance: minDistance }
}

function getStatusIcon(status) {
  const icons = {
    'Tốt': '✅',
    'Khá tốt': '👍',
    'Trung bình': '⚠️',
    'Cảnh báo': '⚠️',
    'Cảnh báo nhẹ': '⚠️',
    'Nguy hiểm': '🚨'
  }
  return icons[status] || '📊'
}

function getStatusColor(status) {
  const colors = {
    'Tốt': '#10b981',
    'Khá tốt': '#3b82f6',
    'Trung bình': '#f59e0b',
    'Cảnh báo': '#f59e0b',
    'Cảnh báo nhẹ': '#f59e0b',
    'Nguy hiểm': '#ef4444'
  }
  return colors[status] || '#6b7280'
}

// ========================== AI INSIGHTS ==========================
function updateAIInsights() {
  if (logData.length < 1) {
    document.getElementById("aiContent").innerHTML = "<p>🤖 Đang thu thập dữ liệu để phân tích...</p>"
    return
  }

  const recentData = logData.slice(0, 20)
  const analysis = analyzeData(recentData)
  const currentData = logData[0]

  // Tìm mẫu gần nhất từ dữ liệu huấn luyện
  const aiPrediction = findClosestMatch(currentData)
  
  console.log('Current data:', currentData)
  console.log('AI Prediction:', aiPrediction)
  console.log('Training data loaded:', trainingData.length, 'samples')
  
  let plantCareSection = ''
  if (trainingData.length === 0) {
    plantCareSection = `
      <div class="plant-care-analysis" style="margin-top: 1.5rem; padding: 1.5rem; background: var(--bg-accent); border-radius: 12px; border-left: 4px solid #f59e0b;">
        <h4 style="margin-bottom: 1rem;">🌿 Phân Tích Chăm Sóc Cây Ưa Bóng</h4>
        <p style="color: var(--text-muted);">⚠️ Đang tải dữ liệu huấn luyện AI...</p>
      </div>
    `
  } else if (aiPrediction && aiPrediction.match) {
    const match = aiPrediction.match
    const statusColor = getStatusColor(match.trang_thai)
    const statusIcon = getStatusIcon(match.trang_thai)
    const confidence = Math.max(0, Math.min(100, (1 - aiPrediction.distance) * 100)).toFixed(0)
    
    plantCareSection = `
      <div class="plant-care-analysis" style="margin-top: 1.5rem; padding: 1.5rem; background: var(--bg-accent); border-radius: 12px; border-left: 4px solid ${statusColor};">
        <h4 style="margin-bottom: 1rem;">🌿 Phân Tích Chăm Sóc Cây Ưa Bóng</h4>
        <div style="margin-bottom: 1rem;">
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
            <strong>Trạng thái:</strong>
            <span style="color: ${statusColor}; font-weight: bold; font-size: 1.1rem;">
              ${statusIcon} ${match.trang_thai}
            </span>
            <span style="color: var(--text-muted); font-size: 0.9rem;">(Độ tin cậy: ${confidence}%)</span>
          </div>
        </div>
        <div style="background: var(--bg-secondary); padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
          <strong style="color: var(--accent-color);">💡 Lời khuyên:</strong>
          <p style="margin: 0.5rem 0 0 0; line-height: 1.6;">${match.loi_khuyen}</p>
        </div>
        <div style="background: var(--bg-secondary); padding: 1rem; border-radius: 8px;">
          <strong style="color: var(--accent-color);">🔧 Hành động:</strong>
          <p style="margin: 0.5rem 0 0 0; line-height: 1.6; font-weight: 500;">${match.hanh_dong}</p>
        </div>
        <div style="margin-top: 1rem; padding: 0.75rem; background: rgba(16, 185, 129, 0.1); border-radius: 8px; font-size: 0.9rem;">
          <strong>📌 Điều kiện tối ưu cho cây ưa bóng:</strong><br>
          • Độ ẩm: 60-70% | • Nhiệt độ: 18-24°C | • Ánh sáng: 1000-1500 lux
        </div>
      </div>
    `
  }

  const content = `
    <div class="ai-analysis">
      <h4>📊 Phân Tích Dữ Liệu (${recentData.length} mẫu gần nhất)</h4>
      <div class="stats-grid">
        <div class="stat-item">
          <strong>🌡️ Nhiệt độ:</strong> TB: ${analysis.temp.avg}°C | Min: ${analysis.temp.min}°C | Max: ${analysis.temp.max}°C
          <br><em>${analysis.temp.trend}</em>
        </div>
        <div class="stat-item">
          <strong>💧 Độ ẩm:</strong> TB: ${analysis.humidity.avg}% | Min: ${analysis.humidity.min}% | Max: ${analysis.humidity.max}%
          <br><em>${analysis.humidity.trend}</em>
        </div>
        <div class="stat-item">
          <strong>☀️ Ánh sáng:</strong> TB: ${analysis.lux.avg} lx | Min: ${analysis.lux.min} lx | Max: ${analysis.lux.max} lx
          <br><em>${analysis.lux.trend}</em>
        </div>
      </div>
      ${plantCareSection}
      <div class="predictions" style="margin-top: 1.5rem;">
        <h4>🔮 Dự Báo (10 phút tới)</h4>
        <ul>
          <li><strong>Nhiệt độ:</strong> ${analysis.predictions.temp}°C</li>
          <li><strong>Độ ẩm:</strong> ${analysis.predictions.humidity}%</li>
          <li><strong>Ánh sáng:</strong> ${analysis.predictions.lux} lx</li>
          <li><strong>Khả năng mưa:</strong> ${analysis.rainChance}%</li>
        </ul>
      </div>
      <div class="recommendations">
        <h4>💡 Khuyến Nghị Chung</h4>
        <ul>
          ${analysis.recommendations.map((rec) => `<li>${rec}</li>`).join("")}
        </ul>
      </div>
    </div>
  `

  document.getElementById("aiContent").innerHTML = content
}

function analyzeData(data) {
  const temps = data.map((d) => d.tempC)
  const humidities = data.map((d) => d.humidity)
  const luxes = data.map((d) => d.lux)

  const analysis = {
    temp: calculateStats(temps, "🌡️"),
    humidity: calculateStats(humidities, "💧"),
    lux: calculateStats(luxes, "☀️"),
    predictions: {},
    recommendations: [],
    rainChance: 0,
  }

  analysis.predictions.temp = (analysis.temp.avgNum + analysis.temp.slope * 10).toFixed(1)
  analysis.predictions.humidity = Math.max(
    0,
    Math.min(100, analysis.humidity.avgNum + analysis.humidity.slope * 10),
  ).toFixed(0)
  analysis.predictions.lux = Math.max(0, analysis.lux.avgNum + analysis.lux.slope * 10).toFixed(0)

  if (analysis.humidity.avgNum > 70 && analysis.temp.avgNum < 25) {
    analysis.rainChance = Math.min(85, 30 + (analysis.humidity.avgNum - 70) * 2)
  } else {
    analysis.rainChance = Math.max(5, 20 - analysis.temp.avgNum)
  }

  if (analysis.temp.avgNum > 28) {
    analysis.recommendations.push("🌡️ Nhiệt độ cao: Tăng cường tưới nước, sử dụng lưới che nắng")
  }
  if (analysis.humidity.avgNum > 85) {
    analysis.recommendations.push("💧 Độ ẩm cao: Cải thiện thông gió, kiểm tra thoát nước")
  }
  if (analysis.lux.avgNum < 100) {
    analysis.recommendations.push("💡 Ánh sáng yếu: Bật đèn bổ sung cho cây trồng")
  }
  if (analysis.rainChance > 70) {
    analysis.recommendations.push("🌧️ Khả năng mưa cao: Chuẩn bị che chắn, kiểm tra hệ thống thoát nước")
  }

  if (analysis.recommendations.length === 0) {
    analysis.recommendations.push("✅ Môi trường tốt: Tiếp tục duy trì chế độ hiện tại")
  }

  return analysis
}

function calculateStats(values, emoji) {
  const avg = values.reduce((a, b) => a + b, 0) / values.length
  const min = Math.min(...values)
  const max = Math.max(...values)

  let slope = 0
  if (values.length > 1) {
    const n = values.length
    const sumX = (n * (n - 1)) / 2
    const sumY = values.reduce((a, b) => a + b, 0)
    const sumXY = values.reduce((sum, y, x) => sum + x * y, 0)
    const sumX2 = (n * (n - 1) * (2 * n - 1)) / 6
    slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX)
  }

  let trend = ""
  if (slope > 0.1) trend = `${emoji} Xu hướng tăng`
  else if (slope < -0.1) trend = `${emoji} Xu hướng giảm`
  else trend = `${emoji} Ổn định`

  return {
    avgNum: avg,
    minNum: min,
    maxNum: max,
    avg: avg.toFixed(1),
    min: min.toFixed(1),
    max: max.toFixed(1),
    slope,
    trend,
  }
}

// ========================== THEME TOGGLE ==========================
function toggleTheme() {
  const body = document.body
  const currentTheme = body.getAttribute("data-theme") || "light"
  const newTheme = currentTheme === "dark" ? "light" : "dark"

  applyTheme(newTheme)

  console.log(`👤 Theme manually switched to: ${newTheme} mode`)
}

// ========================== AUTO THEME SCHEDULER ==========================
function initializeAutoThemeScheduler() {
  // Check theme immediately on load
  updateThemeBasedOnTime()

  // Check every minute
  setInterval(updateThemeBasedOnTime, 60000)
}

function updateThemeBasedOnTime() {
  const now = new Date()
  const hours = now.getHours()

  const body = document.body
  const currentTheme = body.getAttribute("data-theme") || "light"

  let newTheme = "light"

  // 19:00 (7 PM) to 7:00 (7 AM) is dark mode
  if (hours >= 19 || hours < 7) {
    newTheme = "dark"
  } else {
    newTheme = "light"
  }

  // Only update if theme needs to change
  if (currentTheme !== newTheme) {
    applyTheme(newTheme)
  }
}

function applyTheme(theme) {
  const body = document.body
  const themeBtn = document.getElementById("toggleTheme")
  const celestialBody = document.getElementById("celestialBody")

  body.setAttribute("data-theme", theme)

  if (theme === "dark") {
    themeBtn.innerHTML = '<i class="fas fa-sun"></i>'
    celestialBody.className = "celestial-body moon"
  } else {
    themeBtn.innerHTML = '<i class="fas fa-moon"></i>'
    celestialBody.className = "celestial-body sun"
  }

  console.log(`🌍 Theme automatically switched to: ${theme} mode at ${new Date().toLocaleTimeString()}`)
}

// ========================== CONNECTION STATUS ==========================
function updateConnectionStatus(connected) {
  const status = document.getElementById("connectionStatus")
  const icon = status.querySelector("i")
  const text = status.querySelector("span")

  if (connected) {
    status.className = "connection-status connected"
    icon.className = "fas fa-wifi"
    text.textContent = "Kết Nối Thành Công!"
  } else {
    status.className = "connection-status disconnected"
    icon.className = "fas fa-wifi-slash"
    text.textContent = "Mất kết nối..."
  }
}

function hideLoadingScreen() {
  const loadingScreen = document.getElementById("loadingScreen")
  loadingScreen.style.opacity = "0"
  setTimeout(() => {
    loadingScreen.style.display = "none"
  }, 500)
}

// ========================== MOCK DATA (FOR DEMO) ==========================
function startMockData() {
  console.log("🎭 Starting mock data for demo...")
  updateConnectionStatus(false)

  mockInterval = setInterval(() => {
    const mockData = {
      tempC: parseFloat((20 + Math.random() * 15).toFixed(1)),
      humidity: Math.floor(40 + Math.random() * 40),
      lux: Math.floor(100 + Math.random() * 2000),
      mode: lampMode,
      light: lampState ? "on" : "off",
    }

    updateDashboard(mockData)
    addToLog(mockData)
    updateChart(mockData)
    updateAIInsights()
  }, 4000)
}

// ========================== ERROR HANDLING ==========================
window.addEventListener("error", (e) => {
  console.error("Global error:", e.error)
})

window.addEventListener("unhandledrejection", (e) => {
  console.error("Unhandled promise rejection:", e.reason)
})

// ========================== CLEANUP ==========================
window.addEventListener("beforeunload", () => {
  if (mqttClient && mqttClient.connected) {
    mqttClient.end()
  }
  if (mockInterval) {
    clearInterval(mockInterval)
  }
  if (lockTimer) {
    clearInterval(lockTimer)
  }
})

function updateAlert(message) {
  console.log("Alert received:", message)
}
