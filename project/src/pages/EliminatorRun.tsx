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

type GameStatus = 'idle' | 'playing' | 'eliminating' | 'won' | 'eliminated';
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
  xRatio: number;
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
   SAFE HAPTIC VIBRATION HELPER (Mobile)
   ========================================================= */

function triggerHaptic(pattern: number | number[]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on unsupported browsers
  }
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
  const bob = Math.sin(time * 0.007) * 2.5;
  const pulse = 0.82 + Math.sin(time * 0.01) * 0.18;

  ctx.save();
  ctx.translate(x, y + bob);

  const haloR = isGold ? 30 : 25;
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, haloR);
  if (isGold) {
    glow.addColorStop(0, `rgba(250, 204, 21, ${0.55 * pulse})`);
    glow.addColorStop(1, 'rgba(234, 179, 8, 0)');
  } else {
    glow.addColorStop(0, `rgba(56, 189, 248, ${0.5 * pulse})`);
    glow.addColorStop(1, 'rgba(14, 165, 233, 0)');
  }
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, haloR, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(-0.15);
  if (isGold) {
    ctx.scale(1.1, 1.1);
  }

  ctx.fillStyle = isGold ? '#dc2626' : '#ef4444';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-5.5, -20, 11, 4.5, 1.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isGold ? '#fef08a' : '#e2e8f0';
  ctx.beginPath();
  ctx.roundRect(-4, -15.5, 8, 4, 1);
  ctx.fill();
  ctx.stroke();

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
  ctx.roundRect(-10.5, -11.5, 21, 27, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.beginPath();
  ctx.roundRect(-7.5, -8.5, 3, 20, 1.5);
  ctx.fill();

  ctx.fillStyle = '#09090b';
  ctx.font = '900 8px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N2O', 0, 1.5);

  if (isGold) {
    ctx.fillStyle = '#09090b';
    ctx.font = '900 6.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('2X', 0, 10);
  }

  ctx.restore();
}

/* =========================================================
   VIVID NEON EMERALD FLOOR BOOST PAD
   ========================================================= */

function drawBoostPad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  laneW: number,
  time: number
) {
  const padW = Math.min(laneW * 0.62, 54);
  const padH = 66;
  const pulse = 0.75 + Math.sin(time * 0.012) * 0.25;

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(18, 25, 34, 0.9)';
  ctx.strokeStyle = `rgba(52, 211, 153, ${0.5 + pulse * 0.3})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-padW / 2, -padH / 2, padW, padH, 5);
  ctx.fill();
  ctx.stroke();

  const stepPhase = Math.floor((time * 0.011) % 3);
  for (let i = 0; i < 3; i++) {
    const cy = 17 - i * 17;
    const isLit = 2 - i === stepPhase;
    ctx.strokeStyle = isLit
      ? '#86efac'
      : i === 1
      ? '#22c55e'
      : 'rgba(34, 197, 94, 0.48)';
    ctx.lineWidth = isLit ? 3.4 : 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-padW * 0.27, cy + 5.5);
    ctx.lineTo(0, cy - 4.5);
    ctx.lineTo(padW * 0.27, cy + 5.5);
    ctx.stroke();
  }

  ctx.restore();
}

/* =========================================================
   VIVID CLASSIC BLACK BOMB WITH CLEAN PULSING RED RING
   ========================================================= */

function drawClassicBlackBomb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number
) {
  const wobble = Math.sin(time * 0.013) * 0.06;
  const bob = Math.cos(time * 0.008) * 1.8;
  const ringPulse = 0.78 + Math.sin(time * 0.016) * 0.22;

  ctx.save();
  ctx.translate(x, y + bob);

  const aura = ctx.createRadialGradient(0, 2, 6, 0, 2, 26);
  aura.addColorStop(0, `rgba(239, 68, 68, ${0.34 * ringPulse})`);
  aura.addColorStop(1, 'rgba(220, 38, 38, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 2, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.strokeStyle = `rgba(239, 68, 68, ${0.72 * ringPulse})`;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.arc(0, 2, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.rotate(wobble);

  ctx.fillStyle = '#52525b';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-4.5, -16, 9, 5, 1.5);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#e7e5e4';
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.quadraticCurveTo(7, -23, 12, -20);
  ctx.stroke();

  const sparkScale = 0.8 + Math.sin(time * 0.028) * 0.35;
  ctx.save();
  ctx.translate(13, -20);
  ctx.scale(sparkScale, sparkScale);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const sphereGrad = ctx.createRadialGradient(-4, -3, 2, 0, 2, 14);
  sphereGrad.addColorStop(0, '#52525b');
  sphereGrad.addColorStop(0.45, '#18181b');
  sphereGrad.addColorStop(1, '#09090b');

  ctx.fillStyle = sphereGrad;
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 2, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 2, 9.5, -Math.PI * 0.85, -Math.PI * 0.45);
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
  bgColor = 'rgba(10, 12, 18, 0.92)',
  alpha = 1
) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.font = '900 10px ui-monospace, SFMono-Regular, Menlo, monospace';
  const metrics = ctx.measureText(text);
  const padX = 11;
  const bw = Math.max(84, metrics.width + padX * 2);
  const bh = 23;

  ctx.shadowColor = borderColor;
  ctx.shadowBlur = 8;
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.5;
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
   PLAYER "YOU" POINTER BADGE (ALWAYS OBVIOUS!)
   ========================================================= */

function drawPlayerMarkerBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  bgColor: string,
  textColor: string,
  glowColor: string
) {
  ctx.save();
  ctx.font = '900 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  const tw = ctx.measureText(label).width;
  const bw = Math.max(38, tw + 14);
  const bh = 18;
  const top = y - bh;

  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 10;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(x - bw / 2, top, bw, bh, 999);
  ctx.fill();

  // Downward pointer triangle pointing straight at player's car
  ctx.beginPath();
  ctx.moveTo(x - 4.5, y - 0.5);
  ctx.lineTo(x + 4.5, y - 0.5);
  ctx.lineTo(x, y + 5.5);
  ctx.closePath();
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, top + bh / 2 + 0.5);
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

  const stageFrameRef = useRef<HTMLDivElement | null>(null);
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
    // Upgraded damped shake & flash system
    shakeTime: 0,
    shakeDuration: 0.01,
    shakeMag: 0,
    flashColor: '',
    flashAlpha: 0,
    eliminatingDelay: 0,
    bannerText: '',
    bannerTimer: 0,
    laneClosed: false,
    squeezeAnim: 0,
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

  const triggerCameraShake = useCallback(
    (mag: number, duration: number, flashColor = '', flashAlpha = 0) => {
      const sim = simRef.current;
      sim.shakeMag = Math.max(sim.shakeMag, mag);
      sim.shakeDuration = Math.max(sim.shakeDuration, duration);
      sim.shakeTime = Math.max(sim.shakeTime, duration);
      if (flashColor && flashAlpha > 0) {
        sim.flashColor = flashColor;
        sim.flashAlpha = Math.max(sim.flashAlpha, flashAlpha);
      }
    },
    []
  );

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

    // Punchy Nitro launch vibration + golden flash + mobile haptic
    triggerCameraShake(14, 0.42, '#facc15', 0.28);
    triggerHaptic([35, 20, 50]);

    // Pre-populate speed lines
    const lines: SpeedLine[] = [];
    for (let i = 0; i < 16; i++) {
      lines.push({
        xRatio: 0.04 + Math.random() * 0.92,
        y: Math.random() * 680 - 100,
        len: 55 + Math.random() * 110,
        speed: 1150 + Math.random() * 750,
        isGold: Math.random() < 0.55,
        alpha: 0.3 + Math.random() * 0.45,
      });
    }
    speedLinesRef.current = lines;
  }, [triggerCameraShake]);

  const startRace = useCallback(
    (overrideLevel?: number) => {
      const lv = overrideLevel ?? currentLevel;
      const cfg = getLevelConfig(lv);
      levelConfigRef.current = cfg;
      setCurrentLevel(lv);
      setGuestPopupOpen(false);

      if (stageFrameRef.current) {
        stageFrameRef.current.style.transform = '';
      }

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
        shakeTime: 0,
        shakeDuration: 0.01,
        shakeMag: 0,
        flashColor: '',
        flashAlpha: 0,
        eliminatingDelay: 0,
        bannerText: cfg.hasLaneNarrowing
          ? `LV. ${String(cfg.level).padStart(2, '0')} · 3-LANE SQUEEZE`
          : cfg.hasGoldNitro
          ? `LV. ${String(cfg.level).padStart(2, '0')} · GOLD 2X N2O & BOMBS`
          : cfg.hasBoostPads
          ? `LV. ${String(cfg.level).padStart(2, '0')} · BOOST PADS & BOMBS`
          : cfg.hasBombs
          ? `LV. ${String(cfg.level).padStart(2, '0')} · BOMB BLITZ`
          : `LV. ${String(cfg.level).padStart(2, '0')} · ${cfg.label.toUpperCase()}`,
        bannerTimer: 1.6,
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
    if (stageFrameRef.current) {
      stageFrameRef.current.style.transform = '';
    }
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

    // Refined geometry: slimmer, less distracting outer hazard walls in 4-lane mode
    // that expand smoothly inward during 3-lane squeeze!
    const getTrackMetrics = (
      w: number,
      h: number,
      isHazardTier: boolean,
      squeezeAnim: number
    ) => {
      const innerKerbW = Math.min(10, Math.max(8, Math.floor(w * 0.02)));
      const baseHazardW = isHazardTier
        ? Math.min(28, Math.max(16, Math.floor(w * 0.055)))
        : 0;
      const baseTrackW = Math.min(w - (innerKerbW + baseHazardW) * 2 - 4, 440);
      const laneW = baseTrackW / TOTAL_LANES;
      const visibleTrackW = baseTrackW - laneW * squeezeAnim;
      const trackLeft = (w - visibleTrackW) / 2;
      const trackRight = trackLeft + visibleTrackW;
      return {
        trackW: visibleTrackW,
        trackLeft,
        trackRight,
        laneW,
        innerKerbW,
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
      if (calloutsRef.current.length > 4) {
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
          radius: 12,
          maxRadius: laneW * 1.15,
          life: 1,
          color: '#ef4444',
        },
        {
          x,
          y,
          radius: 6,
          maxRadius: laneW * 0.7,
          life: 0.85,
          color: '#ffffff',
        }
      );

      ghostsRef.current.push({
        x,
        y,
        vy: 330,
        roll: racer.roll * 1.8,
        life: 1,
        targetW: Math.min(laneW * 0.92, 114),
        accent: racer.accent,
        sprite: racer.sprite,
      });

      for (let i = 0; i < 20; i++) {
        const angle = (Math.PI * 2 * i) / 20 + Math.random() * 0.25;
        const speed = 90 + Math.random() * 195;
        sparksRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed + 60,
          radius: 1.8 + Math.random() * 2.2,
          life: 1,
          color: i % 2 === 0 ? '#ef4444' : '#facc15',
        });
      }
    };

    const spawnBombBlast = (x: number, y: number, laneW: number) => {
      // Compact, punchy blast ring (no giant distracting circle across 3 lanes)
      wavesRef.current.push({
        x,
        y,
        radius: 8,
        maxRadius: laneW * 0.72,
        life: 0.8,
        color: '#f97316',
      });

      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
        const speed = 55 + Math.random() * 115;
        sparksRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 1.8 + Math.random() * 1.8,
          life: 0.75,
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
      ctx.lineWidth = isPlayer ? 2.4 : 1.5;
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
      if (sim.bannerTimer > 0) sim.bannerTimer = Math.max(0, sim.bannerTimer - rawDt);
      if (sim.flashAlpha > 0) {
        sim.flashAlpha = Math.max(0, sim.flashAlpha - rawDt * 1.45);
      }

      // Handle brief post-elimination impact delay so player feels the shake & blast!
      if (statusRef.current === 'eliminating') {
        sim.eliminatingDelay -= rawDt;
        if (sim.eliminatingDelay <= 0) {
          statusRef.current = 'eliminated';
          setStatus('eliminated');
          if (!userRef.current) {
            setGuestPopupOpen(true);
          }
        }
      }

      // Physics-based damped camera + physical outer stage frame shake!
      let camShakeX = 0;
      let camShakeY = 0;

      if (sim.shakeTime > 0) {
        sim.shakeTime = Math.max(0, sim.shakeTime - rawDt);
        const progress = sim.shakeTime / Math.max(0.01, sim.shakeDuration);
        const damped = sim.shakeMag * progress * progress;
        const oscX = Math.sin(now * 0.085) * 0.65 + (Math.random() - 0.5) * 0.7;
        const oscY = Math.cos(now * 0.072) * 0.65 + (Math.random() - 0.5) * 0.7;
        camShakeX = oscX * damped;
        camShakeY = oscY * damped;
        if (sim.shakeTime === 0) {
          sim.shakeMag = 0;
        }
      } else if (sim.nitroTimer > 0 && statusRef.current === 'playing') {
        // Subtle high-speed Overdrive engine rumble while Nitro is active
        camShakeX = (Math.random() - 0.5) * 2.2;
        camShakeY = (Math.random() - 0.5) * 2.2;
      }

      // Apply physical outer box vibration (60fps, zero React re-renders)
      if (stageFrameRef.current) {
        if (Math.abs(camShakeX) > 0.1 || Math.abs(camShakeY) > 0.1) {
          stageFrameRef.current.style.transform = `translate3d(${(
            camShakeX * 0.65
          ).toFixed(1)}px, ${(camShakeY * 0.65).toFixed(1)}px, 0)`;
        } else if (stageFrameRef.current.style.transform) {
          stageFrameRef.current.style.transform = '';
        }
      }

      // Smoothly interpolate symmetric 3-lane squeeze animation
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

      // Apply internal canvas camera shake
      if (Math.abs(camShakeX) > 0.05 || Math.abs(camShakeY) > 0.05) {
        ctx.translate(camShakeX, camShakeY);
      }

      // 1. Deep Pitch-Dark Racing Asphalt (Clean, low-noise backdrop so cars pop)
      ctx.fillStyle = '#090a0e';
      ctx.fillRect(-20, -20, cw + 40, ch + 40);

      const roadGrad = ctx.createLinearGradient(trackLeft, 0, trackRight, 0);
      roadGrad.addColorStop(0, '#0c0e14');
      roadGrad.addColorStop(0.5, '#131722');
      roadGrad.addColorStop(1, '#0c0e14');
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
              triggerCameraShake(8, 0.25);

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
                    ry - 66,
                    c.isGold ? '#facc15' : '#38bdf8',
                    c.isGold ? '#09090b' : '#ffffff',
                    c.isGold ? '#eab308' : '#0284c7',
                    0.95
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
                  triggerCameraShake(5, 0.18);
                  pushCallout(
                    'BOOST PAD >>>',
                    Math.min(trackRight - 64, Math.max(trackLeft + 64, rx)),
                    ry - 66,
                    '#22c55e',
                    '#86efac',
                    'rgba(8, 26, 18, 0.94)',
                    0.9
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
                  triggerCameraShake(11, 0.3, '#f97316', 0.22);
                  triggerHaptic(40);
                  pushCallout(
                    isBoosting ? 'NITRO DEFLECTED!' : 'BOMB HIT · SLOWED',
                    Math.min(trackRight - 72, Math.max(trackLeft + 72, rx)),
                    ry - 66,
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
                  ry - 66,
                  '#ef4444',
                  '#ffffff',
                  '#dc2626',
                  0.85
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
            sim.slowMoTimer = 0.42;

            if (victim.isPlayer) {
              // Heavy dramatic shake + red flash + 0.55s hit-stop before showing modal
              triggerCameraShake(22, 0.65, '#ef4444', 0.48);
              triggerHaptic([80, 35, 130]);
              sim.eliminatingDelay = 0.55;
              statusRef.current = 'eliminating';
              setStatus('eliminating');
            } else {
              // Strong elimination impact vibration even when rival is knocked out
              triggerCameraShake(14, 0.42, '#ef4444', 0.22);
              triggerHaptic(45);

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

      // 2. TONED-DOWN, NON-DISTRACTING OUTER HAZARD WALLS + CRISP INNER KERBS
      const leftOuterW = Math.max(0, trackLeft - innerKerbW);
      const rightOuterX = trackRight + innerKerbW;
      const rightOuterW = Math.max(0, cw - rightOuterX);

      if (leftOuterW > 0 || rightOuterW > 0) {
        const hazardSegH = 36;
        const drawHazardWall = (
          wallX: number,
          wallW: number,
          isLeft: boolean
        ) => {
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
            ctx.fillStyle = isYellow ? '#b58a10' : '#0b0c10';
            ctx.fillRect(wallX, segTop, wallW, hazardSegH + 0.5);
          }

          // Soft dark vignette shading over outer walls so eyes stay locked on the cars
          const shadeGrad = ctx.createLinearGradient(
            isLeft ? wallX : wallX + wallW,
            0,
            isLeft ? wallX + wallW : wallX,
            0
          );
          shadeGrad.addColorStop(0, 'rgba(9, 10, 14, 0.72)');
          shadeGrad.addColorStop(1, 'rgba(9, 10, 14, 0.25)');
          ctx.fillStyle = shadeGrad;
          ctx.fillRect(wallX, 0, wallW, ch);

          if (sim.laneWarnTimer > 0 && Math.floor(now / 120) % 2 === 0) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.32)';
            ctx.fillRect(wallX, 0, wallW, ch);
          }
          ctx.restore();
        };

        drawHazardWall(0, leftOuterW, true);
        drawHazardWall(rightOuterX, rightOuterW, false);
      }

      // Crisp Inner Red & White F1 Kerbs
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
          ctx.fillStyle = Math.abs(idx) % 2 === 0 ? '#dc2626' : '#e4e4e7';
          ctx.fillRect(stripX, segTop, innerKerbW, kerbSegH + 0.5);
        }
        ctx.restore();
      };

      drawInnerKerb(trackLeft - innerKerbW);
      drawInnerKerb(trackRight);

      // Subtle Player Active Lane Spotlight Column (helps peripheral tracking!)
      const aliveNow = racersRef.current.filter((r) => r.alive);
      const sortedNow = [...aliveNow].sort((a, b) => a.y - b.y);
      const lastPlace = sortedNow[sortedNow.length - 1];
      const player = aliveNow.find((r) => r.isPlayer);

      if (player && statusRef.current === 'playing') {
        const laneSpotlightX = trackLeft + player.x * laneW;
        const laneGrad = ctx.createLinearGradient(
          laneSpotlightX,
          0,
          laneSpotlightX + laneW,
          0
        );
        const colColor =
          sim.nitroTimer > 0
            ? 'rgba(250, 204, 21, 0.08)'
            : 'rgba(56, 189, 248, 0.075)';
        laneGrad.addColorStop(0, 'rgba(0,0,0,0)');
        laneGrad.addColorStop(0.5, colColor);
        laneGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = laneGrad;
        ctx.fillRect(laneSpotlightX, 0, laneW, ch);
      }

      // Subtle dashed lane dividers
      const dashPeriod = 46;
      const dashOffset = sim.scrollDist % dashPeriod;
      const dividerCount = sim.laneClosed ? 2 : TOTAL_LANES - 1;
      for (let i = 1; i <= dividerCount; i++) {
        const lx = trackLeft + i * laneW;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([18, 28]);
        ctx.lineDashOffset = -dashOffset;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, ch);
        ctx.stroke();
        ctx.restore();
      }

      // 3. NITRO OVERDRIVE VERTICAL SPEED LINES
      if (sim.nitroTimer > 0 && statusRef.current === 'playing') {
        const edgeGrad = ctx.createLinearGradient(trackLeft, 0, trackRight, 0);
        edgeGrad.addColorStop(0, 'rgba(234, 179, 8, 0.16)');
        edgeGrad.addColorStop(0.18, 'rgba(234, 179, 8, 0)');
        edgeGrad.addColorStop(0.82, 'rgba(234, 179, 8, 0)');
        edgeGrad.addColorStop(1, 'rgba(234, 179, 8, 0.16)');
        ctx.fillStyle = edgeGrad;
        ctx.fillRect(trackLeft, 0, trackW, ch);

        while (speedLinesRef.current.length < 16) {
          speedLinesRef.current.push({
            xRatio: 0.03 + Math.random() * 0.94,
            y: -120 - Math.random() * 140,
            len: 55 + Math.random() * 120,
            speed: 1200 + Math.random() * 800,
            isGold: Math.random() < 0.55,
            alpha: 0.3 + Math.random() * 0.45,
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
            lGrad.addColorStop(0.5, `rgba(255, 255, 255, ${line.alpha * 0.65})`);
            lGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          }
          ctx.strokeStyle = lGrad;
          ctx.lineWidth = line.isGold ? 2 : 1.4;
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
          ctx.globalAlpha = Math.max(0, g.life * 0.8);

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

      // 7. Racers (Player stands out unmistakably with Underglow + Rim Glow + YOU Pointer!)
      sortedNow.forEach((r) => {
        const cx = trackLeft + (r.x + 0.5) * laneW;
        const cy = r.y * ch;
        const isLast =
          lastPlace && r.id === lastPlace.id && aliveNow.length > 1;
        const isActivePlayer = r.isPlayer && statusRef.current === 'playing';

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(r.roll);

        // PLAYER EXCLUSIVE GROUND UNDERGLOW + PULSING RING
        if (isActivePlayer) {
          const isGoldState = sim.nitroTimer > 0 || sim.nitro >= 100;
          const isSlowedState = r.slowTimer > 0;
          const ringPulse = 0.86 + Math.sin(now * 0.008) * 0.14;

          const glowRgba = isSlowedState
            ? `rgba(249, 115, 22, ${0.42 * ringPulse})`
            : isGoldState
            ? `rgba(250, 204, 21, ${0.45 * ringPulse})`
            : `rgba(56, 189, 248, ${0.42 * ringPulse})`;

          const ringStroke = isSlowedState
            ? '#fb923c'
            : isGoldState
            ? '#facc15'
            : '#38bdf8';

          // Soft neon chassis underglow pool
          const underGlow = ctx.createRadialGradient(0, 6, 8, 0, 6, laneW * 0.56);
          underGlow.addColorStop(0, glowRgba);
          underGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = underGlow;
          ctx.beginPath();
          ctx.ellipse(0, 6, laneW * 0.56, 30, 0, 0, Math.PI * 2);
          ctx.fill();

          // Crisp thin locator halo beneath player car
          ctx.strokeStyle = ringStroke;
          ctx.globalAlpha = 0.65 * ringPulse;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(0, 14, laneW * 0.43, 15, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Twin exhaust flames
        if (isActivePlayer) {
          if (sim.nitroTimer > 0) {
            const jetGlow = ctx.createRadialGradient(0, 32, 4, 0, 42, 46);
            jetGlow.addColorStop(0, 'rgba(250, 204, 21, 0.38)');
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
              52,
              4.8,
              '#dcfce7',
              '#4ade80',
              '#16a34a',
              12
            );
          } else if (r.slowTimer <= 0) {
            drawTwinExhaustFlames(
              ctx,
              32,
              4.0,
              '#fef08a',
              '#eab308',
              '#c2410c',
              7
            );
          }
        } else if (!r.isPlayer && r.aiNitroTimer > 0) {
          drawTwinExhaustFlames(
            ctx,
            46,
            4.2,
            '#ffedd5',
            '#fb923c',
            '#dc2626',
            10
          );
        }

        // Ground contact shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
        ctx.beginPath();
        ctx.ellipse(0, 20, laneW * 0.36, 10.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Player sticker is subtly scaled larger + has crisp rim glow so it pops above AI rivals
        const targetW = Math.min(
          laneW * (r.isPlayer ? 0.96 : 0.88),
          r.isPlayer ? 120 : 108
        );

        if (r.sprite) {
          const ratio = r.sprite.height / r.sprite.width;
          const targetH = targetW * ratio;

          ctx.save();
          if (isActivePlayer) {
            ctx.shadowColor =
              sim.nitroTimer > 0 || sim.nitro >= 100
                ? 'rgba(250, 204, 21, 0.85)'
                : r.slowTimer > 0
                ? 'rgba(249, 115, 22, 0.85)'
                : 'rgba(56, 189, 248, 0.85)';
            ctx.shadowBlur = 14;
          } else {
            // Slightly subordinate rival cars so player car commands focus
            ctx.globalAlpha = 0.88;
          }

          if (
            isLast &&
            sim.elimTimer < 2.5 &&
            Math.floor(now / 70) % 2 === 0
          ) {
            ctx.globalAlpha = 0.72;
            ctx.drawImage(
              r.sprite,
              -targetW / 2 + 2.5,
              -targetH / 2,
              targetW,
              targetH
            );
          }

          ctx.drawImage(
            r.sprite,
            -targetW / 2,
            -targetH / 2,
            targetW,
            targetH
          );
          ctx.restore();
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

        // Unmistakable always-on YOU pointer badge for player, minimal tags for rivals
        if (isActivePlayer) {
          const badgeY = -targetW * 0.43;
          if (r.slowTimer > 0) {
            drawPlayerMarkerBadge(
              ctx,
              0,
              badgeY,
              'SLOWED',
              '#f97316',
              '#09090b',
              'rgba(249, 115, 22, 0.7)'
            );
          } else if (sim.nitroTimer > 0) {
            drawPlayerMarkerBadge(
              ctx,
              0,
              badgeY,
              'OVERDRIVE',
              '#facc15',
              '#09090b',
              'rgba(250, 204, 21, 0.8)'
            );
          } else if (sim.nitro >= 100) {
            drawPlayerMarkerBadge(
              ctx,
              0,
              badgeY,
              '⚡ NITRO READY',
              '#facc15',
              '#09090b',
              'rgba(250, 204, 21, 0.85)'
            );
          } else {
            drawPlayerMarkerBadge(
              ctx,
              0,
              badgeY,
              'YOU',
              '#38bdf8',
              '#082f49',
              'rgba(56, 189, 248, 0.8)'
            );
          }
        } else if (r.slowTimer > 0) {
          ctx.fillStyle = '#fb923c';
          ctx.font = '800 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('SLOWED', 0, -targetW * 0.46);
        } else if (r.aiNitroTimer > 0) {
          ctx.fillStyle = '#fb923c';
          ctx.font = '800 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('NITRO', 0, -targetW * 0.46);
        } else if (isLast && sim.elimTimer < 2.6) {
          ctx.fillStyle = '#f87171';
          ctx.font = '800 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('AT RISK', 0, -targetW * 0.46);
        }

        ctx.restore();
      });

      // 8. SEMI-TRANSPARENT FULL-WIDTH ELIMINATION ZONE (Road, Kerbs & Cars Show Through!)
      const urgency =
        1 - Math.max(0, Math.min(1, sim.elimTimer / cfg.elimInterval));
      const zoneTop = ch * (0.875 - urgency * 0.145);
      const glowPulse =
        sim.elimTimer <= 2.5
          ? 0.72 + Math.sin(now * 0.018) * 0.28
          : 0.5 + urgency * 0.25;

      // Subtle upward glowing crimson light bleed ABOVE the laser line
      const bleedHeight = 76;
      const bleedGrad = ctx.createLinearGradient(0, zoneTop - bleedHeight, 0, zoneTop);
      bleedGrad.addColorStop(0, 'rgba(220, 38, 38, 0)');
      bleedGrad.addColorStop(0.6, `rgba(220, 38, 38, ${0.14 * glowPulse})`);
      bleedGrad.addColorStop(1, `rgba(239, 68, 68, ${0.46 * glowPulse})`);
      ctx.fillStyle = bleedGrad;
      ctx.fillRect(0, zoneTop - bleedHeight, cw, bleedHeight);

      // Semi-transparent crimson overlay + translucent moving 45-degree stripes
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, zoneTop, cw, ch - zoneTop);
      ctx.clip();

      const zoneGrad = ctx.createLinearGradient(0, zoneTop, 0, ch);
      zoneGrad.addColorStop(0, 'rgba(220, 38, 38, 0.34)');
      zoneGrad.addColorStop(0.55, 'rgba(185, 28, 28, 0.44)');
      zoneGrad.addColorStop(1, 'rgba(127, 29, 29, 0.58)');
      ctx.fillStyle = zoneGrad;
      ctx.fillRect(0, zoneTop, cw, ch - zoneTop);

      ctx.strokeStyle = 'rgba(248, 113, 113, 0.22)';
      ctx.lineWidth = 13;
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

      // Glowing laser top edge line
      ctx.save();
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, zoneTop);
      ctx.lineTo(cw, zoneTop);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#fecaca';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, zoneTop);
      ctx.lineTo(cw, zoneTop);
      ctx.stroke();
      ctx.restore();

      // Dark translucent glass pill right below the laser line
      const zoneLabel = `▲  ELIMINATION ZONE  ·  0${Math.max(
        0,
        sim.elimTimer
      ).toFixed(1)}s  ▲`;
      drawTacticalPill(
        ctx,
        cw / 2,
        zoneTop + 17,
        zoneLabel,
        sim.elimTimer <= 2.2 ? '#ef4444' : 'rgba(255, 255, 255, 0.2)',
        sim.elimTimer <= 2.2 ? '#fecaca' : '#f4f4f5',
        'rgba(9, 10, 14, 0.84)'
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
          py - 74,
          'DRAFTING +NITRO',
          '#38bdf8',
          '#e0f2fe',
          'rgba(8, 22, 36, 0.92)'
        );
      }

      calloutsRef.current.forEach((c) => {
        c.life -= rawDt;
        c.y -= 20 * rawDt;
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
        w.radius += (w.maxRadius - w.radius) * Math.min(1, rawDt * 9);
        w.life -= rawDt * 2.1;
        if (w.life > 0) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, w.life * 0.85);
          ctx.strokeStyle = w.color;
          ctx.lineWidth = 2.2 * w.life;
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
        s.life -= rawDt * 2.2;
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

      // 11. Impact / Nitro Launch Screen Edge Flash Vignette
      if (sim.flashAlpha > 0.01 && sim.flashColor) {
        ctx.save();
        ctx.globalAlpha = sim.flashAlpha;
        const flashGrad = ctx.createRadialGradient(
          cw / 2,
          ch / 2,
          Math.min(cw, ch) * 0.25,
          cw / 2,
          ch / 2,
          Math.max(cw, ch) * 0.72
        );
        flashGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        flashGrad.addColorStop(1, sim.flashColor);
        ctx.fillStyle = flashGrad;
        ctx.fillRect(0, 0, cw, ch);
        ctx.restore();
      }

      // 12. FLOATING TOP TELEMETRY HUD CARD
      if (
        statusRef.current === 'playing' ||
        statusRef.current === 'eliminating'
      ) {
        const hudW = Math.min(cw - 24, 396);
        const hudX = (cw - hudW) / 2;
        const hudY = 14;
        const hudH = 46;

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
        const isEliminating = statusRef.current === 'eliminating';
        const isAtRisk =
          !isEliminating &&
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

        // Right: Status Pill Badge
        const badgeW = 94;
        const badgeH = 26;
        const badgeX = hudX + hudW - 10 - badgeW;
        const badgeY = hudY + (hudH - badgeH) / 2;

        let badgeBg = '#3b82f6';
        let badgeFg = '#ffffff';
        let badgeGlow = 'rgba(59, 130, 246, 0.4)';
        let badgeText = `P${rank} • ALIVE`;

        if (isEliminating) {
          badgeBg = '#dc2626';
          badgeFg = '#ffffff';
          badgeGlow = 'rgba(239, 68, 68, 0.7)';
          badgeText = 'ELIMINATED';
        } else if (isAtRisk) {
          badgeBg = Math.floor(now / 130) % 2 === 0 ? '#ef4444' : '#b91c1c';
          badgeFg = '#ffffff';
          badgeGlow = 'rgba(239, 68, 68, 0.55)';
          badgeText = `P${rank} • RISK`;
        } else if (rank === 1) {
          badgeBg = '#22c55e';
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
        ctx.font = '900 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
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

        ctx.fillStyle = '#1f2430';
        ctx.beginPath();
        ctx.roundRect(barLeft, barY, barW, barH, 3);
        ctx.fill();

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

        // 13. VIVID GOLD NITRO OVERDRIVE! BANNER
        if (sim.overdriveBannerAnim > 0.01) {
          const anim = sim.overdriveBannerAnim;
          const ovW = Math.min(trackW + innerKerbW * 2, hudW);
          const ovY = hudY + hudH + 10;
          const ovH = 34;

          ctx.save();
          ctx.globalAlpha = anim;
          ctx.translate(cw / 2, ovY + ovH / 2);
          const scale = 0.92 + anim * 0.08;
          ctx.scale(scale, scale);

          ctx.shadowColor = 'rgba(234, 179, 8, 0.5)';
          ctx.shadowBlur = 14;
          const ovGrad = ctx.createLinearGradient(-ovW / 2, 0, ovW / 2, 0);
          ovGrad.addColorStop(0, '#ca8a04');
          ovGrad.addColorStop(0.5, '#eab308');
          ovGrad.addColorStop(1, '#ca8a04');
          ctx.fillStyle = ovGrad;
          ctx.beginPath();
          ctx.roundRect(-ovW / 2, -ovH / 2, ovW, ovH, 4);
          ctx.fill();

          ctx.shadowBlur = 0;
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(-ovW / 2, -ovH / 2, ovW, 2);

          ctx.fillStyle = '#09090b';
          ctx.font = '900 15px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('NITRO OVERDRIVE!', 0, 1);
          ctx.restore();
        } else if (sim.bannerTimer > 0 && sim.bannerText) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, sim.bannerTimer);
          drawTacticalPill(
            ctx,
            cw / 2,
            hudY + hudH + 22,
            sim.bannerText,
            '#3f4452',
            '#f4f4f5',
            'rgba(9, 11, 16, 0.92)'
          );
          ctx.restore();
        }
      }

      ctx.restore();

      hudSyncAccum += rawDt;
      if (hudSyncAccum >= 0.065) {
        hudSyncAccum = 0;
        const pIdx = sortedNow.findIndex((r) => r.isPlayer);
        const pRacer = aliveNow.find((r) => r.isPlayer);
        const perfBonusKmh = Math.round((pRacer?.perfRatio ?? 0) * 14);
        const baseKmh = 220 + cfg.level * 6 + perfBonusKmh;
        const isSlowed = Boolean(pRacer && pRacer.slowTimer > 0);
        const onPad = Boolean(pRacer && pRacer.boostPadTimer > 0);
        setHud({
          rank: pIdx >= 0 ? pIdx + 1 : aliveNow.length,
          aliveCount: aliveNow.length,
          countdown: Math.max(0, sim.elimTimer),
          nitro: Math.round(sim.nitro),
          nitroActive: sim.nitroTimer > 0,
          drafting: sim.drafting,
          slowed: isSlowed,
          activeLanes: sim.laneClosed ? 3 : 4,
          speedKmh: isSlowed
            ? Math.max(175, baseKmh - 42)
            : sim.nitroTimer > 0
            ? baseKmh + 85
            : onPad
            ? baseKmh + 55
            : sim.drafting
            ? baseKmh + 34
            : baseKmh,
          elapsed: sim.elapsed,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (stageFrameRef.current) {
        stageFrameRef.current.style.transform = '';
      }
    };
  }, [recordLevelWin, triggerCameraShake]);

  const clearHoldTimer = () => {
    if (touchRef.current.holdTimer) {
      clearTimeout(touchRef.current.holdTimer);
      touchRef.current.holdTimer = null;
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (statusRef.current !== 'playing') return;
    const t = e.touches[0];
    if (!t) return;

    clearHoldTimer();
    touchRef.current = {
      active: true,
      startX: t.clientX,
      startY: t.clientY,
      swipeConsumed: false,
      holdTimer: setTimeout(() => {
        if (touchRef.current.active && !touchRef.current.swipeConsumed) {
          triggerNitro();
        }
      }, 280),
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (statusRef.current !== 'playing') return;
    if (!touchRef.current.active || touchRef.current.swipeConsumed) return;
    const t = e.touches[0];
    if (!t) return;

    const dx = t.clientX - touchRef.current.startX;
    const dy = t.clientY - touchRef.current.startY;

    if (Math.abs(dx) >= 28 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      clearHoldTimer();
      shiftPlayerLane(dx > 0 ? 1 : -1);
      touchRef.current.swipeConsumed = true;
    }
  };

  const handleTouchEnd = () => {
    clearHoldTimer();
    touchRef.current.active = false;
    touchRef.current.swipeConsumed = false;
  };

  const nitroReady = hud.nitro >= 100 && !hud.nitroActive;
  const activeCfg = getLevelConfig(currentLevel);
  const selectedCar = CAR_ROSTER[selectedCarIdx] || CAR_ROSTER[0];
  const unlockedCarCount = CAR_ROSTER.filter(
    (c) => c.unlockLevel <= maxUnlockedLevel
  ).length;
  const isPlaying = status === 'playing';

  return (
    <div className="bg-white dark:bg-neutral-950 min-h-screen text-neutral-900 dark:text-neutral-100 transition-colors duration-200">
      {/* Header Banner matching Kits / Store / Admin page style */}
      <div className="pt-20 md:pt-24 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 md:pt-14 md:pb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-900 dark:bg-neutral-800 text-white text-[10px] font-mono font-bold uppercase tracking-widest mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            <span>LCPWORKS.COM ARCADE</span>
          </div>
          <div className="flex items-center gap-3 mb-2">
            <Flag className="w-7 h-7 text-neutral-900 dark:text-white" />
            <h1 className="text-4xl md:text-5xl font-bold text-neutral-900 dark:text-white tracking-tight">
              Eliminator Run
            </h1>
          </div>
          <p className="text-neutral-500 dark:text-neutral-400">
            20 levels · Survive the zone to unlock real brick prizes
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Game Stage */}
          <div className="lg:col-span-7 flex flex-col">
            {/* Outer Shake Frame (physically jolts on Nitro launch & Elimination!) */}
            <div ref={stageFrameRef} className="will-change-transform">
              {/* Canvas Wrapper */}
              <div
                ref={containerRef}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onTouchCancel={handleTouchEnd}
                className={`relative w-full h-[540px] sm:h-[660px] rounded-2xl overflow-hidden border bg-[#090a0e] shadow-2xl select-none ${
                  theme === 'dark' ? 'border-neutral-800' : 'border-neutral-300'
                } ${status === 'playing' ? 'touch-none' : ''}`}
              >
                <canvas ref={canvasRef} className="w-full h-full block" />

                {/* CLEAN OPAQUE PADDOCK GARAGE OVERLAY */}
                {status === 'idle' && (
                  <div className="absolute inset-0 bg-white dark:bg-[#0d0e11] flex flex-col justify-between p-4 sm:p-6">
                    {/* Top Bar: Active Telemetry Header + Segmented Tabs */}
                    <div className="w-full max-w-xl mx-auto shrink-0 space-y-3">
                      <div className="flex items-center justify-between gap-3 rounded-2xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-4 py-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span className="text-[10px] font-mono font-extrabold uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
                              LV. {String(activeCfg.level).padStart(2, '0')} · {activeCfg.shortTag}
                            </span>
                          </div>
                          <p className="text-base sm:text-lg font-black uppercase tracking-tight text-neutral-900 dark:text-white truncate">
                            {activeCfg.label}
                          </p>
                          <p className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
                            ELIM {activeCfg.elimInterval}s · SPD {activeCfg.scrollSpeed} · NITRO {activeCfg.nitroDuration}s
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setGarageTab('cars')}
                          className="shrink-0 inline-flex items-center gap-2.5 pl-2.5 pr-3.5 py-2 rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 transition-all"
                        >
                          <img
                            src={`${GITHUB_STICKER_BASE_URL}/${selectedCar.file}`}
                            alt={selectedCar.name}
                            className="w-12 h-8 object-contain"
                          />
                          <div className="text-left">
                            <p className="text-[11px] font-black uppercase tracking-wider text-neutral-900 dark:text-white leading-tight">
                              {selectedCar.name}
                            </p>
                            <p className="text-[9px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 leading-tight">
                              {selectedCar.tier}
                            </p>
                          </div>
                        </button>
                      </div>

                      {/* Segmented Pill Switcher */}
                      <div className="grid grid-cols-2 p-1 rounded-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                        <button
                          type="button"
                          onClick={() => setGarageTab('levels')}
                          className={`py-2 px-3 rounded-full text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                            garageTab === 'levels'
                              ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 shadow-sm'
                              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                          }`}
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>Levels ({maxUnlockedLevel}/{TOTAL_LEVELS})</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setGarageTab('cars')}
                          className={`py-2 px-3 rounded-full text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                            garageTab === 'cars'
                              ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 shadow-sm'
                              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                          }`}
                        >
                          <CarFront className="w-3.5 h-3.5" />
                          <span>Garage ({unlockedCarCount}/20)</span>
                        </button>
                      </div>
                    </div>

                    {/* Middle Scrollable Panel */}
                    <div
                      data-lenis-prevent
                      onWheel={(e) => e.stopPropagation()}
                      onTouchMove={(e) => e.stopPropagation()}
                      className="flex-1 min-h-0 w-full max-w-xl mx-auto my-3 overflow-y-auto overscroll-contain touch-pan-y scrollbar-hide"
                      style={{ WebkitOverflowScrolling: 'touch' }}
                    >
                      {garageTab === 'levels' ? (
                        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5 pb-1">
                          {Array.from({ length: TOTAL_LEVELS }, (_, idx) => {
                            const lv = idx + 1;
                            const cfg = getLevelConfig(lv);
                            const unlocked = lv <= maxUnlockedLevel;
                            const cleared = Boolean(user) && lv <= paddockWins;
                            const isSelected = currentLevel === lv;
                            const isMilestone = lv === 10 || lv === 15 || lv === 20;

                            return (
                              <button
                                key={lv}
                                type="button"
                                disabled={!unlocked}
                                onClick={() => setCurrentLevel(lv)}
                                className={`group relative p-2.5 rounded-2xl border flex flex-col items-center justify-between gap-1.5 text-center transition-all ${
                                  isSelected
                                    ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 border-neutral-900 dark:border-white shadow-md -translate-y-0.5'
                                    : unlocked
                                    ? 'bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 hover:-translate-y-0.5'
                                    : 'bg-neutral-100/60 dark:bg-neutral-900/35 text-neutral-400 dark:text-neutral-600 border-neutral-200/60 dark:border-neutral-800/40 cursor-not-allowed'
                                }`}
                              >
                                <div className="flex items-center justify-center gap-1">
                                  {!unlocked ? (
                                    <Lock className="w-3 h-3 opacity-70" />
                                  ) : cleared ? (
                                    <CheckCircle2
                                      className={`w-3.5 h-3.5 ${
                                        isSelected
                                          ? 'text-emerald-400 dark:text-emerald-600'
                                          : 'text-emerald-500'
                                      }`}
                                    />
                                  ) : isMilestone ? (
                                    <Gift className="w-3.5 h-3.5 text-amber-500" />
                                  ) : null}
                                  <span className="text-xs sm:text-sm font-mono font-black tracking-tight tabular-nums">
                                    LV {lv}
                                  </span>
                                </div>

                                <span
                                  className={`text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-md w-full truncate ${
                                    isSelected
                                      ? 'bg-white/15 dark:bg-black/10 text-white dark:text-neutral-900'
                                      : isMilestone
                                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                      : 'bg-neutral-200/70 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                                  }`}
                                >
                                  {cfg.shortTag}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pb-1">
                          {CAR_ROSTER.map((car, idx) => {
                            const carUnlocked = car.unlockLevel <= maxUnlockedLevel;
                            const isSelected = selectedCarIdx === idx;
                            return (
                              <button
                                key={car.id}
                                type="button"
                                disabled={!carUnlocked}
                                onClick={() => setSelectedCarIdx(idx)}
                                className={`group p-3 rounded-2xl border flex flex-col justify-between gap-2 text-left transition-all ${
                                  isSelected
                                    ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 border-neutral-900 dark:border-white shadow-md'
                                    : carUnlocked
                                    ? 'bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-white border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 hover:-translate-y-0.5'
                                    : 'bg-neutral-100/60 dark:bg-neutral-900/35 text-neutral-400 dark:text-neutral-600 border-neutral-200/60 dark:border-neutral-800/40 cursor-not-allowed'
                                }`}
                              >
                                <div className="flex items-center justify-between w-full gap-1">
                                  <span className="text-xs font-black uppercase tracking-wider">
                                    {car.name}
                                  </span>
                                  <span
                                    className={`text-[8px] font-extrabold uppercase tracking-widest px-1.5 py-0.5 rounded-full ${
                                      isSelected
                                        ? 'bg-white/15 dark:bg-black/10 text-white dark:text-neutral-900'
                                        : 'bg-neutral-200/70 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                                    }`}
                                  >
                                    {car.tier}
                                  </span>
                                </div>

                                <div className="relative w-full h-24 sm:h-28 flex items-center justify-center">
                                  <img
                                    src={`${GITHUB_STICKER_BASE_URL}/${car.file}`}
                                    alt={car.name}
                                    className={`w-full h-full object-contain pointer-events-none transition-transform duration-200 ${
                                      isSelected ? 'scale-105' : 'group-hover:scale-105'
                                    } ${!carUnlocked ? 'opacity-25 grayscale' : ''}`}
                                    loading="lazy"
                                  />
                                </div>

                                {carUnlocked ? (
                                  <div className="space-y-1 w-full">
                                    <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider opacity-80">
                                      <span className="inline-flex items-center gap-1">
                                        <Gauge className="w-3 h-3" />
                                        Pace
                                      </span>
                                      <span className="tabular-nums">{car.paceRating}</span>
                                    </div>
                                    <div
                                      className={`w-full h-1.5 rounded-full overflow-hidden ${
                                        isSelected
                                          ? 'bg-white/20 dark:bg-black/15'
                                          : 'bg-neutral-200 dark:bg-neutral-800'
                                      }`}
                                    >
                                      <div
                                        className={`h-full rounded-full ${
                                          isSelected
                                            ? 'bg-white dark:bg-neutral-950'
                                            : 'bg-neutral-900 dark:bg-white'
                                        }`}
                                        style={{ width: `${car.paceRating}%` }}
                                      />
                                    </div>
                                  </div>
                                ) : (
                                  <div className="w-full py-1 rounded-lg bg-neutral-200/70 dark:bg-neutral-800 flex items-center justify-center gap-1 text-[9px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                                    <Lock className="w-2.5 h-2.5" />
                                    <span>Clear LV {car.unlockLevel}</span>
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Bottom Primary CTA */}
                    <div className="w-full max-w-xl mx-auto shrink-0 pt-1">
                      <button
                        type="button"
                        onClick={() => startRace(currentLevel)}
                        className="w-full py-3.5 px-6 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs sm:text-sm font-black uppercase tracking-wider hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all hover:scale-[1.01] active:scale-[0.99] shadow-lg"
                      >
                        Start Level {currentLevel} · {selectedCar.name}
                      </button>
                    </div>
                  </div>
                )}

                {/* Win Overlay */}
                {status === 'won' && (
                  <div className="absolute inset-0 bg-[#090a0e]/95 backdrop-blur-md flex flex-col items-center justify-center p-5 sm:p-6 text-center text-white">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center mb-3 sm:mb-4 border border-green-500/40">
                      <Trophy className="w-6 h-6 sm:w-7 sm:h-7" />
                    </div>
                    <p className="text-xs font-mono font-bold uppercase tracking-widest text-green-400 mb-1">
                      LV. {String(currentLevel).padStart(2, '0')} CLEARED · {user ? `${paddockWins}/${TOTAL_LEVELS} LEVELS` : 'GUEST RUN'}
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white mb-2">
                      Victory
                    </h2>
                    <p className="text-xs sm:text-sm text-neutral-300 max-w-sm mb-5 sm:mb-6">
                      {!user ? (
                        <>
                          Great drive! Sign in or register to save your progress across all 20 levels and earn Polybag gifts +{' '}
                          <span className="font-mono font-bold text-white">
                            {paddockPromoCode}
                          </span>{' '}
                          (10% off).
                        </>
                      ) : paddockDiscountUnlocked ? (
                        <>
                          All 20 levels conquered! Use{' '}
                          <span className="font-mono font-bold text-white">
                            {paddockPromoCode}
                          </span>{' '}
                          for 10% off + 2× free random Polybags included with your next purchase.
                        </>
                      ) : paddockDoublePolybagUnlocked ? (
                        <>
                          2× free random Polybag gifts with your next purchase are unlocked! Clear Level 20 to unlock{' '}
                          <span className="font-mono font-bold text-white">
                            {paddockPromoCode}
                          </span>{' '}
                          (10% off).
                        </>
                      ) : paddockPolybagUnlocked ? (
                        <>
                          1× free random Polybag gift with your next purchase is unlocked! Clear Level 15 for 2× Polybags, and Level 20 for 10% off.
                        </>
                      ) : (
                        <>
                          New cars unlocked! Clear Level 10 for 1× Polybag w/ purchase, Level 15 for 2× Polybags w/ purchase, and Level 20 for 10% off.
                        </>
                      )}
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                      {user && currentLevel < TOTAL_LEVELS ? (
                        <button
                          type="button"
                          onClick={() => startRace(currentLevel + 1)}
                          className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-full bg-white text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-neutral-200 transition-colors"
                        >
                          <span>Next: Level {currentLevel + 1}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startRace(currentLevel)}
                          className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-full bg-white text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-neutral-200 transition-colors"
                        >
                          <RotateCcw className="w-4 h-4" />
                          Play Again
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={returnToGarage}
                        className="inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-full bg-neutral-900 border border-neutral-700 text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        Garage
                      </button>

                      {!user && (
                        <button
                          type="button"
                          onClick={() => setAuthModalOpen(true)}
                          className="inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-full bg-green-500 text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-green-400 transition-colors"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Register / Sign In
                        </button>
                      )}

                      {(paddockPolybagUnlocked || paddockDiscountUnlocked) && (
                        <button
                          type="button"
                          onClick={openCart}
                          className="inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-full bg-green-500 text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-green-400 transition-colors"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          Open Cart
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Eliminated Overlay */}
                {status === 'eliminated' && (
                  <div className="absolute inset-0 bg-[#090a0e]/92 backdrop-blur-md flex flex-col items-center justify-center p-5 sm:p-6 text-center text-white">
                    <p className="text-xs font-mono font-bold uppercase tracking-widest text-red-500 mb-1">
                      LV. {String(currentLevel).padStart(2, '0')} · ELIMINATED
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white mb-2">
                      Caught By The Zone
                    </h2>
                    <p className="text-xs sm:text-sm text-neutral-400 max-w-xs mb-5 sm:mb-6">
                      Draft behind rivals to charge Nitro, or fire Nitro / hit Boost Pads to recover from black bombs.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                      <button
                        type="button"
                        onClick={() => startRace(currentLevel)}
                        className="inline-flex items-center gap-2 px-6 sm:px-7 py-3 rounded-full bg-white text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-neutral-200 transition-colors"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Try Again
                      </button>
                      <button
                        type="button"
                        onClick={returnToGarage}
                        className="inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-full bg-neutral-900 border border-neutral-700 text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        Garage
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Active Gameplay Touch / Controls Bar */}
            {isPlaying && (
              <div className="mt-2.5 sm:mt-3 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => shiftPlayerLane(-1)}
                  className="py-3 sm:py-3.5 rounded-xl bg-neutral-100 dark:bg-[#11131a] border border-neutral-200 dark:border-neutral-800 flex items-center justify-center gap-1 text-xs font-mono font-bold uppercase tracking-wider text-neutral-900 dark:text-white active:scale-95 transition-all"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Left
                </button>

                <button
                  type="button"
                  onClick={triggerNitro}
                  disabled={!nitroReady}
                  className={`py-3 sm:py-3.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-mono font-black uppercase tracking-wider active:scale-95 transition-all ${
                    hud.nitroActive
                      ? 'bg-yellow-500 text-neutral-950 shadow-lg shadow-yellow-500/30'
                      : nitroReady
                      ? 'bg-yellow-400 text-neutral-950 shadow-lg shadow-yellow-400/35 animate-pulse'
                      : 'bg-neutral-100 dark:bg-[#11131a] border border-neutral-200 dark:border-neutral-800 text-neutral-400'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  {hud.nitroActive
                    ? 'Overdrive'
                    : nitroReady
                    ? 'Fire Nitro'
                    : `Nitro ${hud.nitro}%`}
                </button>

                <button
                  type="button"
                  onClick={() => shiftPlayerLane(1)}
                  className="py-3 sm:py-3.5 rounded-xl bg-neutral-100 dark:bg-[#11131a] border border-neutral-200 dark:border-neutral-800 flex items-center justify-center gap-1 text-xs font-mono font-bold uppercase tracking-wider text-neutral-900 dark:text-white active:scale-95 transition-all"
                >
                  Right
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Right Info, Promo Prize Ladder & Visual Mechanics Guide Column */}
          <div className="lg:col-span-5 space-y-4">
            {/* ELIMINATION PRIZE LADDER */}
            <div className="rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 sm:p-5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-neutral-500">
                  Elimination Prize Ladder
                </span>
                <span className="text-xs font-mono font-bold tabular-nums text-neutral-900 dark:text-white">
                  {user ? `${paddockWins}/${TOTAL_LEVELS} Cleared` : 'Guest Mode'}
                </span>
              </div>
              <h3 className="text-lg font-black uppercase tracking-tight text-neutral-900 dark:text-white mb-3">
                Unlock Real Rewards
              </h3>

              <div className="w-full h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden mb-4">
                <div
                  className="h-full bg-green-500 transition-all duration-300"
                  style={{
                    width: `${
                      user ? Math.min(100, (paddockWins / TOTAL_LEVELS) * 100) : 0
                    }%`,
                  }}
                />
              </div>

              {/* Prize Ladder Tier Cards */}
              <div className="space-y-2.5">
                {/* Tier 1: Level 10 */}
                <div className="rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex items-stretch">
                  <div className="w-20 shrink-0 bg-blue-500/15 dark:bg-blue-500/25 border-r border-neutral-200 dark:border-neutral-800 flex flex-col items-center justify-center py-2.5 px-2 text-center">
                    <span className="text-[8px] font-mono font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      Clear
                    </span>
                    <span className="text-sm font-mono font-black text-neutral-900 dark:text-white leading-tight">
                      LV. 10
                    </span>
                  </div>
                  <div className="flex-1 px-3 py-2.5 flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-black uppercase tracking-tight text-neutral-900 dark:text-white flex items-center gap-1.5">
                        <Gift className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <span className="truncate">1× Free Polybag</span>
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                        With your next purchase
                      </p>
                    </div>
                    {paddockPolybagUnlocked ? (
                      <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                    ) : (
                      <span className="text-[11px] font-mono font-bold tabular-nums text-neutral-400 shrink-0">
                        {user ? `${Math.min(paddockWins, 10)}/10` : '0/10'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Tier 2: Level 15 */}
                <div className="rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex items-stretch">
                  <div className="w-20 shrink-0 bg-yellow-500/20 dark:bg-yellow-500/25 border-r border-neutral-200 dark:border-neutral-800 flex flex-col items-center justify-center py-2.5 px-2 text-center">
                    <span className="text-[8px] font-mono font-bold uppercase tracking-wider text-yellow-700 dark:text-yellow-400">
                      Clear
                    </span>
                    <span className="text-sm font-mono font-black text-neutral-900 dark:text-white leading-tight">
                      LV. 15
                    </span>
                  </div>
                  <div className="flex-1 px-3 py-2.5 flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-black uppercase tracking-tight text-neutral-900 dark:text-white flex items-center gap-1.5">
                        <Gift className="w-3.5 h-3.5 text-yellow-500 shrink-0" />
                        <span className="truncate">2× Free Polybags</span>
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                        With your next purchase
                      </p>
                    </div>
                    {paddockDoublePolybagUnlocked ? (
                      <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                    ) : (
                      <span className="text-[11px] font-mono font-bold tabular-nums text-neutral-400 shrink-0">
                        {user ? `${Math.min(paddockWins, 15)}/15` : '0/15'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Tier 3: Level 20 */}
                <div className="rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex items-stretch">
                  <div className="w-20 shrink-0 bg-red-500/15 dark:bg-red-500/25 border-r border-neutral-200 dark:border-neutral-800 flex flex-col items-center justify-center py-2.5 px-2 text-center">
                    <span className="text-[8px] font-mono font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                      Clear
                    </span>
                    <span className="text-sm font-mono font-black text-neutral-900 dark:text-white leading-tight">
                      LV. 20
                    </span>
                  </div>
                  <div className="flex-1 px-3 py-2.5 flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-black uppercase tracking-tight text-neutral-900 dark:text-white">
                        10% Off Checkout
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                        Promo Code:{' '}
                        <span className="font-mono font-bold text-neutral-900 dark:text-white">
                          {paddockPromoCode}
                        </span>
                      </p>
                    </div>
                    {paddockDiscountUnlocked ? (
                      <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                    ) : (
                      <span className="text-[11px] font-mono font-bold tabular-nums text-neutral-400 shrink-0">
                        {user ? `${Math.min(paddockWins, 20)}/20` : '0/20'}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Garage Unlocks Row */}
              <div className="flex items-center justify-between gap-2 mt-3.5 pt-3.5 border-t border-neutral-200 dark:border-neutral-800">
                <div>
                  <p className="text-xs font-bold text-neutral-900 dark:text-white">
                    Garage Unlocks · {unlockedCarCount}/20 Cars
                  </p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Higher car numbers offer slightly stronger pace & Nitro efficiency.
                  </p>
                </div>
                <span className="text-[11px] font-mono font-bold tabular-nums text-neutral-400 shrink-0">
                  {unlockedCarCount}/20
                </span>
              </div>

              {!user && (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="mt-4 w-full py-2.5 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
                >
                  Register / Sign In To Save Progress
                </button>
              )}

              <div className="mt-4 pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                <Link
                  to="/store"
                  className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white hover:underline"
                >
                  Browse Kits →
                </Link>
                {(paddockPolybagUnlocked || paddockDiscountUnlocked) && (
                  <button
                    type="button"
                    onClick={openCart}
                    className="text-xs font-bold uppercase tracking-wider text-green-600 dark:text-green-400 hover:underline"
                  >
                    View in Cart
                  </button>
                )}
              </div>
            </div>

            {/* HOW TO PLAY + TRACK MECHANICS WITH VISUAL ICONS */}
            <div className="rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 sm:p-5 space-y-4">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500">
                How To Play & Track Mechanics
              </h3>

              {/* Controls Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-3">
                  <p className="font-bold text-neutral-900 dark:text-white mb-1">
                    Desktop Controls
                  </p>
                  <p className="text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    <kbd className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 font-mono text-[10px]">
                      ←
                    </kbd>{' '}
                    <kbd className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 font-mono text-[10px]">
                      →
                    </kbd>{' '}
                    or{' '}
                    <kbd className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 font-mono text-[10px]">
                      A
                    </kbd>
                    /
                    <kbd className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 font-mono text-[10px]">
                      D
                    </kbd>{' '}
                    to steer ·{' '}
                    <kbd className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 font-mono text-[10px]">
                      Space
                    </kbd>{' '}
                    for Nitro.
                  </p>
                </div>

                <div className="rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-3">
                  <p className="font-bold text-neutral-900 dark:text-white mb-1">
                    Mobile Controls
                  </p>
                  <p className="text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    Swipe left / right (1 lane per swipe) ·{' '}
                    <strong>Long-hold</strong> track at 100% to fire Nitro.
                  </p>
                </div>
              </div>

              {/* Visual Track Items & Mechanics Grid */}
              <div className="space-y-2 pt-1">
                {/* 1. Slipstream Drafting */}
                <div className="flex items-center gap-3 rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-2.5">
                  <div className="w-10 h-10 rounded-lg bg-sky-500/10 border border-sky-500/25 flex items-center justify-center shrink-0">
                    <Wind className="w-5 h-5 text-sky-500" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-neutral-900 dark:text-white">
                        Slipstream Drafting
                      </p>
                      <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-500">
                        All Levels
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      Tuck closely behind a rival car to charge your Nitro bar and pull forward.
                    </p>
                  </div>
                </div>

                {/* 2. Blue N2O Canister */}
                <div className="flex items-center gap-3 rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-2.5">
                  <div className="w-10 h-10 rounded-lg bg-sky-500/10 border border-sky-500/25 flex items-center justify-center shrink-0">
                    <CanisterLegendSvg isGold={false} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-neutral-900 dark:text-white">
                        Blue N2O Canister
                      </p>
                      <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-400">
                        LV 6+
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      Grants <strong>+40% Nitro</strong> instantly, surges forward, and clears bomb slowdowns.
                    </p>
                  </div>
                </div>

                {/* 3. Gold 2X N2O Canister */}
                <div className="flex items-center gap-3 rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-2.5">
                  <div className="w-10 h-10 rounded-lg bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center shrink-0">
                    <CanisterLegendSvg isGold={true} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-neutral-900 dark:text-white">
                        Gold 2X N2O Canister
                      </p>
                      <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-yellow-500/15 text-yellow-700 dark:text-yellow-400">
                        LV 13+
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      Spawns between bombs, granting <strong>+85% Nitro</strong> and a strong forward burst.
                    </p>
                  </div>
                </div>

                {/* 4. Boost Pad Strip */}
                <div className="flex items-center gap-3 rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-2.5">
                  <div className="w-10 h-10 rounded-lg bg-green-500/10 border border-green-500/25 flex items-center justify-center shrink-0">
                    <BoostPadLegendSvg />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-neutral-900 dark:text-white">
                        Floor Boost Pad
                      </p>
                      <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-green-500/15 text-green-600 dark:text-green-400">
                        LV 11+
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      Drive over glowing chevrons for a <strong>0.55s speed surge</strong> without spending Nitro.
                    </p>
                  </div>
                </div>

                {/* 5. Classic Black Bomb */}
                <div className="flex items-center gap-3 rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-2.5">
                  <div className="w-10 h-10 rounded-lg bg-red-500/10 border border-red-500/25 flex items-center justify-center shrink-0">
                    <BombLegendSvg />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-neutral-900 dark:text-white">
                        Black Bomb Hazard
                      </p>
                      <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-red-500/15 text-red-600 dark:text-red-400">
                        LV 10+
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      Slows any car (player or rival) for <strong>1.05s</strong>. Fire Nitro or hit a Boost Pad to recover!
                    </p>
                  </div>
                </div>

                {/* 6. Dynamic 3-Lane Squeeze */}
                <div className="flex items-center gap-3 rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-2.5">
                  <div className="w-10 h-10 rounded-lg bg-yellow-500/10 border border-yellow-500/25 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5 text-yellow-500" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-neutral-900 dark:text-white">
                        3-Lane Track Squeeze
                      </p>
                      <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-yellow-500/15 text-yellow-700 dark:text-yellow-400">
                        LV 15+
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      After a 2s warning, both yellow/black hazard walls close in smoothly, squeezing racers into 3 lanes.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* GUEST POST-GAME POPUP MODAL */}
      {guestPopupOpen && !user && (
        <div
          className="fixed inset-0 z-[80] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setGuestPopupOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 p-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setGuestPopupOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
              aria-label="Close popup"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-full bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center mb-4">
              <Gift className="w-6 h-6 text-neutral-900 dark:text-white" />
            </div>

            <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-green-600 dark:text-green-400 mb-1">
              Eliminator Run Rewards
            </p>
            <h3 className="text-2xl font-black uppercase tracking-tight text-neutral-900 dark:text-white mb-2">
              Save Your Wins & Earn Gifts
            </h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed mb-4">
              Register or sign in to save your level progress across devices, unlock all 20 cars & 20 levels, and claim rewards with your next purchase:
            </p>

            <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-3.5 space-y-2 mb-6 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-neutral-900 dark:text-white">
                  Clear Level 10
                </span>
                <span className="font-bold text-green-600 dark:text-green-400">
                  1× Polybag w/ Next Purchase
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-neutral-200 dark:border-neutral-800">
                <span className="font-bold text-neutral-900 dark:text-white">
                  Clear Level 15
                </span>
                <span className="font-bold text-green-600 dark:text-green-400">
                  2× Polybags w/ Next Purchase
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-neutral-200 dark:border-neutral-800">
                <span className="font-bold text-neutral-900 dark:text-white">
                  Clear Level 20
                </span>
                <span className="font-mono font-bold text-green-600 dark:text-green-400">
                  10% OFF ({paddockPromoCode})
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setGuestPopupOpen(false);
                  setAuthModalOpen(true);
                }}
                className="w-full py-3.5 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                Register / Sign In
              </button>
              <button
                type="button"
                onClick={() => setGuestPopupOpen(false)}
                className="w-full py-3 rounded-full bg-neutral-100 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 text-xs font-bold uppercase tracking-wider hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                Continue as Guest
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXISTING SITE AUTH MODAL */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
