# Vigil City - 3D Financial Air Traffic Control System

A real-time 3D fraud detection visualization system built with React, React Three Fiber, and Three.js. This MVP demonstrates transaction flows between major financial hubs with AI-powered risk scoring.

## Features

✨ **3D Visualization**
- Dark-themed 3D environment with animated grid
- 8 financial nodes (Towers) representing major banks/exchanges
- Tower height represents liquidity (mock static values)
- Dynamic glow effects that pulse red for high-risk transactions

🔴 **Transaction Visualization**
- Animated transaction flows as glowing particles and lines
- Green particles for low-risk transactions
- Red particles for high-risk transactions (risk score > 0.8)
- Line thickness represents transaction amount (normalized 0-10 scale)

🤖 **Fraud Detection AI**
- Mock XGBoost-style scoring algorithm
- Risk scores range from 0.0 to 1.0
- Considers factors: transaction amount, device type, location anomalies, fraud patterns
- AI reasoning explanations: "Location Anomaly", "Large Amount", "Mobile Device", etc.

📊 **Mock Data**
- IEEE-CIS Fraud Detection schema compliance
- Includes: TransactionID, TransactionAmt, DeviceType, CardID, addr1, isFraud
- Dynamic transaction generation (new transactions every 2 seconds)
- 8 major world financial centers

🎯 **Interactive UI**
- Click on towers to see detailed transaction information
- Detail panel shows: DeviceType, CardID, Risk Score, AI reasoning
- Real-time stats overlay (node count, active transactions, alerts)
- High-risk alert counter
- Mouse controls: Orbit camera with left-click drag, pan with middle-click, zoom with scroll

## Technical Stack

- **React 18** - UI framework
- **React Three Fiber** - Three.js renderer
- **Three.js** - 3D graphics
- **Drei** - R3F utilities (OrbitControls, Grid, Camera)
- **Vite** - Build tool and dev server

## Project Structure

```
vigil-city/
├── src/
│   ├── main.jsx          # Entry point
│   ├── App.jsx           # Main app component
│   └── VigilCity.jsx     # Complete 3D visualization component
├── index.html            # HTML template
├── vite.config.js        # Vite configuration
├── package.json          # Dependencies
└── README.md             # This file
```

## Installation & Setup

### Prerequisites
- Node.js 16+ installed
- npm or yarn package manager

### Step 1: Install Dependencies

```bash
cd "vigil city"
npm install
```

This installs:
- React and React DOM
- Three.js and @react-three/fiber
- Drei utilities
- Vite dev server

### Step 2: Run Development Server

```bash
npm run dev
```

The application will automatically open in your browser at `http://localhost:3000`

### Step 3: Build for Production

```bash
npm run build
```

Output files go to the `dist/` directory.

## Usage Guide

### Viewing the Visualization

1. **Rotate Camera**: Click and drag with left mouse button
2. **Pan Camera**: Right-click or middle-click and drag
3. **Zoom**: Scroll mouse wheel
4. **Select Nodes**: Click on any tower to see its details

### Understanding the Display

**Top-Left Panel (Stats)**
- Shows total nodes (8 financial centers)
- Displays active transaction count
- Shows currently selected node

**Top-Right Panel (Risk Alert)**
- Red indicator showing high-risk flagged transactions
- Count of transactions with risk score > 0.8

**Bottom-Right Panel (Details)**
- Appears when you click a tower
- Shows transaction details: ID, amount, device, card
- Displays risk score and AI reasoning
- Shows how many related transactions exist

### Color Coding

- 🟢 **Green**: Low-risk transactions (safe)
- 🔴 **Red**: High-risk transactions (flagged for review)
- 🟠 **Yellow**: Status/warning indicators

## Mock Data Schema

Transaction objects follow this structure:

```javascript
{
  transactionID: string,      // e.g., "TXN_000001"
  transactionAmt: number,     // 0-50000 (USD)
  deviceType: string,         // "mobile" | "desktop" | "tablet" | "unknown"
  cardID: string,             // Credit card identifier
  addr1: string,              // Source location (e.g., "New York")
  destAddr: string,           // Destination location
  srcNodeId: number,          // Source node index (0-7)
  destNodeId: number,         // Destination node index (0-7)
  isFraud: number,            // 0 or 1
  timestamp: number,          // Unix timestamp
  riskScore: number           // 0.0-1.0 (calculated by AI)
}
```

## Financial Nodes

The 8 major financial hubs represented in Vigil City:

1. **New York** - Position: [-15, 0, -15]
2. **London** - Position: [15, 0, -15]
3. **Tokyo** - Position: [15, 0, 15]
4. **Sydney** - Position: [-15, 0, 15]
5. **Toronto** - Position: [0, 0, -20]
6. **Dubai** - Position: [0, 0, 20]
7. **Singapore** - Position: [-20, 0, 0]
8. **Frankfurt** - Position: [20, 0, 0]

## AI Risk Scoring

The mock XGBoost-style scoring function (`calculateRiskScore()`) considers:

- **Transaction Amount** (+0.3 if >$10K, +0.2 if >$25K)
- **Device Type** (+0.15 if mobile)
- **Anomalies** (+0.2 for unusual patterns, +0.15 for location anomalies)
- **Fraud Indicator** (+0.4 if marked in mock data)
- **Random Noise** (+0.0-0.1 variation)

Final score is clamped to 0.0-1.0 range.

## Real-Time Updates

- New transactions are generated every 2 seconds
- Transaction visualization updates continuously
- Towers pulse with activity
- Effects scale with transaction volume and risk level

## Customization

### Adjusting Parameters

Open `src/VigilCity.jsx` and modify:

```javascript
// Number of initial transactions
const txns = generateMockTransactions(150);

// Transaction generation interval (milliseconds)
const interval = setInterval(() => { ... }, 2000);

// Risk scoring thresholds
if (transaction.transactionAmt > 10000) score += 0.3;

// Visual parameters
const pulse = 0.5 + Math.sin(time * 2) * 0.5;  // Pulse speed
liquidity={8 + Math.random() * 4}              // Tower height range
```

### Adding More Nodes

1. Add new location object to `locations` array in `generateMockTransactions()`
2. Update node positions to match
3. The visualization automatically scales to accommodate

### Changing Color Scheme

Search for color hex codes in `VigilCity.jsx`:
- `#00ff88` - Green (low risk)
- `#ff3333` - Red (high risk)
- `#0a0e27` - Dark background
- `#ffaa00` - Orange accents

## Performance Notes

- Optimized for 50-200 concurrent transactions
- Particle system is WebGL-accelerated
- Camera controls use orbit controls for smooth interaction
- Frame rate targets 60 FPS on modern systems

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 15+
- Requires WebGL 2.0 support

## Troubleshooting

### App won't start
```bash
# Clear node_modules and reinstall
rm -r node_modules package-lock.json
npm install
npm run dev
```

### 3D scene is blank/black
- Ensure your graphics drivers are updated
- Try disabling browser extensions
- Check that WebGL is enabled in your browser

### Poor performance
- Reduce number of transactions: `generateMockTransactions(50)`
- Lower particle count or remove transaction lines
- Use a more powerful GPU or close other applications

## Future Enhancements

- Real market data integration
- Machine learning model implementation
- Multi-window drill-down analysis
- Historical transaction playback
- Real-time alert notifications
- Advanced filtering and search
- Custom risk model configuration
- Export capabilities (PDF reports, CSV data)

## License

MIT

## Contact

For questions or issues, create an issue in the project repository.

---

**Built with ❤️ for Financial Fraud Detection Visualization**

Created: March 2026 | Last Updated: March 31, 2026
