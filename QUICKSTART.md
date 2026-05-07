# Quick Start Guide - Vigil City

## 🚀 Get Running in 3 Steps

### 1️⃣ Install Dependencies
```bash
cd "vigil city"
npm install
```
⏱️ Takes ~1-2 minutes

### 2️⃣ Start Development Server
```bash
npm run dev
```
✅ Opens automatically at `http://localhost:3000`

### 3️⃣ Interact with the Visualization
- **Rotate**: Click & drag with mouse
- **Zoom**: Scroll wheel
- **Click towers**: See transaction details

## 📊 What You'll See

- **8 Financial Towers** arranged in a 3D grid
- **Green particles** flowing between towers = safe transactions
- **Red particles** flowing between towers = high-risk transactions
- **Glowing lines** connecting towers showing active channels
- **Stats panel** (top-left) showing real-time metrics
- **Alert panel** (top-right) showing high-risk count
- **Details panel** (bottom-right) when you click a tower

## 🎮 Controls Cheat Sheet

| Action | Control |
|--------|---------|
| Rotate camera | Left-click + drag |
| Pan camera | Right-click + drag |
| Zoom in/out | Scroll wheel |
| Select node | Click on a tower |
| Close details | Click elsewhere on canvas |

## 🔧 Key Features

✅ Real-time transaction generation (new txns every 2 seconds)
✅ Mock XGBoost-style risk scoring
✅ AI reasoning explanations
✅ Dark professional UI
✅ Smooth 3D animations
✅ Interactive tower selection
✅ High-risk alerts

## 📁 Project Files

```
vigil-city/
├── src/
│   ├── VigilCity.jsx      ← MAIN COMPONENT (everything in one file!)
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── package.json
├── vite.config.js
├── README.md              ← Full documentation
└── .gitignore
```

## 🛠️ Build & Deploy

**Build for production:**
```bash
npm run build
```

**Deploy:**
```bash
npm run preview  # Test production build locally
```

## 💡 Pro Tips

1. **Explore the 3D space**: Zoom in/out to see different perspectives
2. **Watch the flow**: Notice how particles move from source to destination
3. **Monitor alerts**: Watch the red counter for high-risk detection
4. **Click everything**: Try clicking different towers to see various transactions

## ⚡ Performance

- Runs smoothly on most modern systems
- 60 FPS target
- Works on laptops and desktops
- WebGL acceleration enabled

## 🐛 Having Issues?

```bash
# Clear cache and reinstall
rm -r node_modules package-lock.json
npm install
npm run dev
```

## 📚 Want to Customize?

Open `src/VigilCity.jsx` and look for:
- `generateMockTransactions()` - To adjust transaction amount/frequency
- `calculateRiskScore()` - To modify risk algorithm
- Color hex codes - To change color scheme
- Node positions - To add/move financial centers

## 🎯 Next Steps

1. ✅ Run `npm install`
2. ✅ Run `npm run dev`
3. ✅ Explore the 3D city
4. ✅ Click towers for details
5. ✅ Check out the detailed README.md for more info

**That's it! You're ready to visualize financial fraud detection in real-time! 🎉**

---

Questions? Check the main README.md for comprehensive documentation.
