import { useEffect, useRef, useState, useCallback } from 'react';
import {
  Flag,
  Zap,
  RotateCcw,
  Trophy,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  SlidersHorizontal,
  Gift,
  Lock,
  UserPlus,
  X,
  ArrowRight,
  Gauge,
  Layers,
  CarFront,
  Flame,
  Wind,
  AlertTriangle,
} from 'lucide-react';
import { useTheme } from '@/lib/theme';
import { useCart } from '@/lib/cart';
import { useAuth } from '@/lib/auth';
import { Link } from '@/lib/router';
import AuthModal from '@/components/AuthModal';

/* =========================================================
   GITHUB WEBP ASSET CONFIG (0.webp - 19.webp -> Car 1 - Car 20)
   Higher Car # = slightly stronger performance (balanced curve)
   ========================================================= */

const GITHUB_STICKER_BASE_URL =
  'https://raw.githubusercontent.com/itsspaco0809/scitem-images/main/stroke_webp';

const TOTAL_LEVELS = 20;

interface CarSpec {
  id: string;
  index: number;
  name: string;
  tier: string;
  file: string;
  accent: string;
  unlockLevel: number;
  paceRating: number;
  nitroRating: number;
  perfRatio: number;
}

const RAW_CARS: Array<{
  file: string;
  accent: string;
  unlockLevel: number;
  tier: string;
}> = [
  { file: '0.webp', accent: '#1d4ed8', unlockLevel: 1, tier: 'Street' },
  { file: '1.webp', accent: '#0284c7', unlockLevel: 1, tier: 'Street' },
  { file: '2.webp', accent: '#dc2626', unlockLevel: 1, tier: 'Street' },
  { file: '3.webp', accent: '#1e3a8a', unlockLevel: 1, tier: 'Street' },
  { file: '4.webp', accent: '#ca8a04', unlockLevel: 2, tier: 'Club' },
  { file: '5.webp', accent: '#525252', unlockLevel: 2, tier: 'Club' },
  { file: '6.webp', accent: '#b91c1c', unlockLevel: 4, tier: 'Club' },
  { file: '7.webp', accent: '#991b1b', unlockLevel: 4, tier: 'Club' },
  { file: '8.webp', accent: '#15803d', unlockLevel: 6, tier: 'Track' },
  { file: '9.webp', accent: '#404040', unlockLevel: 6, tier: 'Track' },
  { file: '10.webp', accent: '#ea580c', unlockLevel: 8, tier: 'Track' },
  { file: '11.webp', accent: '#7f1d1d', unlockLevel: 8, tier: 'Track' },
  { file: '12.webp', accent: '#262626', unlockLevel: 10, tier: 'GT' },
  { file: '13.webp', accent: '#2563eb', unlockLevel: 10, tier: 'GT' },
  { file: '14.webp', accent: '#dc2626', unlockLevel: 13, tier: 'GT' },
  { file: '15.webp', accent: '#525252', unlockLevel: 13, tier: 'GT' },
  { file: '16.webp', accent: '#059669', unlockLevel: 16, tier: 'Prototype' },
  { file: '17.webp', accent: '#7c3aed', unlockLevel: 16, tier: 'Prototype' },
  { file: '18.webp', accent: '#f97316', unlockLevel: 18, tier: 'Prototype' },
  { file: '19.webp', accent: '#e11d48', unlockLevel: 18, tier: 'Prototype' },
];

const CAR_ROSTER: CarSpec[] = RAW_CARS.map((item, idx) => {
  const perfRatio = idx / (RAW_CARS.length - 1);
  return {
    id: `car-${idx}`,
    index: idx,
    name: `Car ${idx + 1}`,
    tier: item.tier,
    file: item.file,
    accent: item.accent,
    unlockLevel: item.unlockLevel,
    paceRating: Math.round(62 + perfRatio * 34),
    nitroRating: Math.round(60 + perfRatio * 36),
    perfRatio,
  };
});

/* =========================================================
   20-LEVEL DIFFICULTY & MECHANICS CURVE
   - Level 10: 1x Random Polybag Gift (w/ next purchase)
   - Level 15: 2x Random Polybag Gifts (w/ next purchase)
   - Level 20: 10% Off (GAME10 / paddockPromoCode)
   ========================================================= */

interface LevelConfig {
  level: number;
  label: string;
  shortTag: string;
  elimInterval: number;
  scrollSpeed: number;
  draftChargeRate: number;
  nitroDuration: number;
  playerStartY: number;
  baseDrag: number;
  aiWeaveMin: number;
  aiWeaveChance: number;
  aiForwardShift: number;
  aiSurgeStrength: number;
  laneNitroSpawn: boolean;
  aiCanNitro: boolean;
  hasBombs: boolean;
  hasBoostPads: boolean;
  hasGoldNitro: boolean;
  hasLaneNarrowing: boolean;
}

function getLevelConfig(level: number): LevelConfig {
  const lv = Math.max(1, Math.min(TOTAL_LEVELS, level));

  const baseLabels = [
    'Warm-Up',
    'Street Pace',
    'Clubman',
    'Track Day',
    'GT Qualifier',
    'Endurance',
    'Apex Masters',
    'Grand Prix',
    'Championship',
    'Bomb Blitz',
    'Boost Surge',
    'Turbo Grid',
    'Gold Rush',
    'Risk & Reward',
    'Chicane Squeeze',
    '3-Lane Brawl',
    'Overdrive 17',
    'Overdrive 18',
    'Overdrive 19',
    'Grand Finale',
  ];

  const shortTags = [
    'DRAFTING',
    'DRAFTING',
    'TIGHTER',
    'FASTER AI',
    'GT QUAL',
    'NITRO CANS',
    'NITRO CANS',
    'NITRO CANS',
    'BOSS NITRO',
    '1× GIFT',
    'BOOST PADS',
    'AI NITRO',
    'GOLD 2X',
    'GOLD + BOMB',
    '2× GIFTS',
    '3-LANE',
    'OD 17',
    'OD 18',
    'OD 19',
    '10% OFF',
  ];

  const label = baseLabels[lv - 1] || `Level ${lv}`;
  const shortTag = shortTags[lv - 1] || `LV ${lv}`;

  if (lv <= 10) {
    const effectiveIdx = lv <= 5 ? lv - 1 : lv <= 9 ? lv : 9.3;
    const t = Math.min(1, effectiveIdx / 9);
    const isLevel10 = lv === 10;

    return {
      level: lv,
      label,
      shortTag,
      elimInterval: isLevel10 ? 5.6 : Number((8.0 - t * 2.4).toFixed(1)),
      scrollSpeed: isLevel10 ? 600 : Math.round(430 + t * 170),
      draftChargeRate: isLevel10 ? 50 : Math.round(68 - t * 20),
      nitroDuration: isLevel10 ? 1.85 : Number((2.8 - t * 1.0).toFixed(2)),
      playerStartY: isLevel10 ? 0.66 : Number((0.52 + t * 0.16).toFixed(3)),
      baseDrag: isLevel10 ? 0.028 : 0.008 + t * 0.024,
      aiWeaveMin: isLevel10 ? 0.72 : Number((1.45 - t * 0.75).toFixed(2)),
      aiWeaveChance: isLevel10 ? 0.74 : Number((0.38 + t * 0.37).toFixed(2)),
      aiForwardShift: isLevel10 ? 0.14 : Number((t * 0.14).toFixed(3)),
      aiSurgeStrength: isLevel10 ? 0.56 : Number((0.28 + t * 0.32).toFixed(2)),
      laneNitroSpawn: lv >= 6,
      aiCanNitro: lv === 9,
      hasBombs: isLevel10,
      hasBoostPads: false,
      hasGoldNitro: false,
      hasLaneNarrowing: false,
    };
  }

  const u = (lv - 10) / 10;
  return {
    level: lv,
    label,
    shortTag,
    elimInterval: Number((5.5 - u * 1.0).toFixed(1)),
    scrollSpeed: Math.round(610 + u * 120),
    draftChargeRate: Math.round(49 - u * 10),
    nitroDuration: Number((1.8 - u * 0.5).toFixed(2)),
    playerStartY: Number((0.67 + u * 0.07).toFixed(3)),
    baseDrag: 0.029 + u * 0.013,
    aiWeaveMin: Number((0.68 - u * 0.26).toFixed(2)),
    aiWeaveChance: Number((0.76 + u * 0.18).toFixed(2)),
    aiForwardShift: Number((0.15 + u * 0.05).toFixed(3)),
    aiSurgeStrength: Number((0.58 + u * 0.22).toFixed(2)),
    laneNitroSpawn: true,
    aiCanNitro: lv >= 12,
    hasBombs: true,
    hasBoostPads: lv >= 11,
    hasGoldNitro: lv >= 13,
    hasLaneNarrowing: lv >= 15,
  };
}

/* =========================================================
   TYPES
   ========================================================= */

type GameStatus = 'idle' | 'playing' | 'won' | 'eliminated';
type GarageTab = 'levels' | 'cars';

interface Racer {
  id: string;
  name: string;
  isPlayer: boolean;
  perfRatio: number;
  lane: number;
  x: number;
  y: number;
  vy: number;
  roll: number;
  alive: boolean;
  accent: string;
  sprite: HTMLCanvasElement | null;
  aiTimer: number;
  aiBaseY: number;
  aiPhase: number;
  aiNitro: number;
  aiNitroTimer: number;
  slowTimer: number;
  boostPadTimer: number;
}

interface NitroCanister {
  id: number;
  lane: number;
  y: number;
  isGold: boolean;
  collected: boolean;
}

interface BoostPad {
  id: number;
  lane: number;
  y: number;
  triggeredBy: Set<string>;
}

interface ClassicBomb {
  id: number;
  lane: number;
  y: number;
  exploded: boolean;
  dodged: boolean;
}

interface FloatingCallout {
  text: string;
  x: number;
  y: number;
  borderColor: string;
  textColor: string;
  bgColor: string;
  life: number;
  maxLife: number;
}

interface SpeedLine {
  xRatio: number; // 0..1 across active road
  y: number;
  len: number;
  speed: number;
  isGold: boolean;
  alpha: number;
}

interface EliminationWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  color: string;
}

interface EliminationGhost {
  x: number;
  y: number;
  vy: number;
  roll: number;
  life: number;
  targetW: number;
  accent: string;
  sprite: HTMLCanvasElement | null;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  color: string;
}

/* =========================================================
   MINI SVG ICONS FOR "HOW TO PLAY" MECHANICS LEGEND
   ========================================================= */

function CanisterLegendSvg({ isGold }: { isGold: boolean }) {
  return (
    <svg viewBox="0 0 36 44" className="w-7 h-8 shrink-0" fill="none">
      <rect
        x="12"
        y="3"
        width="12"
        height="4.5"
        rx="1.5"
        fill="#27272a"
        stroke="#09090b"
        strokeWidth="1.6"
      />
      <rect
        x="14"
        y="7.5"
        width="8"
        height="3.5"
        rx="1"
        fill="#e4e4e7"
        stroke="#09090b"
        strokeWidth="1.5"
      />
      <rect
        x="8"
        y="11"
        width="20"
        height="29"
        rx="5"
        fill={isGold ? '#eab308' : '#0ea5e9'}
        stroke="#09090b"
        strokeWidth="1.8"
      />
      <text
        x="18"
        y="28"
        textAnchor="middle"
        fill="#09090b"
        fontSize="8"
        fontWeight="900"
        fontFamily="ui-monospace, SFMono-Regular, monospace"
      >
        N2O
      </text>
    </svg>
  );
}

function BombLegendSvg() {
  return (
    <svg viewBox="0 0 42 44" className="w-7 h-8 shrink-0" fill="none">
      <circle
        cx="19"
        cy="26"
        r="16"
        stroke="#ef4444"
        strokeOpacity="0.8"
        strokeWidth="1.7"
        strokeDasharray="3 2.5"
      />
      <rect
        x="15"
        y="9"
        width="8"
        height="5"
        rx="1.5"
        fill="#52525b"
        stroke="#09090b"
        strokeWidth="1.6"
      />
      <path
        d="M19 9C22 4 27 3 30 6"
        stroke="#d6d3d1"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="31" cy="6" r="3.5" fill="#facc15" />
      <circle cx="31" cy="6" r="1.8" fill="#ef4444" />
      <circle
        cx="19"
        cy="26"
        r="11.5"
        fill="#18181b"
        stroke="#09090b"
        strokeWidth="1.8"
      />
      <path
        d="M13 21C14.2 19 16.5 18 18.5 18"
        stroke="rgba(255,255,255,0.55)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BoostPadLegendSvg() {
  return (
    <svg viewBox="0 0 36 44" className="w-7 h-8 shrink-0" fill="none">
      <rect
        x="5"
        y="4"
        width="26"
        height="36"
        rx="5"
        fill="#111827"
        stroke="#22c55e"
        strokeWidth="1.8"
      />
      <path
        d="M12 17L18 11L24 17"
        stroke="#4ade80"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 25L18 19L24 25"
        stroke="#22c55e"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 33L18 27L24 33"
        stroke="#16a34a"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* =========================================================
   ALPHA TIGHT-CROP HELPER
   ========================================================= */

function tightCropAlpha(img: HTMLImageElement): HTMLCanvasElement {
  const temp = document.createElement('canvas');
  temp.width = img.naturalWidth || img.width;
  temp.height = img.naturalHeight || img.height;
  const tctx = temp.getContext('2d');
  if (!tctx) return temp;

  tctx.drawImage(img, 0, 0);
  const { width, height } = temp;
  const data = tctx.getImageData(0, 0, width, height).data;

  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 16) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }

  if (!found) return temp;

  const pad = 2;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);

  const cw = Math.max(1, maxX - minX + 1);
  const ch = Math.max(1, maxY - minY + 1);

  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const octx = out.getContext('2d');
  octx?.drawImage(temp, minX, minY, cw, ch, 0, 0, cw, ch);
  return out;
}

/* =========================================================
   VIVID N2O CANISTER CANVAS ICON (CYAN & GOLD)
   ========================================================= */

function drawNitroCanister(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  isGold: boolean
) {
  const bob = Math.sin(time * 0.007) * 3;
  const pulse = 0.8 + Math.sin(time * 0.01) * 0.2;

  ctx.save();
  ctx.translate(x, y + bob);

  // Vivid glow halo
  const haloR = isGold ? 34 : 28;
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, haloR);
  if (isGold) {
    glow.addColorStop(0, `rgba(250, 204, 21, ${0.65 * pulse})`);
    glow.addColorStop(0.55, `rgba(234, 179, 8, ${0.28 * pulse})`);
    glow.addColorStop(1, 'rgba(234, 179, 8, 0)');
  } else {
    glow.addColorStop(0, `rgba(56, 189, 248, ${0.58 * pulse})`);
    glow.addColorStop(0.55, `rgba(14, 165, 233, ${0.24 * pulse})`);
    glow.addColorStop(1, 'rgba(14, 165, 233, 0)');
  }
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, haloR, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(-0.15);
  if (isGold) {
    ctx.scale(1.12, 1.12);
  }

  // Cap
  ctx.fillStyle = isGold ? '#dc2626' : '#ef4444';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-5.5, -20.5, 11, 4.5, 1.5);
  ctx.fill();
  ctx.stroke();

  // Neck
  ctx.fillStyle = isGold ? '#fef08a' : '#e2e8f0';
  ctx.beginPath();
  ctx.roundRect(-4, -16, 8, 4, 1);
  ctx.fill();
  ctx.stroke();

  // Vivid metallic bottle body
  const bodyGrad = ctx.createLinearGradient(-11, 0, 11, 0);
  if (isGold) {
    bodyGrad.addColorStop(0, '#ca8a04');
    bodyGrad.addColorStop(0.35, '#fef08a');
    bodyGrad.addColorStop(0.7, '#eab308');
    bodyGrad.addColorStop(1, '#a16207');
  } else {
    bodyGrad.addColorStop(0, '#0284c7');
    bodyGrad.addColorStop(0.35, '#7dd3fc');
    bodyGrad.addColorStop(0.7, '#0ea5e9');
    bodyGrad.addColorStop(1, '#0369a1');
  }

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(-11, -12, 22, 28, 6);
  ctx.fill();
  ctx.stroke();

  // Gloss reflection
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.beginPath();
  ctx.roundRect(-7.5, -8.5, 3, 21, 1.5);
  ctx.fill();

  // Crisp monospace N2O stamp
  ctx.fillStyle = '#09090b';
  ctx.font = '900 8px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N2O', 0, 1.5);

  if (isGold) {
    ctx.fillStyle = '#09090b';
    ctx.font = '900 6.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('2X', 0, 10.5);
  }

  ctx.restore();
}

/* =========================================================
   VIVID NEON EMERALD FLOOR BOOST PAD (PROMO STYLE)
   ========================================================= */

function drawBoostPad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  laneW: number,
  time: number
) {
  const padW = Math.min(laneW * 0.64, 56);
  const padH = 70;
  const pulse = 0.75 + Math.sin(time * 0.012) * 0.25;

  ctx.save();
  ctx.translate(x, y);

  // Subtle green ambient floor glow
  const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, padH * 0.75);
  glow.addColorStop(0, `rgba(34, 197, 94, ${0.26 * pulse})`);
  glow.addColorStop(1, 'rgba(34, 197, 94, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-padW, -padH * 0.75, padW * 2, padH * 1.5);

  // Dark slate metallic pad plate
  ctx.fillStyle = '#141b24';
  ctx.strokeStyle = `rgba(52, 211, 153, ${0.55 + pulse * 0.3})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-padW / 2, -padH / 2, padW, padH, 5);
  ctx.fill();
  ctx.stroke();

  // Animated 3 upward vivid neon green chevrons
  const stepPhase = Math.floor((time * 0.011) % 3);
  for (let i = 0; i < 3; i++) {
    const cy = 18 - i * 18;
    const isLit = 2 - i === stepPhase;
    ctx.strokeStyle = isLit
      ? '#86efac'
      : i === 1
      ? '#22c55e'
      : 'rgba(34, 197, 94, 0.52)';
    ctx.lineWidth = isLit ? 3.8 : 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-padW * 0.28, cy + 6);
    ctx.lineTo(0, cy - 5);
    ctx.lineTo(padW * 0.28, cy + 6);
    ctx.stroke();
  }

  ctx.restore();
}

/* =========================================================
   VIVID CLASSIC BLACK BOMB WITH PULSING RED DANGER RING
   ========================================================= */

function drawClassicBlackBomb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number
) {
  const wobble = Math.sin(time * 0.013) * 0.07;
  const bob = Math.cos(time * 0.008) * 2;
  const ringPulse = 0.78 + Math.sin(time * 0.016) * 0.22;

  ctx.save();
  ctx.translate(x, y + bob);

  // Vivid crimson danger halo
  const aura = ctx.createRadialGradient(0, 2, 6, 0, 2, 30);
  aura.addColorStop(0, `rgba(239, 68, 68, ${0.42 * ringPulse})`);
  aura.addColorStop(0.65, `rgba(220, 38, 38, ${0.18 * ringPulse})`);
  aura.addColorStop(1, 'rgba(220, 38, 38, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 2, 30, 0, Math.PI * 2);
  ctx.fill();

  // Pulsing bright red dashed danger ring
  ctx.save();
  ctx.strokeStyle = `rgba(239, 68, 68, ${0.82 * ringPulse})`;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([5, 3]);
  ctx.beginPath();
  ctx.arc(0, 2, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.rotate(wobble);

  // Fuse cap
  ctx.fillStyle = '#52525b';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-4.5, -16.5, 9, 5, 1.5);
  ctx.fill();
  ctx.stroke();

  // Fuse cord
  ctx.strokeStyle = '#e7e5e4';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -16.5);
  ctx.quadraticCurveTo(7, -24, 12.5, -20.5);
  ctx.stroke();

  // Vivid flickering spark
  const sparkScale = 0.8 + Math.sin(time * 0.028) * 0.4;
  ctx.save();
  ctx.translate(13.5, -20.5);
  ctx.scale(sparkScale, sparkScale);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Glossy black sphere
  const sphereGrad = ctx.createRadialGradient(-4, -3, 2, 0, 2, 15);
  sphereGrad.addColorStop(0, '#52525b');
  sphereGrad.addColorStop(0.45, '#18181b');
  sphereGrad.addColorStop(1, '#09090b');

  ctx.fillStyle = sphereGrad;
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 2, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crisp highlight arc
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(0, 2, 9.8, -Math.PI * 0.85, -Math.PI * 0.45);
  ctx.stroke();

  ctx.restore();
}

/* =========================================================
   PROMO-STYLE TACTICAL FLOATING PILL CALLOUT
   ========================================================= */

function drawTacticalPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  borderColor: string,
  textColor: string,
  bgColor = 'rgba(10, 12, 18, 0.94)',
  alpha = 1
) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.font = '900 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  const metrics = ctx.measureText(text);
  const padX = 12;
  const bw = Math.max(92, metrics.width + padX * 2);
  const bh = 25;

  ctx.shadowColor = borderColor;
  ctx.shadowBlur = 10;
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - bw / 2, y - bh / 2, bw, bh, 6);
  ctx.fill();
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

/* =========================================================
   MAIN COMPONENT
   ========================================================= */

const TOTAL_LANES = 4;

export default function EliminatorRun() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const {
    openCart,
    paddockWins,
    paddockDiscountUnlocked,
    paddockPolybagUnlocked,
    paddockDoublePolybagUnlocked,
    paddockPromoCode,
    recordLevelWin,
  } = useCart();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const spritesRef = useRef<Record<string, HTMLCanvasElement>>({});

  const [status, setStatus] = useState<GameStatus>('idle');
  const [garageTab, setGarageTab] = useState<GarageTab>('levels');
  const [selectedCarIdx, setSelectedCarIdx] = useState(0);
  const [currentLevel, setCurrentLevel] = useState(1);

  const [guestPopupOpen, setGuestPopupOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const maxUnlockedLevel = user ? Math.min(TOTAL_LEVELS, paddockWins + 1) : 1;

  useEffect(() => {
    if (!user) {
      setCurrentLevel(1);
      setSelectedCarIdx((prev) =>
        CAR_ROSTER[prev]?.unlockLevel === 1 ? prev : 0
      );
    } else {
      const unlockedLv = Math.min(TOTAL_LEVELS, paddockWins + 1);
      setCurrentLevel((prev) => Math.min(prev, unlockedLv));
      setSelectedCarIdx((prev) =>
        (CAR_ROSTER[prev]?.unlockLevel ?? 1) <= unlockedLv ? prev : 0
      );
    }
  }, [user, paddockWins]);

  const [hud, setHud] = useState({
    rank: 1,
    aliveCount: 6,
    countdown: 8.0,
    nitro: 0,
    nitroActive: false,
    drafting: false,
    slowed: false,
    activeLanes: 4,
    speedKmh: 230,
    elapsed: 0,
  });

  const statusRef = useRef<GameStatus>('idle');
  const userRef = useRef(user);
  const levelConfigRef = useRef<LevelConfig>(getLevelConfig(1));
  const racersRef = useRef<Racer[]>([]);
  const canistersRef = useRef<NitroCanister[]>([]);
  const boostPadsRef = useRef<BoostPad[]>([]);
  const bombsRef = useRef<ClassicBomb[]>([]);
  const calloutsRef = useRef<FloatingCallout[]>([]);
  const speedLinesRef = useRef<SpeedLine[]>([]);
  const wavesRef = useRef<EliminationWave[]>([]);
  const ghostsRef = useRef<EliminationGhost[]>([]);
  const sparksRef = useRef<SparkParticle[]>([]);

  const simRef = useRef({
    scrollDist: 0,
    elimTimer: 8.0,
    lastWholeSec: 8,
    nitro: 0,
    nitroTimer: 0,
    overdriveBannerAnim: 0,
    drafting: false,
    elapsed: 0,
    canisterId: 1,
    canisterSpawnTimer: 1.1,
    goldSpawnTimer: 5.5,
    padId: 1,
    padSpawnTimer: 2.2,
    bombId: 1,
    bombSpawnTimer: 1.4,
    slowMoTimer: 0,
    shakeTimer: 0,
    bannerText: '',
    bannerTimer: 0,
    laneClosed: false,
    squeezeAnim: 0, // 0 = 4 lanes, 1 = 3 lanes symmetrically squeezed
    laneWarnTimer: 0,
    lanePhaseTimer: 6.5,
  });

  const touchRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    swipeConsumed: boolean;
    holdTimer: ReturnType<typeof setTimeout> | null;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    swipeConsumed: false,
    holdTimer: null,
  });

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    CAR_ROSTER.forEach((car) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          spritesRef.current[car.id] = tightCropAlpha(img);
        } catch {
          // Fallback gracefully
        }
      };
      img.src = `${GITHUB_STICKER_BASE_URL}/${car.file}`;
    });
  }, []);

  const shiftPlayerLane = useCallback((delta: number) => {
    if (statusRef.current !== 'playing') return;
    const player = racersRef.current.find((r) => r.isPlayer && r.alive);
    if (!player) return;

    const maxLaneIdx = simRef.current.laneClosed ? 2 : TOTAL_LANES - 1;
    const nextLane = Math.max(0, Math.min(maxLaneIdx, player.lane + delta));
    if (nextLane !== player.lane) {
      player.lane = nextLane;
      player.roll = delta > 0 ? 0.085 : -0.085;
    }
  }, []);

  const triggerNitro = useCallback(() => {
    if (statusRef.current !== 'playing') return;
    if (simRef.current.nitro < 100 || simRef.current.nitroTimer > 0) return;

    const cfg = levelConfigRef.current;
    const player = racersRef.current.find((r) => r.isPlayer && r.alive);
    const perfBonus = (player?.perfRatio ?? 0) * 0.25;
    const totalDur = Number((cfg.nitroDuration + perfBonus).toFixed(2));

    if (player && player.slowTimer > 0) {
      player.slowTimer = 0;
      player.vy = Math.min(player.vy, -0.22);
    }

    simRef.current.nitro = 0;
    simRef.current.nitroTimer = totalDur;
    simRef.current.overdriveBannerAnim = 0;
    simRef.current.shakeTimer = 0.22;

    // Pre-populate burst of vertical speed lines (Promo Overdrive look)
    const lines: SpeedLine[] = [];
    for (let i = 0; i < 18; i++) {
      lines.push({
        xRatio: 0.04 + Math.random() * 0.92,
        y: Math.random() * 680 - 100,
        len: 55 + Math.random() * 110,
        speed: 1150 + Math.random() * 750,
        isGold: Math.random() < 0.55,
        alpha: 0.35 + Math.random() * 0.5,
      });
    }
    speedLinesRef.current = lines;
  }, []);

  const startRace = useCallback(
    (overrideLevel?: number) => {
      const lv = overrideLevel ?? currentLevel;
      const cfg = getLevelConfig(lv);
      levelConfigRef.current = cfg;
      setCurrentLevel(lv);
      setGuestPopupOpen(false);

      const safeCarIdx =
        (CAR_ROSTER[selectedCarIdx]?.unlockLevel ?? 1) <= maxUnlockedLevel
          ? selectedCarIdx
          : 0;
      const playerSpec = CAR_ROSTER[safeCarIdx] || CAR_ROSTER[0];
      const pool = CAR_ROSTER.filter((_, idx) => idx !== safeCarIdx);
      const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 5);
      const lineup = [playerSpec, ...shuffled];

      const shift = cfg.aiForwardShift;
      const aiSlots = [
        { lane: 2, y: Math.max(0.24, 0.36 - shift) },
        { lane: 0, y: Math.max(0.27, 0.42 - shift) },
        { lane: 3, y: Math.max(0.30, 0.48 - shift) },
        { lane: 1, y: Math.max(0.33, 0.54 - shift) },
        { lane: 2, y: Math.max(0.37, 0.60 - shift) },
      ];

      racersRef.current = lineup.map((spec, idx) => {
        if (idx === 0) {
          return {
            id: spec.id,
            name: spec.name,
            isPlayer: true,
            perfRatio: spec.perfRatio,
            lane: 1,
            x: 1,
            y: cfg.playerStartY,
            vy: 0,
            roll: 0,
            alive: true,
            accent: spec.accent,
            sprite: spritesRef.current[spec.id] || null,
            aiTimer: 1,
            aiBaseY: cfg.playerStartY,
            aiPhase: 0,
            aiNitro: 0,
            aiNitroTimer: 0,
            slowTimer: 0,
            boostPadTimer: 0,
          };
        }

        const slot = aiSlots[idx - 1];
        return {
          id: spec.id,
          name: spec.name,
          isPlayer: false,
          perfRatio: spec.perfRatio,
          lane: slot.lane,
          x: slot.lane,
          y: slot.y,
          vy: 0,
          roll: 0,
          alive: true,
          accent: spec.accent,
          sprite: spritesRef.current[spec.id] || null,
          aiTimer: cfg.aiWeaveMin * (0.5 + Math.random() * 0.7),
          aiBaseY: slot.y,
          aiPhase: Math.random() * Math.PI * 2,
          aiNitro: Math.round(Math.random() * 45),
          aiNitroTimer: 0,
          slowTimer: 0,
          boostPadTimer: 0,
        };
      });

      canistersRef.current = [];
      boostPadsRef.current = [];
      bombsRef.current = [];
      calloutsRef.current = [];
      speedLinesRef.current = [];
      wavesRef.current = [];
      ghostsRef.current = [];
      sparksRef.current = [];
      simRef.current = {
        scrollDist: 0,
        elimTimer: cfg.elimInterval,
        lastWholeSec: Math.ceil(cfg.elimInterval),
        nitro: 0,
        nitroTimer: 0,
        overdriveBannerAnim: 0,
        drafting: false,
        elapsed: 0,
        canisterId: 1,
        canisterSpawnTimer: 1.0,
        goldSpawnTimer: 4.8,
        padId: 1,
        padSpawnTimer: 2.0,
        bombId: 1,
        bombSpawnTimer: 1.4,
        slowMoTimer: 0,
        shakeTimer: 0,
        bannerText: cfg.hasLaneNarrowing
          ? `LV. ${String(cfg.level).padStart(2, '0')} · 3-LANE SQUEEZE ACTIVE`
          : cfg.hasGoldNitro
          ? `LV. ${String(cfg.level).padStart(2, '0')} · GOLD 2X N2O & BOMBS`
          : cfg.hasBoostPads
          ? `LV. ${String(cfg.level).padStart(2, '0')} · BOOST PADS & BOMBS`
          : cfg.hasBombs
          ? `LV. ${String(cfg.level).padStart(2, '0')} · BOMB BLITZ`
          : `LV. ${String(cfg.level).padStart(2, '0')} · ${cfg.label.toUpperCase()}`,
        bannerTimer: 1.7,
        laneClosed: false,
        squeezeAnim: 0,
        laneWarnTimer: 0,
        lanePhaseTimer: 6.0,
      };

      statusRef.current = 'playing';
      setStatus('playing');
    },
    [currentLevel, selectedCarIdx, maxUnlockedLevel]
  );

  const returnToGarage = useCallback(() => {
    setGuestPopupOpen(false);
    statusRef.current = 'idle';
    setStatus('idle');
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (statusRef.current !== 'playing') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        shiftPlayerLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        shiftPlayerLane(1);
      } else if (
        e.code === 'Space' ||
        e.key === 'ArrowUp' ||
        e.key === 'w' ||
        e.key === 'W'
      ) {
        e.preventDefault();
        triggerNitro();
      }
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shiftPlayerLane, triggerNitro]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    // Promo-faithful track geometry:
    // - LV 1-9: Full 4-lane track with vivid red/white kerbs
    // - LV 10+: Outer bold Yellow/Black hazard barriers + inner red/white kerbs
    // - LV 15+ 3-Lane Squeeze: Symmetrically squeezes BOTH sides inward smoothly (squeezeAnim 0 -> 1)
    const getTrackMetrics = (
      w: number,
      h: number,
      isHazardTier: boolean,
      squeezeAnim: number
    ) => {
      const innerKerbW = Math.min(12, Math.max(9, Math.floor(w * 0.024)));
      const baseHazardW = isHazardTier
        ? Math.min(44, Math.max(24, Math.floor(w * 0.085)))
        : 0;
      const baseTrackW = Math.min(w - (innerKerbW + baseHazardW) * 2 - 4, 420);
      const laneW = baseTrackW / TOTAL_LANES;
      // Smoothly shrink visible road from 4 lanes down to 3 lanes centered!
      const visibleTrackW = baseTrackW - laneW * squeezeAnim;
      const trackLeft = (w - visibleTrackW) / 2;
      const trackRight = trackLeft + visibleTrackW;
      return {
        trackW: visibleTrackW,
        baseTrackW,
        trackLeft,
        trackRight,
        laneW,
        innerKerbW,
        isHazardTier,
        h,
      };
    };

    const pushCallout = (
      text: string,
      x: number,
      y: number,
      borderColor: string,
      textColor: string,
      bgColor = 'rgba(10, 12, 18, 0.94)',
      duration = 0.95
    ) => {
      calloutsRef.current.push({
        text,
        x,
        y,
        borderColor,
        textColor,
        bgColor,
        life: duration,
        maxLife: duration,
      });
      if (calloutsRef.current.length > 5) {
        calloutsRef.current.shift();
      }
    };

    const spawnEliminationEffect = (
      x: number,
      y: number,
      laneW: number,
      racer: Racer
    ) => {
      wavesRef.current.push(
        {
          x,
          y,
          radius: 14,
          maxRadius: laneW * 1.55,
          life: 1,
          color: '#ef4444',
        },
        {
          x,
          y,
          radius: 6,
          maxRadius: laneW * 0.95,
          life: 0.85,
          color: '#ffffff',
        }
      );

      ghostsRef.current.push({
        x,
        y,
        vy: 330,
        roll: racer.roll * 1.6,
        life: 1,
        targetW: Math.min(laneW * 0.94, 118),
        accent: racer.accent,
        sprite: racer.sprite,
      });

      for (let i = 0; i < 24; i++) {
        const angle = (Math.PI * 2 * i) / 24 + Math.random() * 0.25;
        const speed = 95 + Math.random() * 210;
        sparksRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed + 60,
          radius: 2 + Math.random() * 2.5,
          life: 1,
          color: i % 2 === 0 ? '#ef4444' : '#facc15',
        });
      }
    };

    const spawnBombBlast = (x: number, y: number, laneW: number) => {
      wavesRef.current.push({
        x,
        y,
        radius: 10,
        maxRadius: laneW * 1.2,
        life: 0.9,
        color: '#f97316',
      });

      for (let i = 0; i < 16; i++) {
        const angle = (Math.PI * 2 * i) / 16 + Math.random() * 0.3;
        const speed = 65 + Math.random() * 155;
        sparksRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 2 + Math.random() * 2.2,
          life: 0.85,
          color: i % 2 === 0 ? '#facc15' : '#ef4444',
        });
      }
    };

    const drawFallbackChassis = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      w: number,
      h: number,
      accent: string,
      isPlayer: boolean
    ) => {
      ctx.save();
      ctx.translate(cx, cy);

      ctx.fillStyle = '#1e222b';
      ctx.strokeStyle = isPlayer ? '#38bdf8' : accent;
      ctx.lineWidth = isPlayer ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#2b303c';
      ctx.beginPath();
      ctx.roundRect(-w * 0.34, -h * 0.22, w * 0.68, h * 0.28, 4);
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.fillRect(-w * 0.42, h * 0.34, w * 0.84, 5);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-w * 0.36, -h * 0.46, w * 0.2, 3);
      ctx.fillRect(w * 0.16, -h * 0.46, w * 0.2, 3);

      ctx.restore();
    };

    // Promo-accurate twin rocket exhaust flames (bright white-yellow core -> gold -> orange-red tip)
    const drawTwinExhaustFlames = (
      ctx: CanvasRenderingContext2D,
      length: number,
      width: number,
      coreColor: string,
      midColor: string,
      tipColor: string,
      jitter: number
    ) => {
      const offsets = [-11.5, 11.5];
      offsets.forEach((ox) => {
        const len = length + (Math.random() - 0.5) * jitter;
        const grad = ctx.createLinearGradient(ox, 16, ox, 16 + len);
        grad.addColorStop(0, coreColor);
        grad.addColorStop(0.38, midColor);
        grad.addColorStop(0.75, tipColor);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(ox - width, 16);
        ctx.lineTo(ox + width, 16);
        ctx.lineTo(ox + width * 0.28, 16 + len * 0.72);
        ctx.lineTo(ox, 16 + len);
        ctx.lineTo(ox - width * 0.28, 16 + len * 0.72);
        ctx.closePath();
        ctx.fill();
      });
    };

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(300, Math.floor(rect.width));
      const ch = Math.max(440, Math.floor(rect.height));

      if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
        canvas.width = cw * dpr;
        canvas.height = ch * dpr;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const sim = simRef.current;
      const cfg = levelConfigRef.current;
      const isHazardTier = cfg.level >= 10;
      const dt = sim.slowMoTimer > 0 ? rawDt * 0.4 : rawDt;
      if (sim.slowMoTimer > 0) sim.slowMoTimer = Math.max(0, sim.slowMoTimer - rawDt);
      if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - rawDt);
      if (sim.bannerTimer > 0) sim.bannerTimer = Math.max(0, sim.bannerTimer - rawDt);

      // Smoothly interpolate symmetric 3-lane squeeze animation (0 <-> 1)
      const targetSqueeze = sim.laneClosed ? 1 : 0;
      sim.squeezeAnim += (targetSqueeze - sim.squeezeAnim) * Math.min(1, rawDt * 6.5);
      if (Math.abs(targetSqueeze - sim.squeezeAnim) < 0.002) {
        sim.squeezeAnim = targetSqueeze;
      }

      const {
        trackW,
        trackLeft,
        trackRight,
        laneW,
        innerKerbW,
      } = getTrackMetrics(cw, ch, isHazardTier, sim.squeezeAnim);

      if (sim.shakeTimer > 0) {
        const mag = sim.shakeTimer * 12;
        ctx.translate(
          (Math.random() - 0.5) * mag,
          (Math.random() - 0.5) * mag
        );
      }

      // 1. Deep Pitch-Dark Racing Asphalt (True Vivid SDR Contrast)
      ctx.fillStyle = '#090a0e';
      ctx.fillRect(0, 0, cw, ch);

      const roadGrad = ctx.createLinearGradient(trackLeft, 0, trackRight, 0);
      roadGrad.addColorStop(0, '#0b0d12');
      roadGrad.addColorStop(0.5, '#12151e');
      roadGrad.addColorStop(1, '#0b0d12');
      ctx.fillStyle = roadGrad;
      ctx.fillRect(trackLeft, 0, trackW, ch);

      const scrollSpeed =
        sim.nitroTimer > 0 ? cfg.scrollSpeed + 280 : cfg.scrollSpeed;

      if (statusRef.current === 'playing') {
        sim.elapsed += dt;
        sim.scrollDist += scrollSpeed * dt;

        if (sim.nitroTimer > 0) {
          sim.nitroTimer = Math.max(0, sim.nitroTimer - dt);
          sim.overdriveBannerAnim = Math.min(1, sim.overdriveBannerAnim + rawDt * 7.5);
        } else {
          sim.overdriveBannerAnim = Math.max(0, sim.overdriveBannerAnim - rawDt * 8);
        }

        if (cfg.hasLaneNarrowing) {
          if (sim.laneWarnTimer > 0) {
            sim.laneWarnTimer -= dt;
            if (sim.laneWarnTimer <= 0) {
              sim.laneWarnTimer = 0;
              sim.laneClosed = true;
              sim.lanePhaseTimer = 7.5;
              sim.bannerText = '3-LANE SQUEEZE ACTIVE';
              sim.bannerTimer = 1.4;
              sim.shakeTimer = 0.16;

              racersRef.current.forEach((r) => {
                if (r.alive && r.lane >= 3) {
                  r.lane = 2;
                  r.roll = -0.11;
                  r.vy += 0.12;
                }
              });
            }
          } else {
            sim.lanePhaseTimer -= dt;
            if (sim.lanePhaseTimer <= 0) {
              if (!sim.laneClosed) {
                sim.laneWarnTimer = 2.0;
                sim.bannerText = 'WARNING · 3-LANE SQUEEZE';
                sim.bannerTimer = 1.9;
              } else {
                sim.laneClosed = false;
                sim.lanePhaseTimer = 7.0;
                sim.bannerText = '4 LANES REOPENED';
                sim.bannerTimer = 1.2;
              }
            }
          }
        }

        const openLaneCount = sim.laneClosed ? 3 : TOTAL_LANES;

        if (cfg.laneNitroSpawn) {
          sim.canisterSpawnTimer -= dt;
          if (sim.canisterSpawnTimer <= 0) {
            sim.canisterSpawnTimer = 1.55 + Math.random() * 0.65;
            canistersRef.current.push({
              id: sim.canisterId++,
              lane: Math.floor(Math.random() * openLaneCount),
              y: -40,
              isGold: false,
              collected: false,
            });
          }
        }

        if (cfg.hasGoldNitro) {
          sim.goldSpawnTimer -= dt;
          if (sim.goldSpawnTimer <= 0) {
            sim.goldSpawnTimer = 6.2 + Math.random() * 2.5;
            const goldLane = Math.floor(Math.random() * openLaneCount);
            canistersRef.current.push({
              id: sim.canisterId++,
              lane: goldLane,
              y: -50,
              isGold: true,
              collected: false,
            });

            const adjLanes = [goldLane - 1, goldLane + 1].filter(
              (l) => l >= 0 && l < openLaneCount
            );
            adjLanes.forEach((bLane) => {
              bombsRef.current.push({
                id: sim.bombId++,
                lane: bLane,
                y: -50,
                exploded: false,
                dodged: false,
              });
            });
          }
        }

        if (cfg.hasBoostPads) {
          sim.padSpawnTimer -= dt;
          if (sim.padSpawnTimer <= 0) {
            sim.padSpawnTimer = 2.4 + Math.random() * 1.1;
            const padLane = Math.floor(Math.random() * openLaneCount);
            boostPadsRef.current.push({
              id: sim.padId++,
              lane: padLane,
              y: -55,
              triggeredBy: new Set<string>(),
            });
          }
        }

        if (cfg.hasBombs) {
          sim.bombSpawnTimer -= dt;
          if (sim.bombSpawnTimer <= 0) {
            sim.bombSpawnTimer = 1.45 + Math.random() * 0.75;
            const candLane = Math.floor(Math.random() * openLaneCount);
            const overlapsObject =
              canistersRef.current.some(
                (c) => !c.collected && c.lane === candLane && c.y < 120
              ) ||
              boostPadsRef.current.some(
                (p) => p.lane === candLane && p.y < 150
              );
            const finalLane = overlapsObject
              ? (candLane + 1) % openLaneCount
              : candLane;
            bombsRef.current.push({
              id: sim.bombId++,
              lane: finalLane,
              y: -40,
              exploded: false,
              dodged: false,
            });
          }
        }

        canistersRef.current.forEach((c) => {
          c.y += scrollSpeed * dt;
        });
        canistersRef.current = canistersRef.current.filter(
          (c) => !c.collected && c.y < ch + 60
        );

        boostPadsRef.current.forEach((p) => {
          p.y += scrollSpeed * dt;
        });
        boostPadsRef.current = boostPadsRef.current.filter(
          (p) => p.y < ch + 80
        );

        bombsRef.current.forEach((b) => {
          b.y += scrollSpeed * dt;
        });
        bombsRef.current = bombsRef.current.filter(
          (b) => !b.exploded && b.y < ch + 60
        );

        const aliveRacers = racersRef.current.filter((r) => r.alive);
        const player = aliveRacers.find((r) => r.isPlayer);

        sim.drafting = false;
        if (player) {
          const perf = player.perfRatio;
          for (const other of aliveRacers) {
            if (other.isPlayer) continue;
            const sameLane = Math.abs(other.x - player.x) < 0.55;
            const dy = player.y - other.y;
            if (sameLane && dy > 0.05 && dy < 0.30) {
              sim.drafting = true;
              break;
            }
          }

          if (sim.drafting && sim.nitroTimer <= 0) {
            const chargeMult = 1 + perf * 0.15;
            sim.nitro = Math.min(
              100,
              sim.nitro + cfg.draftChargeRate * chargeMult * dt
            );
            if (player.slowTimer <= 0) {
              player.vy -= (0.34 + perf * 0.05) * dt;
            }
          }

          if (sim.nitroTimer > 0) {
            player.slowTimer = 0;
            player.vy -= (0.72 + perf * 0.10) * dt;
          } else {
            const effectiveDrag = cfg.baseDrag * (1 - perf * 0.16);
            player.vy += effectiveDrag * dt;
          }
        }

        aliveRacers.forEach((r) => {
          if (!r.sprite && spritesRef.current[r.id]) {
            r.sprite = spritesRef.current[r.id];
          }

          if (sim.laneClosed && r.lane >= 3) {
            r.lane = 2;
          }

          if (r.slowTimer > 0) {
            r.slowTimer = Math.max(0, r.slowTimer - dt);
            r.vy += 0.26 * dt;
          }

          if (r.boostPadTimer > 0) {
            r.boostPadTimer = Math.max(0, r.boostPadTimer - dt);
            r.slowTimer = 0;
            r.vy -= (0.68 + r.perfRatio * 0.08) * dt;
          }

          const laneDiff = r.lane - r.x;
          const handlingRate = 14 + r.perfRatio * 3.5;
          r.x += laneDiff * Math.min(1, dt * handlingRate);
          r.roll *= Math.pow(0.08, dt);

          if (!r.isPlayer) {
            if (cfg.aiCanNitro && r.slowTimer <= 0) {
              if (r.aiNitroTimer > 0) {
                r.aiNitroTimer = Math.max(0, r.aiNitroTimer - dt);
                r.vy -= 0.54 * dt;
              } else {
                r.aiNitro = Math.min(100, r.aiNitro + 16 * dt);
                if (r.aiNitro >= 100 && r.y > 0.28) {
                  r.aiNitro = 0;
                  r.aiNitroTimer = 1.4;
                }
              }
            }

            r.aiTimer -= dt;
            if (r.aiTimer <= 0) {
              r.aiTimer = cfg.aiWeaveMin * (0.7 + Math.random() * 0.6);

              const nearCan =
                cfg.aiCanNitro &&
                canistersRef.current.find(
                  (c) =>
                    !c.collected &&
                    c.lane < openLaneCount &&
                    c.y > 0 &&
                    c.y < r.y * ch &&
                    r.y * ch - c.y < 220
                );

              if (nearCan && Math.random() < 0.45) {
                const step = Math.sign(nearCan.lane - r.lane);
                r.lane = Math.max(
                  0,
                  Math.min(openLaneCount - 1, r.lane + step)
                );
                r.roll = (r.lane - r.x) * 0.055;
              } else if (Math.random() < cfg.aiWeaveChance) {
                const delta = Math.random() < 0.5 ? -1 : 1;
                r.lane = Math.max(
                  0,
                  Math.min(openLaneCount - 1, r.lane + delta)
                );
                r.roll = (r.lane - r.x) * 0.055;
              }
            }

            const targetY =
              r.aiBaseY +
              Math.sin(sim.elapsed * (1.0 + cfg.level * 0.06) + r.aiPhase) *
                0.08;
            r.vy += (targetY - r.y) * cfg.aiSurgeStrength * dt;
          }

          const rx = trackLeft + (r.x + 0.5) * laneW;
          const ry = r.y * ch;

          if (cfg.laneNitroSpawn || cfg.hasGoldNitro) {
            for (const c of canistersRef.current) {
              if (c.collected) continue;
              if (sim.laneClosed && c.lane >= 3) continue;
              const cx = trackLeft + (c.lane + 0.5) * laneW;
              if (Math.abs(cx - rx) < laneW * 0.48 && Math.abs(c.y - ry) < 46) {
                c.collected = true;
                if (r.isPlayer) {
                  const gain = c.isGold ? 85 : 40;
                  sim.nitro = Math.min(100, sim.nitro + gain);
                  r.slowTimer = 0;
                  r.vy -= c.isGold ? 0.36 : 0.25;
                  pushCallout(
                    c.isGold ? '+GOLD N2O' : '+40% N2O',
                    Math.min(trackRight - 58, Math.max(trackLeft + 58, rx)),
                    ry - 48,
                    c.isGold ? '#facc15' : '#38bdf8',
                    c.isGold ? '#09090b' : '#ffffff',
                    c.isGold ? '#eab308' : '#0284c7',
                    1.0
                  );
                } else {
                  r.slowTimer = 0;
                  r.vy -= c.isGold ? 0.22 : 0.14;
                  if (c.isGold && cfg.aiCanNitro) {
                    r.aiNitro = 100;
                  }
                }
              }
            }
          }

          if (cfg.hasBoostPads) {
            for (const p of boostPadsRef.current) {
              if (p.triggeredBy.has(r.id)) continue;
              if (sim.laneClosed && p.lane >= 3) continue;
              const px = trackLeft + (p.lane + 0.5) * laneW;
              if (Math.abs(px - rx) < laneW * 0.48 && Math.abs(p.y - ry) < 44) {
                p.triggeredBy.add(r.id);
                r.slowTimer = 0;
                r.boostPadTimer = 0.55;
                r.vy = Math.min(r.vy, -0.28);
                if (r.isPlayer) {
                  pushCallout(
                    'BOOST PAD >>>',
                    Math.min(trackRight - 64, Math.max(trackLeft + 64, rx)),
                    ry - 50,
                    '#22c55e',
                    '#86efac',
                    'rgba(8, 26, 18, 0.94)',
                    0.95
                  );
                }
              }
            }
          }

          if (cfg.hasBombs) {
            for (const b of bombsRef.current) {
              if (b.exploded) continue;
              if (sim.laneClosed && b.lane >= 3) continue;
              const bx = trackLeft + (b.lane + 0.5) * laneW;
              if (Math.abs(bx - rx) < laneW * 0.44 && Math.abs(b.y - ry) < 40) {
                b.exploded = true;

                const isBoosting =
                  (r.isPlayer && sim.nitroTimer > 0) ||
                  (!r.isPlayer && r.aiNitroTimer > 0) ||
                  r.boostPadTimer > 0;

                if (isBoosting) {
                  r.slowTimer = 0.35;
                  r.vy = Math.max(r.vy, 0.04);
                } else {
                  r.slowTimer = 1.05;
                  r.vy = Math.max(r.vy, 0.13);
                }

                if (r.isPlayer) {
                  sim.shakeTimer = 0.2;
                  pushCallout(
                    isBoosting ? 'NITRO DEFLECTED!' : 'BOMB HIT · SLOWED',
                    Math.min(trackRight - 72, Math.max(trackLeft + 72, rx)),
                    ry - 50,
                    '#f97316',
                    '#ffedd5',
                    'rgba(45, 16, 8, 0.95)'
                  );
                }
                spawnBombBlast(bx, b.y, laneW);
              } else if (
                r.isPlayer &&
                !b.dodged &&
                b.y > ry + 34 &&
                Math.abs(b.lane - Math.round(r.x)) === 1
              ) {
                b.dodged = true;
                pushCallout(
                  'BOMB DODGED!',
                  Math.min(trackRight - 62, Math.max(trackLeft + 62, rx)),
                  ry - 50,
                  '#ef4444',
                  '#ffffff',
                  '#dc2626',
                  0.9
                );
              }
            }
          }

          r.y += r.vy * dt;
          r.vy *= Math.pow(0.18, dt);

          if (r.y < 0.22) {
            r.y = 0.22;
            r.vy = Math.max(0, r.vy);
          }
          if (r.y > 0.80) {
            r.y = 0.80;
            r.vy = Math.min(0, r.vy);
          }
        });

        for (let i = 0; i < aliveRacers.length; i++) {
          for (let j = i + 1; j < aliveRacers.length; j++) {
            const a = aliveRacers[i];
            const b = aliveRacers[j];
            if (Math.abs(a.x - b.x) < 0.52 && Math.abs(a.y - b.y) < 0.09) {
              const push = a.y < b.y ? -0.04 : 0.04;
              a.vy += push;
              b.vy -= push;
            }
          }
        }

        sim.elimTimer -= dt;
        const whole = Math.ceil(sim.elimTimer);
        if (whole !== sim.lastWholeSec && whole > 0 && whole <= 3) {
          sim.lastWholeSec = whole;
        }

        if (sim.elimTimer <= 0) {
          const sorted = [...aliveRacers].sort((a, b) => a.y - b.y);
          const victim = sorted[sorted.length - 1];
          if (victim) {
            victim.alive = false;
            const vx = trackLeft + (victim.x + 0.5) * laneW;
            const vy = victim.y * ch;
            spawnEliminationEffect(vx, vy, laneW, victim);
            sim.slowMoTimer = 0.38;
            sim.shakeTimer = 0.22;

            if (victim.isPlayer) {
              statusRef.current = 'eliminated';
              setStatus('eliminated');
              if (!userRef.current) {
                setGuestPopupOpen(true);
              }
            } else {
              const remaining = racersRef.current.filter((r) => r.alive);
              if (remaining.length <= 1) {
                statusRef.current = 'won';
                setStatus('won');
                if (userRef.current) {
                  recordLevelWin(cfg.level);
                } else {
                  setGuestPopupOpen(true);
                }
              } else {
                sim.elimTimer = cfg.elimInterval;
                sim.lastWholeSec = Math.ceil(cfg.elimInterval);
                sim.bannerText = `${victim.name.toUpperCase()} ELIMINATED`;
                sim.bannerTimer = 1.6;
              }
            }
          }
        }
      } else {
        sim.scrollDist += 150 * rawDt;
      }

      // 2. PROMO-ACCURATE DUAL-LAYER TRACK WALLS:
      // Outer Left & Right: Bold Vivid Yellow (#eab308) & Pitch Black (#09090b) Hazard Blocks (LV 10+ / Squeezed)
      const leftOuterW = Math.max(0, trackLeft - innerKerbW);
      const rightOuterX = trackRight + innerKerbW;
      const rightOuterW = Math.max(0, cw - rightOuterX);

      if (leftOuterW > 0 || rightOuterW > 0) {
        const hazardSegH = 38;
        const drawHazardWall = (wallX: number, wallW: number) => {
          if (wallW <= 0) return;
          ctx.save();
          ctx.beginPath();
          ctx.rect(wallX, 0, wallW, ch);
          ctx.clip();

          const firstIdx = Math.floor(-sim.scrollDist / hazardSegH) - 1;
          const lastIdx = Math.floor((ch - sim.scrollDist) / hazardSegH) + 1;

          for (let idx = firstIdx; idx <= lastIdx; idx++) {
            const segTop = idx * hazardSegH + sim.scrollDist;
            const isYellow = Math.abs(idx) % 2 === 0;
            if (isYellow) {
              // Subtle depth gradient across yellow blocks like promo screenshot
              const yGrad = ctx.createLinearGradient(wallX, 0, wallX + wallW, 0);
              yGrad.addColorStop(0, '#b58900');
              yGrad.addColorStop(0.5, '#eab308');
              yGrad.addColorStop(1, '#ca8a04');
              ctx.fillStyle = yGrad;
            } else {
              ctx.fillStyle = '#09090c';
            }
            ctx.fillRect(wallX, segTop, wallW, hazardSegH + 0.5);
          }

          // Subtle warning flash tint before 3-lane squeeze
          if (sim.laneWarnTimer > 0 && Math.floor(now / 120) % 2 === 0) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
            ctx.fillRect(wallX, 0, wallW, ch);
          }
          ctx.restore();
        };

        drawHazardWall(0, leftOuterW);
        drawHazardWall(rightOuterX, rightOuterW);
      }

      // Inner Left & Right: Crisp Vivid Red (#dc2626) & White (#f8fafc) F1 Kerbs ALWAYS lining the road!
      const kerbSegH = 26;
      const drawInnerKerb = (stripX: number) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(stripX, 0, innerKerbW, ch);
        ctx.clip();

        const firstIdx = Math.floor(-sim.scrollDist / kerbSegH) - 1;
        const lastIdx = Math.floor((ch - sim.scrollDist) / kerbSegH) + 1;

        for (let idx = firstIdx; idx <= lastIdx; idx++) {
          const segTop = idx * kerbSegH + sim.scrollDist;
          ctx.fillStyle = Math.abs(idx) % 2 === 0 ? '#dc2626' : '#f8fafc';
          ctx.fillRect(stripX, segTop, innerKerbW, kerbSegH + 0.5);
        }
        ctx.restore();
      };

      drawInnerKerb(trackLeft - innerKerbW);
      drawInnerKerb(trackRight);

      // Subtle dashed lane dividers
      const dashPeriod = 46;
      const dashOffset = sim.scrollDist % dashPeriod;
      const dividerCount = sim.laneClosed ? 2 : TOTAL_LANES - 1;
      for (let i = 1; i <= dividerCount; i++) {
        const lx = trackLeft + i * laneW;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 2;
        ctx.setLineDash([18, 28]);
        ctx.lineDashOffset = -dashOffset;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, ch);
        ctx.stroke();
        ctx.restore();
      }

      // 3. PROMO-ACCURATE NITRO OVERDRIVE VERTICAL SPEED LINES (GOLD & WHITE)
      if (sim.nitroTimer > 0 && statusRef.current === 'playing') {
        // Subtle warm golden speed edge vignette
        const edgeGrad = ctx.createLinearGradient(trackLeft, 0, trackRight, 0);
        edgeGrad.addColorStop(0, 'rgba(234, 179, 8, 0.18)');
        edgeGrad.addColorStop(0.18, 'rgba(234, 179, 8, 0)');
        edgeGrad.addColorStop(0.82, 'rgba(234, 179, 8, 0)');
        edgeGrad.addColorStop(1, 'rgba(234, 179, 8, 0.18)');
        ctx.fillStyle = edgeGrad;
        ctx.fillRect(trackLeft, 0, trackW, ch);

        // Maintain high-speed streaking lines
        while (speedLinesRef.current.length < 18) {
          speedLinesRef.current.push({
            xRatio: 0.03 + Math.random() * 0.94,
            y: -120 - Math.random() * 140,
            len: 55 + Math.random() * 120,
            speed: 1200 + Math.random() * 800,
            isGold: Math.random() < 0.55,
            alpha: 0.35 + Math.random() * 0.55,
          });
        }

        ctx.save();
        ctx.beginPath();
        ctx.rect(trackLeft, 0, trackW, ch);
        ctx.clip();

        speedLinesRef.current.forEach((line) => {
          line.y += line.speed * rawDt;
          if (line.y > ch + 40) {
            line.y = -line.len - Math.random() * 120;
            line.xRatio = 0.03 + Math.random() * 0.94;
          }
          const lx = trackLeft + line.xRatio * trackW;
          const lGrad = ctx.createLinearGradient(lx, line.y, lx, line.y + line.len);
          if (line.isGold) {
            lGrad.addColorStop(0, 'rgba(250, 204, 21, 0)');
            lGrad.addColorStop(0.5, `rgba(250, 204, 21, ${line.alpha})`);
            lGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
          } else {
            lGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
            lGrad.addColorStop(0.5, `rgba(255, 255, 255, ${line.alpha * 0.72})`);
            lGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          }
          ctx.strokeStyle = lGrad;
          ctx.lineWidth = line.isGold ? 2.2 : 1.5;
          ctx.beginPath();
          ctx.moveTo(lx, line.y);
          ctx.lineTo(lx, line.y + line.len);
          ctx.stroke();
        });
        ctx.restore();
      } else if (speedLinesRef.current.length > 0) {
        speedLinesRef.current = [];
      }

      // 4. Boost Pads, Nitro Canisters, Black Bombs
      boostPadsRef.current.forEach((p) => {
        if (sim.laneClosed && p.lane >= 3) return;
        const px = trackLeft + (p.lane + 0.5) * laneW;
        drawBoostPad(ctx, px, p.y, laneW, now);
      });

      canistersRef.current.forEach((c) => {
        if (sim.laneClosed && c.lane >= 3) return;
        const cx = trackLeft + (c.lane + 0.5) * laneW;
        drawNitroCanister(ctx, cx, c.y, now, c.isGold);
      });

      bombsRef.current.forEach((b) => {
        if (sim.laneClosed && b.lane >= 3) return;
        const bx = trackLeft + (b.lane + 0.5) * laneW;
        drawClassicBlackBomb(ctx, bx, b.y, now);
      });

      // 5. Drafting Slipstream Lines
      const aliveNow = racersRef.current.filter((r) => r.alive);
      const sortedNow = [...aliveNow].sort((a, b) => a.y - b.y);
      const lastPlace = sortedNow[sortedNow.length - 1];
      const player = aliveNow.find((r) => r.isPlayer);

      if (player && sim.drafting && statusRef.current === 'playing') {
        const px = trackLeft + (player.x + 0.5) * laneW;
        const py = player.y * ch;
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([12, 10]);
        ctx.lineDashOffset = -(dashOffset * 1.9);
        ctx.beginPath();
        ctx.moveTo(px - 18, py - 92);
        ctx.lineTo(px - 18, py - 14);
        ctx.moveTo(px + 18, py - 92);
        ctx.lineTo(px + 18, py - 14);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Eliminated Car Burnout Ghost
      ghostsRef.current.forEach((g) => {
        g.y += g.vy * rawDt;
        g.life -= rawDt * 1.45;
        if (g.life > 0) {
          ctx.save();
          ctx.translate(g.x, g.y);
          ctx.rotate(g.roll);
          ctx.globalAlpha = Math.max(0, g.life * 0.78);

          if (g.sprite) {
            const ratio = g.sprite.height / g.sprite.width;
            const targetH = g.targetW * ratio;
            ctx.drawImage(
              g.sprite,
              -g.targetW / 2,
              -targetH / 2,
              g.targetW,
              targetH
            );
          } else {
            drawFallbackChassis(
              ctx,
              0,
              0,
              g.targetW * 0.56,
              g.targetW * 0.92,
              g.accent,
              false
            );
          }
          ctx.restore();
        }
      });
      ghostsRef.current = ghostsRef.current.filter((g) => g.life > 0);

      // 7. Racers (with Promo Vivid Twin Rocket Flames!)
      sortedNow.forEach((r) => {
        const cx = trackLeft + (r.x + 0.5) * laneW;
        const cy = r.y * ch;
        const isLast =
          lastPlace && r.id === lastPlace.id && aliveNow.length > 1;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(r.roll);

        if (r.isPlayer && statusRef.current === 'playing') {
          if (sim.nitroTimer > 0) {
            // Intense Nitro Overdrive golden-orange twin jet flames + glow
            const jetGlow = ctx.createRadialGradient(0, 32, 4, 0, 42, 46);
            jetGlow.addColorStop(0, 'rgba(250, 204, 21, 0.35)');
            jetGlow.addColorStop(1, 'rgba(234, 88, 12, 0)');
            ctx.fillStyle = jetGlow;
            ctx.beginPath();
            ctx.arc(0, 42, 46, 0, Math.PI * 2);
            ctx.fill();

            drawTwinExhaustFlames(
              ctx,
              68,
              5.4,
              '#fef9c3',
              '#facc15',
              '#ea580c',
              16
            );
          } else if (r.boostPadTimer > 0) {
            drawTwinExhaustFlames(
              ctx,
              54,
              4.8,
              '#dcfce7',
              '#4ade80',
              '#16a34a',
              12
            );
          } else if (r.slowTimer <= 0) {
            drawTwinExhaustFlames(
              ctx,
              34,
              4.2,
              '#fef08a',
              '#eab308',
              '#c2410c',
              8
            );
          }
        } else if (!r.isPlayer && r.aiNitroTimer > 0) {
          drawTwinExhaustFlames(
            ctx,
            50,
            4.5,
            '#ffedd5',
            '#fb923c',
            '#dc2626',
            10
          );
        }

        // Ground contact shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
        ctx.beginPath();
        ctx.ellipse(0, 20, laneW * 0.37, 11, 0, 0, Math.PI * 2);
        ctx.fill();

        const targetW = Math.min(laneW * 0.92, 114);

        if (r.sprite) {
          const ratio = r.sprite.height / r.sprite.width;
          const targetH = targetW * ratio;

          if (
            isLast &&
            sim.elimTimer < 2.5 &&
            Math.floor(now / 70) % 2 === 0
          ) {
            ctx.globalAlpha = 0.82;
            ctx.drawImage(
              r.sprite,
              -targetW / 2 + 2.5,
              -targetH / 2,
              targetW,
              targetH
            );
            ctx.globalAlpha = 1;
          }

          ctx.drawImage(
            r.sprite,
            -targetW / 2,
            -targetH / 2,
            targetW,
            targetH
          );
        } else {
          drawFallbackChassis(
            ctx,
            0,
            0,
            targetW * 0.58,
            targetW * 0.94,
            r.accent,
            r.isPlayer
          );
        }

        // Minimal non-cluttered status indicators
        if (r.slowTimer > 0) {
          ctx.fillStyle = '#fb923c';
          ctx.font = '900 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('SLOWED', 0, -targetW * 0.48);
        } else if (r.isPlayer && sim.nitro >= 100 && sim.nitroTimer <= 0) {
          ctx.fillStyle = '#facc15';
          ctx.font = '900 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('NITRO READY', 0, -targetW * 0.48);
        } else if (!r.isPlayer && r.aiNitroTimer > 0) {
          ctx.fillStyle = '#fb923c';
          ctx.font = '900 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('NITRO', 0, -targetW * 0.48);
        } else if (isLast && sim.elimTimer < 2.6 && !r.isPlayer) {
          ctx.fillStyle = '#f87171';
          ctx.font = '900 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('AT RISK', 0, -targetW * 0.48);
        }

        ctx.restore();
      });

      // 8. PROMO-ACCURATE FULL-WIDTH ELIMINATION ZONE + UPWARD RED GLOW BLEED!
      const urgency =
        1 - Math.max(0, Math.min(1, sim.elimTimer / cfg.elimInterval));
      const zoneTop = ch * (0.875 - urgency * 0.145);
      const glowPulse =
        sim.elimTimer <= 2.5
          ? 0.72 + Math.sin(now * 0.018) * 0.28
          : 0.52 + urgency * 0.25;

      // Upward glowing crimson light bleed onto dark asphalt ABOVE the line (key visual from promo screenshot!)
      const bleedHeight = 96;
      const bleedGrad = ctx.createLinearGradient(0, zoneTop - bleedHeight, 0, zoneTop);
      bleedGrad.addColorStop(0, 'rgba(220, 38, 38, 0)');
      bleedGrad.addColorStop(0.55, `rgba(220, 38, 38, ${0.18 * glowPulse})`);
      bleedGrad.addColorStop(1, `rgba(239, 68, 68, ${0.62 * glowPulse})`);
      ctx.fillStyle = bleedGrad;
      ctx.fillRect(0, zoneTop - bleedHeight, cw, bleedHeight);

      // Full-canvas-width diagonal crimson hazard zone (covers across kerbs & barriers too!)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, zoneTop, cw, ch - zoneTop);
      ctx.clip();

      const zoneGrad = ctx.createLinearGradient(0, zoneTop, 0, ch);
      zoneGrad.addColorStop(0, '#991b1b');
      zoneGrad.addColorStop(0.4, '#7f1d1d');
      zoneGrad.addColorStop(1, '#581111');
      ctx.fillStyle = zoneGrad;
      ctx.fillRect(0, zoneTop, cw, ch - zoneTop);

      // Crisp moving 45-degree bright red diagonal stripes
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.36)';
      ctx.lineWidth = 14;
      const diagStep = 30;
      const diagShift = (now * 0.04) % diagStep;
      for (
        let x = -(ch - zoneTop) - diagStep + diagShift;
        x < cw + diagStep;
        x += diagStep
      ) {
        ctx.beginPath();
        ctx.moveTo(x, ch + 10);
        ctx.lineTo(x + (ch - zoneTop) + 20, zoneTop - 10);
        ctx.stroke();
      }
      ctx.restore();

      // Razor-sharp glowing laser top edge line (vivid red + bright pink-white core)
      ctx.save();
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 12;
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, zoneTop);
      ctx.lineTo(cw, zoneTop);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#fecaca';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, zoneTop);
      ctx.lineTo(cw, zoneTop);
      ctx.stroke();
      ctx.restore();

      // Promo-exact dark pill tucked right below the laser line
      const zoneLabel = `▲  ELIMINATION ZONE  ·  0${Math.max(
        0,
        sim.elimTimer
      ).toFixed(1)}s  ▲`;
      drawTacticalPill(
        ctx,
        cw / 2,
        zoneTop + 17,
        zoneLabel,
        sim.elimTimer <= 2.2 ? '#ef4444' : 'rgba(255, 255, 255, 0.16)',
        sim.elimTimer <= 2.2 ? '#fecaca' : '#f4f4f5',
        '#090a0e'
      );

      // 9. Live DRAFTING +NITRO Pill & Transient Tactical Callouts
      if (
        player &&
        sim.drafting &&
        sim.nitroTimer <= 0 &&
        statusRef.current === 'playing'
      ) {
        const px = trackLeft + (player.x + 0.5) * laneW;
        const py = player.y * ch;
        const clampedX = Math.min(
          trackRight - 72,
          Math.max(trackLeft + 72, px)
        );
        drawTacticalPill(
          ctx,
          clampedX,
          py - 54,
          'DRAFTING +NITRO',
          '#38bdf8',
          '#e0f2fe',
          'rgba(8, 22, 36, 0.94)'
        );
      }

      calloutsRef.current.forEach((c) => {
        c.life -= rawDt;
        c.y -= 22 * rawDt;
        if (c.life > 0) {
          const alpha = Math.min(1, c.life / 0.25);
          drawTacticalPill(
            ctx,
            c.x,
            c.y,
            c.text,
            c.borderColor,
            c.textColor,
            c.bgColor,
            alpha
          );
        }
      });
      calloutsRef.current = calloutsRef.current.filter((c) => c.life > 0);

      // 10. Shockwave Rings & Sparks
      wavesRef.current.forEach((w) => {
        w.radius += (w.maxRadius - w.radius) * Math.min(1, rawDt * 8.5);
        w.life -= rawDt * 1.8;
        if (w.life > 0) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, w.life);
          ctx.strokeStyle = w.color;
          ctx.lineWidth = 2.6 * w.life;
          ctx.beginPath();
          ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      });
      wavesRef.current = wavesRef.current.filter((w) => w.life > 0);

      sparksRef.current.forEach((s) => {
        s.x += s.vx * rawDt;
        s.y += s.vy * rawDt;
        s.life -= rawDt * 2.1;
        if (s.life > 0) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, s.life);
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });
      sparksRef.current = sparksRef.current.filter((s) => s.life > 0);

      // 11. PROMO-EXACT FLOATING TOP TELEMETRY HUD CARD
      if (statusRef.current === 'playing') {
        const hudW = Math.min(cw - 24, 390);
        const hudX = (cw - hudW) / 2;
        const hudY = 16;
        const hudH = 46;

        // Floating dark card with crisp border
        ctx.save();
        ctx.fillStyle = 'rgba(9, 11, 16, 0.90)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(hudX, hudY, hudW, hudH, 8);
        ctx.fill();
        ctx.stroke();

        const pIdx = sortedNow.findIndex((r) => r.isPlayer);
        const rank = pIdx >= 0 ? pIdx + 1 : aliveNow.length;
        const isAtRisk =
          rank === aliveNow.length &&
          aliveNow.length > 1 &&
          sim.elimTimer <= 2.5;

        // Left: LEVEL / LV. XX
        const leftX = hudX + 12;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#71717a';
        ctx.font = '800 8px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText('LEVEL', leftX, hudY + 7);

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 15px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(
          `LV. ${String(cfg.level).padStart(2, '0')}`,
          leftX,
          hudY + 19
        );

        // Right: Vivid P1 • ALIVE / P2 • ALIVE / RISK Pill Badge
        const badgeW = 94;
        const badgeH = 26;
        const badgeX = hudX + hudW - 10 - badgeW;
        const badgeY = hudY + (hudH - badgeH) / 2;

        let badgeBg = '#3b82f6'; // Vivid electric blue (P2+)
        let badgeFg = '#ffffff';
        let badgeGlow = 'rgba(59, 130, 246, 0.4)';
        let badgeText = `P${rank} • ALIVE`;

        if (isAtRisk) {
          badgeBg = Math.floor(now / 130) % 2 === 0 ? '#ef4444' : '#b91c1c';
          badgeFg = '#ffffff';
          badgeGlow = 'rgba(239, 68, 68, 0.55)';
          badgeText = `P${rank} • RISK`;
        } else if (rank === 1) {
          badgeBg = '#22c55e'; // Vivid neon emerald green (Promo P1!)
          badgeFg = '#052e16';
          badgeGlow = 'rgba(34, 197, 94, 0.45)';
        }

        ctx.shadowColor = badgeGlow;
        ctx.shadowBlur = 10;
        ctx.fillStyle = badgeBg;
        ctx.beginPath();
        ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 5);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.fillStyle = badgeFg;
        ctx.font = '900 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.5);

        // Center: NITRO bar
        const barLeft = leftX + 74;
        const barRight = badgeX - 14;
        const barW = Math.max(66, barRight - barLeft);
        const barH = 9;
        const barY = hudY + 23;

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const isReady = sim.nitro >= 100 && sim.nitroTimer <= 0;
        ctx.fillStyle =
          sim.nitroTimer > 0 || isReady ? '#facc15' : '#71717a';
        ctx.font = '800 8px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(
          sim.nitroTimer > 0
            ? 'OVERDRIVE'
            : isReady
            ? 'NITRO READY'
            : 'NITRO',
          barLeft,
          hudY + 7
        );

        // Bar trough
        ctx.fillStyle = '#1f2430';
        ctx.beginPath();
        ctx.roundRect(barLeft, barY, barW, barH, 3);
        ctx.fill();

        // Bar fill (vivid blue -> vivid gold!)
        const fillPct =
          sim.nitroTimer > 0
            ? Math.min(1, sim.nitroTimer / Math.max(0.5, cfg.nitroDuration))
            : sim.nitro / 100;
        if (fillPct > 0.01) {
          const isGoldBar = sim.nitroTimer > 0 || isReady;
          ctx.shadowColor = isGoldBar
            ? 'rgba(250, 204, 21, 0.55)'
            : 'rgba(59, 130, 246, 0.45)';
          ctx.shadowBlur = 8;
          ctx.fillStyle = isGoldBar ? '#eab308' : '#3b82f6';
          ctx.beginPath();
          ctx.roundRect(barLeft, barY, Math.max(6, barW * fillPct), barH, 3);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        ctx.restore();

        // 12. PROMO-EXACT VIVID GOLD NITRO OVERDRIVE! BANNER (Animated Pop-In)
        if (sim.overdriveBannerAnim > 0.01) {
          const anim = sim.overdriveBannerAnim;
          const ovW = Math.min(trackW + innerKerbW * 2, hudW);
          const ovX = (cw - ovW) / 2;
          const ovY = hudY + hudH + 10;
          const ovH = 34;

          ctx.save();
          ctx.globalAlpha = anim;
          ctx.translate(cw / 2, ovY + ovH / 2);
          const scale = 0.92 + anim * 0.08;
          ctx.scale(scale, scale);

          ctx.shadowColor = 'rgba(234, 179, 8, 0.5)';
          ctx.shadowBlur = 16;
          const ovGrad
