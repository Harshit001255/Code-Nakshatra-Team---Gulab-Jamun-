import React, { useState, useEffect, useRef, useMemo } from 'react';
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
const calculateRiskScore = (transaction) => {
  let score = 0;

  // High transaction amount increases risk
  if (transaction.transactionAmt > 10000) score += 0.3;
  if (transaction.transactionAmt > 25000) score += 0.2;

  // Mobile transactions slightly higher risk
  if (transaction.deviceType === 'mobile') score += 0.15;

  // Random anomaly simulation
  if (Math.random() > 0.85) score += 0.2; // "Location Anomaly"
  if (Math.random() > 0.9) score += 0.15; // "Unusual Pattern"

  // Base fraud indicator
  score += transaction.isFraud * 0.4;

  return Math.min(score + Math.random() * 0.1, 1.0);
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
const Tower = ({ position, id, liquidity, onHover, onSelect, isSelected }) => {
  const meshRef = useRef();
  const glowRef = useRef();
  const [isHovering, setIsHovering] = useState(false);
  const [pulseIntensity, setPulseIntensity] = useState(0);
  const [riskLevel, setRiskLevel] = useState(0);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();

    // Pulse glow based on risk level
    if (glowRef.current) {
      const pulse = 0.5 + Math.sin(time * 2) * 0.5;
      const intensity = riskLevel > 0.6 ? 1.5 : 0.8;
      glowRef.current.material.emissiveIntensity = pulse * intensity;
    }

    // Hover/selection animation
    if (meshRef.current) {
      const targetScale = isHovering || isSelected ? 1.15 : 1;
      meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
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
          opacity={0.2}
        />
      </mesh>

      {/* Label */}
      <sprite position={[0, liquidity + 1.5, 0]}>
        <spriteMaterial attach="material" map={createTextTexture(`Node ${id}`)} />
      </sprite>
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
const TransactionLine = ({ srcPos, destPos, riskScore, animationTime }) => {
  const lineRef = useRef();

  useFrame(() => {
    if (lineRef.current) {
      // Animate along the line
      const progress = (animationTime % 2) / 2;
      const startPoint = new THREE.Vector3(...srcPos);
      const endPoint = new THREE.Vector3(...destPos);
      const curve = new THREE.LineCurve3(startPoint, endPoint);
      const points = curve.getPoints(50);
      lineRef.current.geometry.setFromPoints(points);
    }
  });

  const color = riskScore > 0.8 ? new THREE.Color('#ff0000') : new THREE.Color('#00ff00');

  return (
    <line ref={lineRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          array={new Float32Array(srcPos.concat(destPos))}
          count={2}
          itemSize={3}
        />
      </bufferGeometry>
      <lineBasicMaterial color={color} linewidth={riskScore > 0.8 ? 3 : 1} transparent opacity={0.8} />
    </line>
  );
};

/**
 * Animated Particle System for transactions
 */
const TransactionParticles = ({ transactions, nodePositions }) => {
  const particlesRef = useRef();
  const particleDataRef = useRef([]);

  useEffect(() => {
    // Initialize particles from transactions
    particleDataRef.current = transactions.map((tx) => {
      const riskScore = calculateRiskScore(tx);
      return {
        startPos: new THREE.Vector3(...nodePositions[tx.srcNodeId]),
        endPos: new THREE.Vector3(...nodePositions[tx.destNodeId]),
        progress: Math.random(),
        speed: 0.002 + Math.random() * 0.005,
        riskScore,
        size: Math.min(0.2, tx.transactionAmt / 100000),
      };
    });
  }, [transactions, nodePositions]);

  useFrame(() => {
    if (!particlesRef.current) return;

    particleDataRef.current.forEach((particle, idx) => {
      particle.progress += particle.speed;
      if (particle.progress > 1) particle.progress = 0;

      const pos = new THREE.Vector3().lerpVectors(particle.startPos, particle.endPos, particle.progress);
      const posAttr = particlesRef.current.geometry.attributes.position;
      posAttr.setXYZ(idx, pos.x, pos.y, pos.z);
      posAttr.needsUpdate = true;
    });
  });

  const positions = new Float32Array(transactions.length * 3);
  const colors = new Float32Array(transactions.length * 3);

  transactions.forEach((tx, idx) => {
    const riskScore = calculateRiskScore(tx);
    const startPos = nodePositions[tx.srcNodeId];
    positions[idx * 3] = startPos[0];
    positions[idx * 3 + 1] = startPos[1];
    positions[idx * 3 + 2] = startPos[2];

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
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" array={positions} count={positions.length / 3} itemSize={3} />
        <bufferAttribute attach="attributes-color" array={colors} count={colors.length / 3} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.3} sizeAttenuation vertexColors transparent opacity={0.8} />
    </points>
  );
};

/**
 * Main 3D Scene Component
 */
const Scene3D = ({ selectedNodeId, onSelectNode, transactions, nodePositions }) => {
  const [hoveredNodeId, setHoveredNodeId] = useState(null);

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

      {/* Towers */}
      {nodePositions.map((pos, id) => (
        <Tower
          key={id}
          position={pos}
          id={id}
          liquidity={8 + Math.random() * 4}
          onHover={(id, isHovering) => setHoveredNodeId(isHovering ? id : null)}
          onSelect={onSelectNode}
          isSelected={selectedNodeId === id}
        />
      ))}

      {/* Transaction Particles */}
      <TransactionParticles transactions={transactions} nodePositions={nodePositions} />

      {/* Transaction Lines */}
      {transactions.map((tx, idx) => (
        <TransactionLine
          key={idx}
          srcPos={nodePositions[tx.srcNodeId]}
          destPos={nodePositions[tx.destNodeId]}
          riskScore={calculateRiskScore(tx)}
          animationTime={idx}
        />
      ))}
    </>
  );
};

// ============================================================================
// DETAIL PANEL UI
// ============================================================================

const DetailPanel = ({ selectedTower, nodePositions, transactions }) => {
  if (!selectedTower && selectedTower !== 0) return null;

  // Find transactions related to this tower
  const relatedTransactions = transactions.filter(
    (tx) => tx.srcNodeId === selectedTower || tx.destNodeId === selectedTower
  );

  const sampleTx = relatedTransactions[0];
  if (!sampleTx) return null;

  const riskScore = calculateRiskScore(sampleTx);
  const aiReason = getAIReason(riskScore, sampleTx);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: '20px',
        right: '20px',
        backgroundColor: 'rgba(10, 14, 39, 0.95)',
        border: riskScore > 0.8 ? '2px solid #ff3333' : '2px solid #00ff88',
        borderRadius: '8px',
        padding: '20px',
        color: '#00ff88',
        fontFamily: 'monospace',
        fontSize: '12px',
        maxWidth: '300px',
        backdropFilter: 'blur(10px)',
        boxShadow: riskScore > 0.8 ? '0 0 20px #ff0000' : '0 0 20px #00ff00',
      }}
    >
      <div style={{ marginBottom: '10px', fontSize: '14px', fontWeight: 'bold', color: '#ffaa00' }}>
        Node {selectedTower} Details
      </div>
      <div style={{ marginBottom: '8px' }}>
        <span style={{ color: '#ff6600' }}>TransactionID:</span> {sampleTx.transactionID}
      </div>
      <div style={{ marginBottom: '8px' }}>
        <span style={{ color: '#ff6600' }}>Amount:</span> ${sampleTx.transactionAmt.toFixed(2)}
      </div>
      <div style={{ marginBottom: '8px' }}>
        <span style={{ color: '#ff6600' }}>DeviceType:</span> {sampleTx.deviceType}
      </div>
      <div style={{ marginBottom: '8px' }}>
        <span style={{ color: '#ff6600' }}>CardID:</span> {sampleTx.cardID}
      </div>
      <div style={{ marginBottom: '8px' }}>
        <span style={{ color: '#ff6600' }}>From:</span> {sampleTx.addr1}
      </div>
      <div style={{ marginBottom: '8px' }}>
        <span style={{ color: '#ff6600' }}>To:</span> {sampleTx.destAddr}
      </div>
      <div
        style={{
          marginBottom: '8px',
          color: riskScore > 0.8 ? '#ff3333' : '#00ff88',
          fontWeight: 'bold',
        }}
      >
        <span style={{ color: '#ff6600' }}>Risk Score:</span> {(riskScore * 100).toFixed(1)}%
      </div>
      <div style={{ marginTop: '12px', padding: '8px', backgroundColor: 'rgba(0, 255, 136, 0.1)', borderRadius: '4px' }}>
        <div style={{ color: '#ffaa00', marginBottom: '4px', fontSize: '10px' }}>AI_Reason:</div>
        <div style={{ color: riskScore > 0.8 ? '#ff3333' : '#00ff88' }}>{aiReason}</div>
      </div>
      <div style={{ marginTop: '12px', fontSize: '10px', color: '#666' }}>
        Related Txns: {relatedTransactions.length}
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

  // Node positions (tower locations)
  const nodePositions = useMemo(
    () => [
      [-15, 0, -15], // NY
      [15, 0, -15], // London
      [15, 0, 15], // Tokyo
      [-15, 0, 15], // Sydney
      [0, 0, -20], // Toronto
      [0, 0, 20], // Dubai
      [-20, 0, 0], // Singapore
      [20, 0, 0], // Frankfurt
    ],
    []
  );

  // Initialize mock transactions
  useEffect(() => {
    const txns = generateMockTransactions(150);
    setTransactions(txns);

    // Continuously add new transactions
    const interval = setInterval(() => {
      setTransactions((prev) => {
        const newTxns = generateMockTransactions(5);
        return [...prev.slice(-100), ...newTxns]; // Keep last 100 + new ones
      });
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ width: '100%', height: '100vh', backgroundColor: '#0a0e27' }}>
      {/* 3D Canvas */}
      <Canvas style={{ width: '100%', height: '100%' }}>
        <Scene3D
          selectedNodeId={selectedNodeId}
          onSelectNode={setSelectedNodeId}
          transactions={transactions}
          nodePositions={nodePositions}
        />
      </Canvas>

      {/* Stats Overlay */}
      <div
        style={{
          position: 'absolute',
          top: '20px',
          left: '20px',
          color: '#00ff88',
          fontFamily: 'monospace',
          fontSize: '12px',
          backgroundColor: 'rgba(10, 14, 39, 0.8)',
          padding: '15px',
          borderRadius: '8px',
          border: '1px solid #00ff88',
          backdropFilter: 'blur(10px)',
        }}
      >
        <div style={{ marginBottom: '8px', fontSize: '14px', fontWeight: 'bold', color: '#ffaa00' }}>
          VIGIL CITY
        </div>
        <div>Nodes: {nodePositions.length}</div>
        <div>Active Transactions: {transactions.length}</div>
        <div>Selected Node: {selectedNodeId !== null ? `Node ${selectedNodeId}` : 'None'}</div>
        <div style={{ marginTop: '10px', fontSize: '10px', color: '#00aa44' }}>
          Click towers for details
        </div>
      </div>

      {/* High Risk Alert */}
      <div
        style={{
          position: 'absolute',
          top: '20px',
          right: '20px',
          color: '#ff3333',
          fontFamily: 'monospace',
          fontSize: '11px',
          backgroundColor: 'rgba(255, 0, 0, 0.1)',
          padding: '12px',
          borderRadius: '8px',
          border: '1px solid #ff3333',
          backdropFilter: 'blur(10px)',
        }}
      >
        <div style={{ marginBottom: '6px', fontWeight: 'bold' }}>⚠ HIGH RISK ALERTS</div>
        <div>{transactions.filter((tx) => calculateRiskScore(tx) > 0.8).length} Flagged</div>
      </div>

      {/* Detail Panel */}
      <DetailPanel selectedTower={selectedNodeId} nodePositions={nodePositions} transactions={transactions} />
    </div>
  );
}
