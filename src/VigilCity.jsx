import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Grid, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';

// ============================================================================
// MOCK DATA & UTILITIES
// ============================================================================

/**
 * Generate mock transaction data following IEEE-CIS Fraud Detection schema
 */
const generateMockTransactions = (count = 200) => {
  const deviceTypes = ['mobile', 'desktop', 'tablet', 'unknown'];
  const cardTypes = ['VISA', 'MASTERCARD', 'AMEX', 'DISCOVER'];
  const locations = [
    { addr1: 'New York', id: 0, pos: [-15, 0, -15] },
    { addr1: 'London', id: 1, pos: [15, 0, -15] },
    { addr1: 'Tokyo', id: 2, pos: [15, 0, 15] },
    { addr1: 'Sydney', id: 3, pos: [-15, 0, 15] },
    { addr1: 'Toronto', id: 4, pos: [0, 0, -20] },
    { addr1: 'Dubai', id: 5, pos: [0, 0, 20] },
    { addr1: 'Singapore', id: 6, pos: [-20, 0, 0] },
    { addr1: 'Frankfurt', id: 7, pos: [20, 0, 0] },
  ];

  const transactions = [];
  for (let i = 0; i < count; i++) {
    const srcLocation = locations[Math.floor(Math.random() * locations.length)];
    const destLocation = locations[Math.floor(Math.random() * locations.length)];
    
    if (srcLocation.id === destLocation.id) continue;

    transactions.push({
      transactionID: `TXN_${i.toString().padStart(6, '0')}`,
      transactionAmt: Math.random() * 50000,
      deviceType: deviceTypes[Math.floor(Math.random() * deviceTypes.length)],
      cardID: `${cardTypes[Math.floor(Math.random() * cardTypes.length)]}_${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
      addr1: srcLocation.addr1,
      destAddr: destLocation.addr1,
      srcNodeId: srcLocation.id,
      destNodeId: destLocation.id,
      srcPos: srcLocation.pos,
      destPos: destLocation.pos,
      timestamp: Date.now() + Math.random() * 5000,
      isFraud: Math.random() > 0.9 ? 1 : 0,
    });
  }
  return transactions;
};

/**
 * Mock XGBoost-style risk scoring function
 * Returns a risk score between 0.0 and 1.0
 */
const calculateRiskScore = (transaction, seed = 0) => {
  // Use seeded random for consistency
  const pseudoRandom = (s) => {
    const x = Math.sin(s) * 10000;
    return x - Math.floor(x);
  };

  let score = 0;

  // High transaction amount increases risk
  if (transaction.transactionAmt > 10000) score += 0.3;
  if (transaction.transactionAmt > 25000) score += 0.2;

  // Mobile transactions slightly higher risk
  if (transaction.deviceType === 'mobile') score += 0.15;

  // Seeded anomaly detection
  if (pseudoRandom(seed + 1) > 0.85) score += 0.2; // "Location Anomaly"
  if (pseudoRandom(seed + 2) > 0.9) score += 0.15; // "Unusual Pattern"

  // Base fraud indicator
  score += transaction.isFraud * 0.4;

  return Math.min(score + pseudoRandom(seed) * 0.1, 1.0);
};

/**
 * Get AI reasoning explanation
 */
const getAIReason = (riskScore, transaction) => {
  const reasons = [];

  if (transaction.transactionAmt > 25000) reasons.push('Large Amount');
  if (transaction.deviceType === 'mobile') reasons.push('Mobile Device');
  if (riskScore > 0.7) reasons.push('Location Anomaly');
  if (transaction.isFraud) reasons.push('Fraud Pattern Detected');
  if (riskScore > 0.8) reasons.push('Unusual Velocity');

  return reasons.length > 0 ? reasons.join(', ') : 'Low Risk Profile';
};

// ============================================================================
// 3D COMPONENTS
// ============================================================================

/**
 * Tower Component - Represents a financial node/bank
 */
const Tower = ({ 
  position, 
  id, 
  liquidity, 
  onHover, 
  onSelect, 
  isSelected,
  transactions,
  nodePositions 
}) => {
  const meshRef = useRef();
  const glowRef = useRef();
  const [isHovering, setIsHovering] = useState(false);
  const [riskLevel, setRiskLevel] = useState(0);

  // Calculate max risk from transactions involving this tower
  useEffect(() => {
    const relatedTxns = transactions.filter(
      (tx) => tx.srcNodeId === id || tx.destNodeId === id
    );
    
    if (relatedTxns.length > 0) {
      const maxRisk = Math.max(...relatedTxns.map((tx, idx) => calculateRiskScore(tx, tx.transactionID.charCodeAt(0) + idx)));
      setRiskLevel(Math.min(maxRisk, 1));
    }
  }, [transactions, id]);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();

    // Pulse glow based on risk level
    if (glowRef.current) {
      const pulse = 0.5 + Math.sin(time * 3 + id) * 0.5;
      const intensity = riskLevel > 0.6 ? 2 : 1;
      glowRef.current.material.emissiveIntensity = pulse * intensity;
    }

    // Hover/selection animation
    if (meshRef.current) {
      const targetScale = isHovering || isSelected ? 1.15 : 1;
      meshRef.current.scale.x += (targetScale - meshRef.current.scale.x) * 0.1;
      meshRef.current.scale.y += (targetScale - meshRef.current.scale.y) * 0.1;
      meshRef.current.scale.z += (targetScale - meshRef.current.scale.z) * 0.1;
    }
  });

  useEffect(() => {
    onHover(id, isHovering);
  }, [isHovering, id, onHover]);

  return (
    <group position={position}>
      {/* Main Tower */}
      <mesh
        ref={meshRef}
        position={[0, liquidity / 2, 0]}
        onClick={() => onSelect(id)}
        onPointerEnter={() => setIsHovering(true)}
        onPointerLeave={() => setIsHovering(false)}
      >
        <boxGeometry args={[2, liquidity, 2]} />
        <meshStandardMaterial
          color={riskLevel > 0.6 ? '#ff3333' : '#00ff88'}
          emissive={riskLevel > 0.6 ? '#ff0000' : '#00aa44'}
          emissiveIntensity={0.5}
          metalness={0.7}
          roughness={0.2}
        />
      </mesh>

      {/* Glow effect */}
      <mesh ref={glowRef} position={[0, liquidity / 2, 0]}>
        <boxGeometry args={[2.2, liquidity + 0.2, 2.2]} />
        <meshBasicMaterial
          color={riskLevel > 0.6 ? '#ff3333' : '#00ff88'}
          transparent
          opacity={0.15}
        />
      </mesh>

      {/* Label */}
      <label position={[0, liquidity + 1.5, 0]}>
        <text
          scale={[0.5, 0.5, 0.5]}
          textAlign="center"
          position={[0, 0, 0.1]}
          color={riskLevel > 0.6 ? '#ff3333' : '#00ff88'}
        >
          {`Node ${id}`}
        </text>
      </label>
    </group>
  );
};

/**
 * Create a text texture for labels
 */
const createTextTexture = (text) => {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#00ff88';
  ctx.font = 'Bold 40px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
};

/**
 * Transaction Line - Represents a single transaction flow
 */
const TransactionLine = ({ srcPos, destPos, riskScore, txId }) => {
  const lineRef = useRef();

  useMemo(() => {
    if (lineRef.current) {
      const startPoint = new THREE.Vector3(...srcPos);
      const endPoint = new THREE.Vector3(...destPos);
      const points = [startPoint, endPoint];
      lineRef.current.geometry.setFromPoints(points);
    }
  }, [srcPos, destPos]);

  const color = riskScore > 0.8 ? '#ff0000' : '#00ff00';
  const linewidth = riskScore > 0.8 ? 3 : 1.5;

  return (
    <line ref={lineRef} key={txId}>
      <bufferGeometry />
      <lineBasicMaterial color={color} linewidth={linewidth} transparent opacity={0.7} />
    </line>
  );
};

/**
 * Animated Transaction Particle System
 */
const TransactionParticles = ({ transactions, nodePositions }) => {
  const pointsRef = useRef();
  const positionsRef = useRef(new Float32Array(transactions.length * 3));
  const colorsRef = useRef(new Float32Array(transactions.length * 3));
  const progressRef = useRef(new Float32Array(transactions.length));
  const speedRef = useRef(new Float32Array(transactions.length));

  // Initialize particle data
  useMemo(() => {
    transactions.forEach((tx, idx) => {
      progressRef.current[idx] = Math.random();
      speedRef.current[idx] = 0.003 + Math.random() * 0.004;
    });
  }, [transactions.length]);

  useFrame(() => {
    if (!pointsRef.current) return;

    const positions = pointsRef.current.geometry.attributes.position.array;
    const colors = pointsRef.current.geometry.attributes.color.array;

    transactions.forEach((tx, idx) => {
      // Update progress
      progressRef.current[idx] += speedRef.current[idx];
      if (progressRef.current[idx] > 1) progressRef.current[idx] = 0;

      const progress = progressRef.current[idx];
      const srcPos = nodePositions[tx.srcNodeId];
      const destPos = nodePositions[tx.destNodeId];

      // Interpolate position
      const pos = new THREE.Vector3(
        srcPos[0] + (destPos[0] - srcPos[0]) * progress,
        srcPos[1] + (destPos[1] - srcPos[1]) * progress,
        srcPos[2] + (destPos[2] - srcPos[2]) * progress
      );

      positions[idx * 3] = pos.x;
      positions[idx * 3 + 1] = pos.y;
      positions[idx * 3 + 2] = pos.z;

      // Color based on risk
      const riskScore = calculateRiskScore(tx, idx);
      if (riskScore > 0.8) {
        colors[idx * 3] = 1;
        colors[idx * 3 + 1] = 0;
        colors[idx * 3 + 2] = 0;
      } else {
        colors[idx * 3] = 0;
        colors[idx * 3 + 1] = 1;
        colors[idx * 3 + 2] = 0;
      }
    });

    pointsRef.current.geometry.attributes.position.needsUpdate = true;
    pointsRef.current.geometry.attributes.color.needsUpdate = true;
  });

  const positions = new Float32Array(transactions.length * 3);
  const colors = new Float32Array(transactions.length * 3);

  transactions.forEach((tx, idx) => {
    const srcPos = nodePositions[tx.srcNodeId];
    positions[idx * 3] = srcPos[0];
    positions[idx * 3 + 1] = srcPos[1];
    positions[idx * 3 + 2] = srcPos[2];

    const riskScore = calculateRiskScore(tx, idx);
    if (riskScore > 0.8) {
      colors[idx * 3] = 1;
      colors[idx * 3 + 1] = 0;
      colors[idx * 3 + 2] = 0;
    } else {
      colors[idx * 3] = 0;
      colors[idx * 3 + 1] = 1;
      colors[idx * 3 + 2] = 0;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" array={positions} count={positions.length / 3} itemSize={3} />
        <bufferAttribute attach="attributes-color" array={colors} count={colors.length / 3} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.4} sizeAttenuation vertexColors transparent opacity={0.9} />
    </points>
  );
};

/**
 * Main 3D Scene Component
 */
const Scene3D = ({ selectedNodeId, onSelectNode, transactions, nodePositions }) => {
  const [hoveredNodeId, setHoveredNodeId] = useState(null);

  const handleTowerHover = useCallback((id, isHovering) => {
    setHoveredNodeId(isHovering ? id : null);
  }, []);

  return (
    <>
      <PerspectiveCamera makeDefault position={[30, 20, 30]} fov={60} />
      <OrbitControls enablePan enableZoom enableRotate />

      {/* Background */}
      <color attach="background" args={['#0a0e27']} />
      <Grid
        args={[100, 100]}
        cellSize={2}
        cellColor="#1a2a4a"
        sectionSize={10}
        sectionColor="#3a5a7a"
        fadeStrength={0.5}
        fadeDistance={100}
        fadeFrom={50}
      />

      {/* Ambient Lighting */}
      <ambientLight intensity={0.4} />
      <directionalLight position={[20, 30, 20]} intensity={0.8} />
      <pointLight position={[0, 20, 0]} intensity={0.5} color="#0088ff" />
      <pointLight position={[-30, 15, -30]} intensity={0.3} color="#ff0044" />

      {/* Towers */}
      {nodePositions.map((pos, id) => (
        <Tower
          key={id}
          position={pos}
          id={id}
          liquidity={8 + Math.sin(id) * 2}
          onHover={handleTowerHover}
          onSelect={onSelectNode}
          isSelected={selectedNodeId === id}
          transactions={transactions}
          nodePositions={nodePositions}
        />
      ))}

      {/* Transaction Particles */}
      <TransactionParticles transactions={transactions} nodePositions={nodePositions} />

      {/* Transaction Lines */}
      {transactions.map((tx, idx) => (
        <TransactionLine
          key={tx.transactionID}
          srcPos={nodePositions[tx.srcNodeId]}
          destPos={nodePositions[tx.destNodeId]}
          riskScore={calculateRiskScore(tx, idx)}
          txId={tx.transactionID}
        />
      ))}
    </>
  );
};

// ============================================================================
// DETAIL PANEL UI
// ============================================================================

const DetailPanel = ({ selectedTower, nodePositions, transactions }) => {
  if (selectedTower === null || selectedTower === undefined) return null;

  // Find transactions related to this tower
  const relatedTransactions = transactions.filter(
    (tx) => tx.srcNodeId === selectedTower || tx.destNodeId === selectedTower
  );

  if (relatedTransactions.length === 0) return null;

  // Get most recent high-risk transaction, or first transaction
  const sortedTxs = [...relatedTransactions].sort((a, b) => {
    const riskA = calculateRiskScore(a, relatedTransactions.indexOf(a));
    const riskB = calculateRiskScore(b, relatedTransactions.indexOf(b));
    return riskB - riskA;
  });

  const sampleTx = sortedTxs[0];
  const riskScore = calculateRiskScore(sampleTx, relatedTransactions.indexOf(sampleTx));
  const aiReason = getAIReason(riskScore, sampleTx);
  
  // Get location names
  const locations = [
    'New York', 'London', 'Tokyo', 'Sydney', 'Toronto', 'Dubai', 'Singapore', 'Frankfurt'
  ];

  const isSource = sampleTx.srcNodeId === selectedTower;
  const counterPartyNode = isSource ? sampleTx.destNodeId : sampleTx.srcNodeId;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: '20px',
        right: '20px',
        backgroundColor: 'rgba(10, 14, 39, 0.98)',
        border: riskScore > 0.8 ? '2px solid #ff3333' : '2px solid #00ff88',
        borderRadius: '8px',
        padding: '20px',
        color: '#00ff88',
        fontFamily: 'monospace',
        fontSize: '12px',
        maxWidth: '350px',
        backdropFilter: 'blur(15px)',
        boxShadow: riskScore > 0.8 ? '0 0 30px rgba(255, 0, 0, 0.5)' : '0 0 30px rgba(0, 255, 136, 0.3)',
      }}
    >
      <div style={{ marginBottom: '12px', fontSize: '14px', fontWeight: 'bold', color: '#ffaa00' }}>
        📍 Node {selectedTower} - {locations[selectedTower]}
      </div>
      
      <div style={{ borderBottom: '1px solid rgba(0, 255, 136, 0.2)', paddingBottom: '10px', marginBottom: '10px' }}>
        <div style={{ marginBottom: '6px' }}>
          <span style={{ color: '#ff6600' }}>Status:</span> {relatedTransactions.length > 5 ? '🔴 ACTIVE' : '🟡 MONITORING'}
        </div>
        <div style={{ marginBottom: '6px' }}>
          <span style={{ color: '#ff6600' }}>Risk Level:</span> {(riskScore * 100).toFixed(0)}% 
          <span style={{ marginLeft: '8px', color: riskScore > 0.8 ? '#ff0000' : riskScore > 0.5 ? '#ffaa00' : '#00ff88' }}>
            {'█'.repeat(Math.ceil(riskScore * 10))}
          </span>
        </div>
      </div>

      <div style={{ marginBottom: '12px' }}>
        <div style={{ marginBottom: '6px', fontSize: '11px', color: '#00aa44', textTransform: 'uppercase' }}>Sample Transaction</div>
        <div style={{ marginBottom: '6px' }}>
          <span style={{ color: '#ff6600' }}>ID:</span> {sampleTx.transactionID}
        </div>
        <div style={{ marginBottom: '6px' }}>
          <span style={{ color: '#ff6600' }}>Amount:</span> ${sampleTx.transactionAmt.toFixed(2)}
        </div>
        <div style={{ marginBottom: '6px' }}>
          <span style={{ color: '#ff6600' }}>Device:</span> {sampleTx.deviceType}
        </div>
        <div style={{ marginBottom: '6px' }}>
          <span style={{ color: '#ff6600' }}>Card:</span> {sampleTx.cardID.substring(0, 20)}...
        </div>
        <div style={{ marginBottom: '6px' }}>
          <span style={{ color: '#ff6600' }}>Flow:</span> {isSource ? '→ Outbound' : '← Inbound'} {isSource ? 'to' : 'from'} {locations[counterPartyNode]}
        </div>
      </div>

      <div style={{ 
        padding: '10px', 
        backgroundColor: riskScore > 0.8 ? 'rgba(255, 0, 0, 0.1)' : 'rgba(0, 255, 136, 0.1)', 
        borderRadius: '4px',
        border: `1px solid ${riskScore > 0.8 ? 'rgba(255, 0, 0, 0.3)' : 'rgba(0, 255, 136, 0.3)'}`
      }}>
        <div style={{ color: '#ffaa00', marginBottom: '6px', fontSize: '11px', fontWeight: 'bold' }}>🤖 AI_REASON:</div>
        <div style={{ color: riskScore > 0.8 ? '#ff6666' : '#00ff88', fontSize: '11px', lineHeight: '1.4' }}>
          {aiReason}
        </div>
      </div>

      <div style={{ marginTop: '12px', fontSize: '10px', color: '#555', borderTop: '1px solid rgba(0, 255, 136, 0.1)', paddingTop: '8px' }}>
        Related: {relatedTransactions.length} txns | Fraud Flag: {sampleTx.isFraud ? '⚠️ YES' : '✓ NO'}
      </div>
    </div>
  );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function VigilCity() {
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [stats, setStats] = useState({ highRisk: 0, totalAmount: 0 });

  // Node positions (tower locations) - 8 major financial hubs
  const nodePositions = useMemo(
    () => [
      [-15, 0, -15], // New York
      [15, 0, -15],  // London
      [15, 0, 15],   // Tokyo
      [-15, 0, 15],  // Sydney
      [0, 0, -20],   // Toronto
      [0, 0, 20],    // Dubai
      [-20, 0, 0],   // Singapore
      [20, 0, 0],    // Frankfurt
    ],
    []
  );

  // Initialize mock transactions and set up continuous flow
  useEffect(() => {
    const txns = generateMockTransactions(200);
    setTransactions(txns);

    // Continuously add new transactions (simulating live data)
    const interval = setInterval(() => {
      setTransactions((prev) => {
        const newTxns = generateMockTransactions(8);
        const updated = [...prev.slice(-120), ...newTxns];
        
        // Calculate stats
        const highRiskCount = updated.filter((tx, idx) => calculateRiskScore(tx, idx) > 0.8).length;
        const totalAmount = updated.reduce((sum, tx) => sum + tx.transactionAmt, 0);
        setStats({ highRisk: highRiskCount, totalAmount });
        
        return updated;
      });
    }, 1500);

    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ width: '100%', height: '100vh', backgroundColor: '#0a0e27', overflow: 'hidden' }}>
      {/* 3D Canvas */}
      <Canvas 
        style={{ width: '100%', height: '100%' }}
        camera={{ position: [30, 20, 30], fov: 60 }}
      >
        <Scene3D
          selectedNodeId={selectedNodeId}
          onSelectNode={setSelectedNodeId}
          transactions={transactions}
          nodePositions={nodePositions}
        />
      </Canvas>

      {/* Top-Left: System Stats */}
      <div
        style={{
          position: 'absolute',
          top: '20px',
          left: '20px',
          color: '#00ff88',
          fontFamily: 'monospace',
          fontSize: '12px',
          backgroundColor: 'rgba(10, 14, 39, 0.92)',
          padding: '18px',
          borderRadius: '8px',
          border: '2px solid #00ff88',
          backdropFilter: 'blur(15px)',
          boxShadow: '0 0 20px rgba(0, 255, 136, 0.2)',
          minWidth: '280px',
        }}
      >
        <div style={{ marginBottom: '12px', fontSize: '16px', fontWeight: 'bold', color: '#00ff88' }}>
          ▓ VIGIL CITY v1.0
        </div>
        <div style={{ 
          marginBottom: '8px', 
          paddingBottom: '8px', 
          borderBottom: '1px solid rgba(0, 255, 136, 0.3)',
          fontSize: '11px'
        }}>
          <div style={{ marginBottom: '4px' }}>🏦 Financial Nodes: <span style={{ color: '#ffaa00' }}>{nodePositions.length}</span></div>
          <div style={{ marginBottom: '4px' }}>📡 Active Txns: <span style={{ color: '#00ccff' }}>{transactions.length}</span></div>
          <div style={{ marginBottom: '4px' }}>💰 Volume: <span style={{ color: '#00ff88' }}>${(stats.totalAmount / 1000000).toFixed(1)}M</span></div>
        </div>
        <div style={{ marginBottom: '8px', fontSize: '11px' }}>
          <span style={{ color: '#ff6600' }}>📍 Selected:</span> {selectedNodeId !== null ? `Node ${selectedNodeId}` : 'None'}
        </div>
        <div style={{ fontSize: '10px', color: '#00aa44', fontStyle: 'italic' }}>
          → Click towers for details
        </div>
      </div>

      {/* Top-Right: Risk Summary */}
      <div
        style={{
          position: 'absolute',
          top: '20px',
          right: '20px',
          color: '#ff3333',
          fontFamily: 'monospace',
          fontSize: '12px',
          backgroundColor: 'rgba(255, 0, 0, 0.08)',
          padding: '18px',
          borderRadius: '8px',
          border: '2px solid #ff3333',
          backdropFilter: 'blur(15px)',
          boxShadow: '0 0 20px rgba(255, 0, 0, 0.2)',
          minWidth: '220px',
        }}
      >
        <div style={{ marginBottom: '10px', fontSize: '14px', fontWeight: 'bold' }}>
          ⚠ THREAT LEVEL
        </div>
        <div style={{ 
          fontSize: '24px', 
          fontWeight: 'bold', 
          color: stats.highRisk > 20 ? '#ff0000' : stats.highRisk > 10 ? '#ffaa00' : '#ff6666',
          marginBottom: '8px'
        }}>
          {stats.highRisk}
        </div>
        <div style={{ fontSize: '11px', color: '#ff6666', marginBottom: '6px' }}>
          High-Risk Transactions Flagged
        </div>
        <div style={{ 
          fontSize: '10px', 
          padding: '6px', 
          backgroundColor: 'rgba(255, 51, 51, 0.2)', 
          borderRadius: '4px',
          color: '#ffaaaa'
        }}>
          {stats.highRisk > 20 ? '🔴 CRITICAL' : stats.highRisk > 10 ? '🟠 HIGH' : '🟡 MODERATE'}
        </div>
      </div>

      {/* Detail Panel */}
      <DetailPanel selectedTower={selectedNodeId} nodePositions={nodePositions} transactions={transactions} />

      {/* Bottom-Left: Instructions */}
      <div
        style={{
          position: 'absolute',
          bottom: '20px',
          left: '20px',
          color: '#00aa44',
          fontFamily: 'monospace',
          fontSize: '10px',
          backgroundColor: 'rgba(10, 14, 39, 0.8)',
          padding: '10px',
          borderRadius: '6px',
          border: '1px solid #00aa44',
          backdropFilter: 'blur(10px)',
          maxWidth: '280px',
        }}
      >
        <div style={{ marginBottom: '6px', fontWeight: 'bold' }}>💡 CONTROLS:</div>
        <div>🖱 Left: Rotate | Middle: Pan | Scroll: Zoom</div>
        <div>Click any tower for transaction details</div>
      </div>
    </div>
  );
}
