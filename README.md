---

# 🚨 GHOST GUARD AI – Route Safety Monitoring Demo
GHOST GUARD  AI is a futuristic web demo that simulates **AI-powered route safety monitoring**. It blends neon-styled visuals with interactive JavaScript logic to create an immersive experience of safe route planning, live risk telemetry, and emergency alerts.

---

## ✨ Features

### 🎨 UI & Styling
- **Neon-inspired design** with gradients, glowing titles, and glass panels.
- **Dynamic background effects**: orbit animations, grid overlays, and scanning lines.
- **Responsive layout** for desktop and mobile screens.
- **Custom components**:
  - Hero section with glowing titles.
  - Route map with safe/danger paths.
  - Stats cards with animated bars.
  - Emergency modals and alert screens.

### ⚙️ Core Functionality
- **Route Selection**: Choose source and destination.
- **AI Telemetry Simulation**:
  - Safety score, crowd density, lighting, and crime risk.
  - Animated bars and live updates.
- **Risk Monitoring**:
  - Periodic telemetry drift and spikes.
  - Traveler marker movement across the map.
- **Safety Check Popups**:
  - Triggered when risk exceeds thresholds.
  - User can confirm safety or arm emergency mode.
- **Emergency Countdown**:
  - 16–24 second countdown with animated ring pulse.
  - Logs response pipeline engagement.
- **Emergency Alert Screen**:
  - Displays simulated GPS, dispatch call, and contact alerts.
  - Siren-style animations for urgency.

### 🛠️ Error & Toast System
- **Validation errors** with neon-red flicker animations.
- **Toast notifications** for user feedback (e.g., “Monitoring Continued”, “Emergency Alert Active”).

---

## 📂 Project Structure

```
project/
│── index.html        # Main HTML file (not provided here, but required)
│── style.css         # Neon-styled UI design
│── script.js         # Core monitoring & emergency logic
```

---

## 🚀 Getting Started

1. **Clone or download** the project files.
2. Create a simple `index.html` and link the CSS and JS:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>SafeCommute AI</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div id="screen-landing" class="screen active">...</div>
  <div id="screen-route" class="screen">...</div>
  <div id="screen-alert" class="screen">...</div>

  <div id="toast" class="toast" hidden></div>

  <script src="script.js"></script>
</body>
</html>
```

3. Open the project in a browser or use **VS Code Live Server** for smooth development.

---

## 🎮 Usage Flow

1. **Landing Screen**: Select source and destination.
2. **Route Screen**: AI computes safest corridor and shows telemetry.
3. **Start Monitoring**: Live risk monitoring begins.
4. **Safety Check Popup**: Appears if risk exceeds threshold.
   - ✅ “Yes, I’m Safe” → Continue monitoring.
   - ❌ “No, I’m Unsafe” → Arm emergency countdown.
5. **Emergency Countdown**: If not canceled, triggers full emergency alert.
6. **Alert Screen**: Displays simulated emergency response actions.

---

## ⚡ Tech Highlights

- **CSS Variables** for theme consistency.
- **Glassmorphism** panels with blur and gradients.
- **JavaScript State Machine** for monitoring modes:
  - `running`, `monitoringActive`, `emergencyArmed`, `emergencyTriggered`.
- **Randomized Telemetry** for demo realism.
- **Animations** injected dynamically via JavaScript.

---

## 🧪 Demo Notes

- This is a **simulation/demo project** – no real GPS or emergency services are contacted.
- Risk telemetry and alerts are **randomized for effect**.
- Designed for **educational and presentation purposes**.

---

## 📜 License

This project is provided for **demo and educational use**.  
Feel free to adapt and extend it for your own projects.

---
