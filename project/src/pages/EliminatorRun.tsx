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
  Shield,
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

const TOTAL_LEVELS = 30;
const GUEST_MAX_GAMES = 5;
const GUEST_MAX_LEVEL = 5;
const GUEST_PLAYS_STORAGE_KEY = 'eliminator_run_guest_plays_v1';
const GUEST_WINS_STORAGE_KEY = 'eliminator_run_guest_wins_v1';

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
   30-LEVEL DIFFICULTY & MECHANICS CURVE
   - Level 10: 1x Random Polybag Gift (w/ next purchase)
   - Level 15: 2x Random Polybag Gifts (w/ next purchase)
   - Level 20: 10% Off (GAME10 / paddockPromoCode)
   - Level 21-23: 5 lanes, 7 racers (player + 6 AI), 1-lane squeeze (5 -> 4)
   - Level 24-26: Dual squeeze (5 -> 3) + EMP Pulse (shield lane or draft)
   - Level 27-30: Dual squeeze (5 -> 3) + EMP Pulse + Final 3 Frenzy
   ========================================================= */

type SqueezeMode = 'none' | 'single' | 'dual';

interface LevelConfig {
  level: number;
  label: string;
  shortTag: string;
  lanes: number;
  aiCount: number;
  squeezeMode: SqueezeMode;
  hasEmpPulse: boolean;
  empInterval: number;
  hasFinal3Frenzy: boolean;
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
    '5-Lane Grid',
    '7-Car Pack',
    'Quad Squeeze',
    'EMP Storm',
    'Pulse Grid',
    'EMP Overload',
    'Final 3 Surge',
    'Apex Frenzy',
    'Hyper Blitz',
    'Legend Run',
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
    '5-LANE 5→4',
    '7-CAR 5→4',
    'TIGHT 5→4',
    'EMP 5→3',
    'EMP + PAD',
    'FAST EMP',
    'FINAL 3',
    'F3 + GOLD',
    'F3 + EMP',
    'FINAL 30',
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
      lanes: 4,
      aiCount: 5,
      squeezeMode: 'none',
      hasEmpPulse: false,
      empInterval: 99,
      hasFinal3Frenzy: false,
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
    };
  }

  if (lv <= 20) {
    const u = (lv - 10) / 10;
    return {
      level: lv,
      label,
      shortTag,
      lanes: 4,
      aiCount: 5,
      squeezeMode: lv >= 15 ? 'single' : 'none',
      hasEmpPulse: false,
      empInterval: 99,
      hasFinal3Frenzy: false,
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
    };
  }

  // Levels 21 - 30: No bombs; 5 lanes, 6 AI (7 racers total); progressive squeeze, EMP, and Final 3 Frenzy
  const k = (lv - 21) / 9; // 0.0 (LV 21) -> 1.0 (LV 30)
  const hasEmp = lv >= 24;
  const hasF3 = lv >= 27;

  return {
    level: lv,
    label,
    shortTag,
    lanes: 5,
    aiCount: 6,
    squeezeMode: lv >= 24 ? 'dual' : 'single',
    hasEmpPulse: hasEmp,
    empInterval: lv <= 24 ? 7.2 : lv <= 26 ? 6.2 : Number((5.8 - ((lv - 27) / 3) * 0.8).toFixed(1)),
    hasFinal3Frenzy: hasF3,
    elimInterval: Number((4.8 - k * 1.1).toFixed(1)),
    scrollSpeed: Math.round(740 + k * 110),
    draftChargeRate: Math.round(46 - k * 7),
    nitroDuration: Number((1.45 - k * 0.25).toFixed(2)),
    playerStartY: Number((0.71 + k * 0.04).toFixed(3)),
    baseDrag: 0.036 + k * 0.01,
    aiWeaveMin: Number((0.52 - k * 0.18).toFixed(2)),
    aiWeaveChance: Number((0.82 + k * 0.14).toFixed(2)),
    aiForwardShift: Number((0.18 + k * 0.04).toFixed(3)),
    aiSurgeStrength: Number((0.68 + k * 0.18).toFixed(2)),
    laneNitroSpawn: true,
    aiCanNitro: true,
    hasBombs: false, // Explicitly removed in LV 21-30
    hasBoostPads: true,
    hasGoldNitro: lv >= 25,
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
  isFrenzyDrop?: boolean;
  collected: boolean;
}

interface BoostPad {
  id: number;
  lane: number;
  y: number;
  triggeredBy: Set<string>;
}

interface SpikyBomb {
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

interface TargetBurst {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  color: string;
  hasCrosshair: boolean;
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
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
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
        fill="#dc2626"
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
        fill={isGold ? '#facc15' : '#38bdf8'}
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
    <svg viewBox="0 0 40 40" className="w-7 h-7 shrink-0" fill="none">
      <path
        d="M20 3L23.5 11.5L32 8L28.5 16.5L37 20L28.5 23.5L32 32L23.5 28.5L20 37L16.5 28.5L8 32L11.5 23.5L3 20L11.5 16.5L8 8L16.5 11.5Z"
        fill="#ea580c"
        stroke="#ef4444"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="20" r="8.5" fill="#18181b" stroke="#f97316" strokeWidth="1.8" />
      <circle cx="20" cy="20" r="3.6" fill="#facc15" />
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
        fill="#1c2430"
        stroke="#22c55e"
        strokeWidth="1.8"
      />
      <path
        d="M12 16L18 10L24 16"
        stroke="#34d399"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 24L18 18L24 24"
        stroke="#34d399"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 32L18 26L24 32"
        stroke="#facc15"
        strokeWidth="2.6"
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
   VIDEO-EXACT N2O CANISTER (CYAN & GOLD)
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

  const haloR = isGold ? 32 : 26;
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, haloR);
  if (isGold) {
    glow.addColorStop(0, `rgba(250, 204, 21, ${0.6 * pulse})`);
    glow.addColorStop(1, 'rgba(234, 179, 8, 0)');
  } else {
    glow.addColorStop(0, `rgba(56, 189, 248, ${0.52 * pulse})`);
    glow.addColorStop(1, 'rgba(14, 165, 233, 0)');
  }
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, haloR, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(-0.14);
  if (isGold) {
    ctx.scale(1.1, 1.1);
  }

  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-5.5, -20.5, 11, 5, 1.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isGold ? '#fef08a' : '#e2e8f0';
  ctx.beginPath();
  ctx.roundRect(-4, -15.5, 8, 4, 1);
  ctx.fill();
  ctx.stroke();

  const bodyGrad = ctx.createLinearGradient(-11, 0, 11, 0);
  if (isGold) {
    bodyGrad.addColorStop(0, '#b45309');
    bodyGrad.addColorStop(0.35, '#fef08a');
    bodyGrad.addColorStop(0.7, '#f59e0b');
    bodyGrad.addColorStop(1, '#92400e');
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
  ctx.fillText('N2O', 0, 2);

  if (isGold) {
    ctx.fillStyle = '#09090b';
    ctx.font = '900 6px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('2X', 0, 10.5);
  }

  ctx.restore();
}

/* =========================================================
   VIDEO-EXACT GREEN & YELLOW CHEVRON BOOST PAD
   ========================================================= */

function drawBoostPad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  laneW: number,
  time: number
) {
  const padW = Math.min(laneW * 0.6, 54);
  const padH = 68;
  const pulse = 0.78 + Math.sin(time * 0.012) * 0.22;

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(26, 36, 46, 0.92)';
  ctx.strokeStyle = `rgba(34, 197, 94, ${0.65 + pulse * 0.3})`;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-padW / 2, -padH / 2, padW, padH, 6);
  ctx.fill();
  ctx.stroke();

  const stepPhase = Math.floor((time * 0.01) % 3);
  for (let i = 0; i < 3; i++) {
    const cy = 18 - i * 18;
    const isLit = i === stepPhase;
    ctx.strokeStyle = isLit ? '#facc15' : '#34d399';
    ctx.lineWidth = isLit ? 3.5 : 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-padW * 0.28, cy + 5.5);
    ctx.lineTo(0, cy - 5);
    ctx.lineTo(padW * 0.28, cy + 5.5);
    ctx.stroke();
  }

  ctx.restore();
}

/* =========================================================
   VIDEO-EXACT SPIKY FIERY RED-ORANGE MINE BOMB (LV 1-20)
   ========================================================= */

function drawSpikyBomb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number
) {
  const rot = time * 0.0018;
  const pulse = 0.85 + Math.sin(time * 0.018) * 0.15;

  ctx.save();
  ctx.translate(x, y);

  const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 28);
  glow.addColorStop(0, `rgba(249, 115, 22, ${0.5 * pulse})`);
  glow.addColorStop(0.55, `rgba(220, 38, 38, ${0.24 * pulse})`);
  glow.addColorStop(1, 'rgba(220, 38, 38, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(rot);
  const spikes = 8;
  const outerR = 19.5 * pulse;
  const innerR = 11.5;

  const starGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, outerR);
  starGrad.addColorStop(0, '#f97316');
  starGrad.addColorStop(0.65, '#dc2626');
  starGrad.addColorStop(1, '#991b1b');

  ctx.fillStyle = starGrad;
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI * i) / spikes;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#18181b';
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = Math.floor(time / 120) % 2 === 0 ? '#fde047' : '#f97316';
  ctx.beginPath();
  ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/* =========================================================
   VIDEO-EXACT TACTICAL FLOATING PILL CALLOUT
   ========================================================= */

function drawTacticalPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  borderColor: string,
  textColor: string,
  bgColor = 'rgba(15, 18, 25, 0.94)',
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
  ctx.shadowBlur = 8;
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - bw / 2, y - bh / 2, bw, bh, 7);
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
  const bw = Math.max(40, tw + 14);
  const bh = 18;
  const top = y - bh;

  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 10;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(x - bw / 2, top, bw, bh, 999);
  ctx.fill();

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

export default function EliminatorRun() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const {
    openCart,
    paddockWins,
    paddockPolybagClaimed,
    paddockCouponClaimed,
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

  const [guestPlays, setGuestPlays] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const raw = window.localStorage.getItem(GUEST_PLAYS_STORAGE_KEY);
      const parsed = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    } catch {
      return 0;
    }
  });

  const [guestWins, setGuestWins] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const raw = window.localStorage.getItem(GUEST_WINS_STORAGE_KEY);
      const parsed = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed >= 0
        ? Math.min(GUEST_MAX_LEVEL, parsed)
        : 0;
    } catch {
      return 0;
    }
  });

  const [guestPopupOpen, setGuestPopupOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const guestPlaysRef = useRef(guestPlays);
  const guestWinsRef = useRef(guestWins);

  useEffect(() => {
    guestPlaysRef.current = guestPlays;
  }, [guestPlays]);

  useEffect(() => {
    guestWinsRef.current = guestWins;
  }, [guestWins]);

  const maxUnlockedLevel = user
    ? Math.min(TOTAL_LEVELS, paddockWins + 1)
    : Math.min(GUEST_MAX_LEVEL, guestWins + 1);

  useEffect(() => {
    if (!user) {
      const guestUnlockedLv = Math.min(GUEST_MAX_LEVEL, guestWins + 1);
      setCurrentLevel((prev) => Math.min(prev, guestUnlockedLv));
      setSelectedCarIdx((prev) =>
        (CAR_ROSTER[prev]?.unlockLevel ?? 1) <= guestUnlockedLv ? prev : 0
      );
    } else {
      setGuestPopupOpen(false);
      const unlockedLv = Math.min(TOTAL_LEVELS, paddockWins + 1);
      setCurrentLevel((prev) => Math.min(prev, unlockedLv));
      setSelectedCarIdx((prev) =>
        (CAR_ROSTER[prev]?.unlockLevel ?? 1) <= unlockedLv ? prev : 0
      );
    }
  }, [user, paddockWins, guestWins]);

  const [hud, setHud] = useState({
    rank: 1,
    aliveCount: 6,
    countdown: 8.0,
    nitro: 0,
    nitroActive: false,
    drafting: false,
    slowed: false,
    frenzy: false,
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
  const bombsRef = useRef<SpikyBomb[]>([]);
  const calloutsRef = useRef<FloatingCallout[]>([]);
  const speedLinesRef = useRef<SpeedLine[]>([]);
  const burstsRef = useRef<TargetBurst[]>([]);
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
    draftTargetY: 0,
    elapsed: 0,
    canisterId: 1,
    canisterSpawnTimer: 1.1,
    goldSpawnTimer: 5.5,
    padId: 1,
    padSpawnTimer: 2.2,
    bombId: 1,
    bombSpawnTimer: 1.4,
    slowMoTimer: 0,
    shakeTime: 0,
    shakeDuration: 0.01,
    shakeMag: 0,
    flashColor: '',
    flashAlpha: 0,
    eliminatingDelay: 0,
    bannerText: '',
    bannerTimer: 0,
    // Squeeze state:
    // squeezePhase: 0 = full lanes, 1 = squeezed
    // squeezeAnim: smooth 0 -> 1 interpolation
    // closedLeftCount / closedRightCount: target closed lanes on each side
    squeezeActive: false,
    squeezeAnim: 0,
    squeezeWarnTimer: 0,
    squeezePhaseTimer: 6.5,
    closedLeftCount: 0,
    closedRightCount: 0,
    // EMP Pulse state (LV 24-30)
    empTimer: 5.5,
    empWaveProgress: -1, // -1 = inactive, 0..1 = sweeping down from top
    empShieldLane: 1,
    empShieldActive: false,
    empShieldTimer: 0,
    // Final 3 Frenzy state (LV 27-30)
    frenzyActive: false,
    frenzyDropTimer: 3.2,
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

    const cfg = levelConfigRef.current;
    const minLane = simRef.current.squeezeActive ? simRef.current.closedLeftCount : 0;
    const maxLane =
      cfg.lanes - 1 - (simRef.current.squeezeActive ? simRef.current.closedRightCount : 0);

    const nextLane = Math.max(minLane, Math.min(maxLane, player.lane + delta));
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

    triggerCameraShake(14, 0.44, '#facc15', 0.28);
    triggerHaptic([35, 20, 55]);

    const lines: SpeedLine[] = [];
    for (let i = 0; i < 16; i++) {
      lines.push({
        xRatio: 0.04 + Math.random() * 0.92,
        y: Math.random() * 680 - 100,
        len: 55 + Math.random() * 115,
        speed: 1200 + Math.random() * 750,
        isGold: Math.random() < 0.55,
        alpha: 0.32 + Math.random() * 0.48,
      });
    }
    speedLinesRef.current = lines;
  }, [triggerCameraShake]);

  const startRace = useCallback(
    (overrideLevel?: number) => {
      const lv = overrideLevel ?? currentLevel;

      // Non-logged-in / guest users can only play up to 5 games (and up to Level 5).
      // On the 6th game or Level 6+, require login/register.
      if (!user) {
        if (guestPlays >= GUEST_MAX_GAMES || lv > GUEST_MAX_LEVEL) {
          setGuestPopupOpen(true);
          return;
        }
        const nextPlays = guestPlays + 1;
        setGuestPlays(nextPlays);
        guestPlaysRef.current = nextPlays;
        try {
          window.localStorage.setItem(GUEST_PLAYS_STORAGE_KEY, String(nextPlays));
        } catch {
          // Ignore storage errors
        }
      }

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
      const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, cfg.aiCount);
      const lineup = [playerSpec, ...shuffled];

      const shift = cfg.aiForwardShift;
      const startPlayerLane = cfg.lanes === 5 ? 2 : 1;

      const aiSlots5 = [
        { lane: 0, y: Math.max(0.22, 0.34 - shift) },
        { lane: 4, y: Math.max(0.24, 0.38 - shift) },
        { lane: 1, y: Math.max(0.27, 0.43 - shift) },
        { lane: 3, y: Math.max(0.30, 0.49 - shift) },
        { lane: 2, y: Math.max(0.33, 0.55 - shift) },
        { lane: 1, y: Math.max(0.37, 0.61 - shift) },
      ];

      const aiSlots4 = [
        { lane: 2, y: Math.max(0.24, 0.36 - shift) },
        { lane: 0, y: Math.max(0.27, 0.42 - shift) },
        { lane: 3, y: Math.max(0.30, 0.48 - shift) },
        { lane: 1, y: Math.max(0.33, 0.54 - shift) },
        { lane: 2, y: Math.max(0.37, 0.60 - shift) },
      ];

      const slots = cfg.lanes === 5 ? aiSlots5 : aiSlots4;

      racersRef.current = lineup.map((spec, idx) => {
        if (idx === 0) {
          return {
            id: spec.id,
            name: spec.name,
            isPlayer: true,
            perfRatio: spec.perfRatio,
            lane: startPlayerLane,
            x: startPlayerLane,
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

        const slot = slots[(idx - 1) % slots.length];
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
      burstsRef.current = [];
      ghostsRef.current = [];
      sparksRef.current = [];

      const initialBanner =
        cfg.squeezeMode === 'dual' && cfg.hasEmpPulse
          ? `LV. ${String(cfg.level).padStart(2, '0')} · 5→3 SQUEEZE & EMP`
          : cfg.squeezeMode === 'single'
          ? `LV. ${String(cfg.level).padStart(2, '0')} · 5→4 LANE SQUEEZE`
          : cfg.hasBombs
          ? `LV. ${String(cfg.level).padStart(2, '0')} · ${cfg.label.toUpperCase()}`
          : `LV. ${String(cfg.level).padStart(2, '0')} · ${cfg.label.toUpperCase()}`;

      simRef.current = {
        scrollDist: 0,
        elimTimer: cfg.elimInterval,
        lastWholeSec: Math.ceil(cfg.elimInterval),
        nitro: 0,
        nitroTimer: 0,
        overdriveBannerAnim: 0,
        drafting: false,
        draftTargetY: 0,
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
        bannerText: initialBanner,
        bannerTimer: 1.7,
        squeezeActive: false,
        squeezeAnim: 0,
        squeezeWarnTimer: 0,
        squeezePhaseTimer: 6.2,
        closedLeftCount: 0,
        closedRightCount: 0,
        empTimer: cfg.empInterval * 0.75,
        empWaveProgress: -1,
        empShieldLane: startPlayerLane,
        empShieldActive: false,
        empShieldTimer: 0,
        frenzyActive: false,
        frenzyDropTimer: 2.8,
      };

      statusRef.current = 'playing';
      setStatus('playing');
    },
    [currentLevel, selectedCarIdx, maxUnlockedLevel, user, guestPlays]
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

    // Computes visible road width & left/right edges after symmetric or right-side lane squeeze
    const getTrackMetrics = (
      w: number,
      h: number,
      cfg: LevelConfig,
      squeezeAnim: number,
      leftClosed: number,
      rightClosed: number
    ) => {
      const isHazardTier = cfg.level >= 12 || cfg.lanes === 5;
      const innerKerbW = Math.min(11, Math.max(8, Math.floor(w * 0.022)));
      const baseHazardW = isHazardTier
        ? Math.min(28, Math.max(15, Math.floor(w * 0.055)))
        : 0;
      const baseTrackW = Math.min(w - (innerKerbW + baseHazardW) * 2 - 4, 448);
      const baseLaneW = baseTrackW / cfg.lanes;

      const closedTotal = leftClosed + rightClosed;
      const visibleTrackW = Math.max(
        baseLaneW * 2.2,
        baseTrackW - baseLaneW * closedTotal * squeezeAnim
      );

      // Keep track centered as both walls squeeze inward symmetrically
      const trackLeft = (w - visibleTrackW) / 2;
      const trackRight = trackLeft + visibleTrackW;
      const openLanesVisual = Math.max(1, cfg.lanes - closedTotal * squeezeAnim);
      const laneW = visibleTrackW / openLanesVisual;

      return {
        trackW: visibleTrackW,
        baseTrackW,
        baseLaneW,
        trackLeft,
        trackRight,
        laneW,
        innerKerbW,
        h,
      };
    };

    // Maps a logical lane index (0 .. cfg.lanes-1) into canvas X coordinate inside the visible track
    const getLaneCenterX = (
      logicalLane: number,
      cfg: LevelConfig,
      trackLeft: number,
      laneW: number,
      squeezeAnim: number,
      leftClosed: number
    ) => {
      const effectiveLeftClosed = squeezeAnim > 0.05 ? leftClosed : 0;
      const visualIdx = logicalLane - effectiveLeftClosed;
      return trackLeft + (visualIdx + 0.5) * laneW;
    };

    const pushCallout = (
      text: string,
      x: number,
      y: number,
      borderColor: string,
      textColor: string,
      bgColor = 'rgba(15, 18, 25, 0.94)',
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

    const spawnCrosshairBurst = (
      x: number,
      y: number,
      maxRadius: number,
      color: string
    ) => {
      burstsRef.current.push(
        {
          x,
          y,
          radius: 14,
          maxRadius,
          life: 1,
          color,
          hasCrosshair: true,
        },
        {
          x,
          y,
          radius: 6,
          maxRadius: maxRadius * 0.58,
          life: 0.9,
          color,
          hasCrosshair: false,
        }
      );
    };

    const spawnEliminationEffect = (
      x: number,
      y: number,
      laneW: number,
      racer: Racer
    ) => {
      spawnCrosshairBurst(x, y, laneW * 0.95, '#ef4444');

      ghostsRef.current.push({
        x,
        y,
        vy: 290,
        roll: racer.roll * 1.6,
        life: 1,
        targetW: Math.min(laneW * 0.9, 114),
        accent: racer.accent,
        sprite: racer.sprite,
      });

      for (let i = 0; i < 20; i++) {
        const angle = (Math.PI * 2 * i) / 20 + Math.random() * 0.25;
        const speed = 85 + Math.random() * 185;
        sparksRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed + 55,
          radius: 1.8 + Math.random() * 2.2,
          life: 1,
          color: i % 2 === 0 ? '#ef4444' : '#facc15',
        });
      }
    };

    const spawnBombBlast = (x: number, y: number, laneW: number) => {
      burstsRef.current.push({
        x,
        y,
        radius: 8,
        maxRadius: laneW * 0.65,
        life: 0.78,
        color: '#f97316',
        hasCrosshair: false,
      });

      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
        const speed = 55 + Math.random() * 110;
        sparksRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 1.8 + Math.random() * 1.8,
          life: 0.72,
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
        grad.addColorStop(0.4, midColor);
        grad.addColorStop(0.8, tipColor);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(ox - width, 16);
        ctx.lineTo(ox + width, 16);
        ctx.lineTo(ox + width * 0.22, 16 + len * 0.74);
        ctx.lineTo(ox, 16 + len);
        ctx.lineTo(ox - width * 0.22, 16 + len * 0.74);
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
      const dt = sim.slowMoTimer > 0 ? rawDt * 0.4 : rawDt;
      if (sim.slowMoTimer > 0) sim.slowMoTimer = Math.max(0, sim.slowMoTimer - rawDt);
      if (sim.bannerTimer > 0) sim.bannerTimer = Math.max(0, sim.bannerTimer - rawDt);
      if (sim.flashAlpha > 0) {
        sim.flashAlpha = Math.max(0, sim.flashAlpha - rawDt * 1.45);
      }

      if (statusRef.current === 'eliminating') {
        sim.eliminatingDelay -= rawDt;
        if (sim.eliminatingDelay <= 0) {
          statusRef.current = 'eliminated';
          setStatus('eliminated');
          if (!userRef.current && guestPlaysRef.current >= GUEST_MAX_GAMES) {
            setGuestPopupOpen(true);
          }
        }
      }

      let camShakeX = 0;
      let camShakeY = 0;

      if (sim.shakeTime > 0) {
        sim.shakeTime = Math.max(0, sim.shakeTime - rawDt);
        const progress = sim.shakeTime / Math.max(0.01, sim.shakeDuration);
        const damped = sim.shakeMag * progress * progress;
        const oscX = Math.sin(now * 0.088) * 0.65 + (Math.random() - 0.5) * 0.7;
        const oscY = Math.cos(now * 0.074) * 0.65 + (Math.random() - 0.5) * 0.7;
        camShakeX = oscX * damped;
        camShakeY = oscY * damped;
        if (sim.shakeTime === 0) {
          sim.shakeMag = 0;
        }
      } else if (sim.nitroTimer > 0 && statusRef.current === 'playing') {
        camShakeX = (Math.random() - 0.5) * 2.4;
        camShakeY = (Math.random() - 0.5) * 2.4;
      }

      if (stageFrameRef.current) {
        if (Math.abs(camShakeX) > 0.1 || Math.abs(camShakeY) > 0.1) {
          stageFrameRef.current.style.transform = `translate3d(${(
            camShakeX * 0.68
          ).toFixed(1)}px, ${(camShakeY * 0.68).toFixed(1)}px, 0)`;
        } else if (stageFrameRef.current.style.transform) {
          stageFrameRef.current.style.transform = '';
        }
      }

      const targetSqueeze = sim.squeezeActive ? 1 : 0;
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
      } = getTrackMetrics(
        cw,
        ch,
        cfg,
        sim.squeezeAnim,
        sim.closedLeftCount,
        sim.closedRightCount
      );

      if (Math.abs(camShakeX) > 0.05 || Math.abs(camShakeY) > 0.05) {
        ctx.translate(camShakeX, camShakeY);
      }

      // 1. Matte Charcoal Racing Tarmac
      ctx.fillStyle = '#14161c';
      ctx.fillRect(-20, -20, cw + 40, ch + 40);

      const roadGrad = ctx.createLinearGradient(trackLeft, 0, trackRight, 0);
      roadGrad.addColorStop(0, '#1e2128');
      roadGrad.addColorStop(0.5, '#252831');
      roadGrad.addColorStop(1, '#1e2128');
      ctx.fillStyle = roadGrad;
      ctx.fillRect(trackLeft, 0, trackW, ch);

      const aliveNow = racersRef.current.filter((r) => r.alive);
      const sortedNow = [...aliveNow].sort((a, b) => a.y - b.y);
      const lastPlace = sortedNow[sortedNow.length - 1];
      const player = aliveNow.find((r) => r.isPlayer);

      // Final 3 Frenzy check (LV 27-30 when <= 3 racers remain)
      const isFinal3Now =
        cfg.hasFinal3Frenzy &&
        statusRef.current === 'playing' &&
        aliveNow.length > 1 &&
        aliveNow.length <= 3;

      if (isFinal3Now && !sim.frenzyActive) {
        sim.frenzyActive = true;
        sim.frenzyDropTimer = 1.1;
        sim.bannerText = 'FINAL 3 FRENZY · GOLD N2O INCOMING';
        sim.bannerTimer = 1.9;
        triggerCameraShake(10, 0.3, '#facc15', 0.2);
      } else if (!isFinal3Now) {
        sim.frenzyActive = false;
      }

      const baseSpeed = sim.frenzyActive ? cfg.scrollSpeed + 115 : cfg.scrollSpeed;
      const scrollSpeed = sim.nitroTimer > 0 ? baseSpeed + 280 : baseSpeed;

      if (statusRef.current === 'playing') {
        sim.elapsed += dt;
        sim.scrollDist += scrollSpeed * dt;

        if (sim.nitroTimer > 0) {
          sim.nitroTimer = Math.max(0, sim.nitroTimer - dt);
          sim.overdriveBannerAnim = Math.min(1, sim.overdriveBannerAnim + rawDt * 7.5);
        } else {
          sim.overdriveBannerAnim = Math.max(0, sim.overdriveBannerAnim - rawDt * 8);
        }

        // Lane Squeeze Logic (Single right-side squeeze for LV 15-23, Dual left+right squeeze for LV 24-30)
        if (cfg.squeezeMode !== 'none') {
          if (sim.squeezeWarnTimer > 0) {
            sim.squeezeWarnTimer -= dt;
            if (sim.squeezeWarnTimer <= 0) {
              sim.squeezeWarnTimer = 0;
              sim.squeezeActive = true;
              if (cfg.squeezeMode === 'dual') {
                sim.closedLeftCount = 1;
                sim.closedRightCount = 1;
                sim.bannerText = 'DUAL SQUEEZE · 3 LANES ACTIVE';
              } else {
                sim.closedLeftCount = 0;
                sim.closedRightCount = 1;
                sim.bannerText =
                  cfg.lanes === 5
                    ? 'LANE SQUEEZE · 4 LANES ACTIVE'
                    : '3 LANES ACTIVE · LANE 4 CLOSED';
              }
              sim.squeezePhaseTimer = 7.2;
              sim.bannerTimer = 1.4;
              triggerCameraShake(9, 0.26);

              const minAllowed = sim.closedLeftCount;
              const maxAllowed = cfg.lanes - 1 - sim.closedRightCount;
              racersRef.current.forEach((r) => {
                if (!r.alive) return;
                if (r.lane < minAllowed) {
                  r.lane = minAllowed;
                  r.roll = 0.1;
                  r.vy += 0.1;
                } else if (r.lane > maxAllowed) {
                  r.lane = maxAllowed;
                  r.roll = -0.1;
                  r.vy += 0.1;
                }
              });
            }
          } else {
            sim.squeezePhaseTimer -= dt;
            if (sim.squeezePhaseTimer <= 0) {
              if (!sim.squeezeActive) {
                sim.squeezeWarnTimer = 2.0;
                sim.bannerText =
                  cfg.squeezeMode === 'dual'
                    ? 'WARNING · BOTH SIDES CLOSING'
                    : 'WARNING · OUTER LANE CLOSING';
                sim.bannerTimer = 1.9;
              } else {
                sim.squeezeActive = false;
                sim.closedLeftCount = 0;
                sim.closedRightCount = 0;
                sim.squeezePhaseTimer = 6.8;
                sim.bannerText = `${cfg.lanes} LANES REOPENED`;
                sim.bannerTimer = 1.2;
              }
            }
          }
        }

        const minOpenLane = sim.squeezeActive ? sim.closedLeftCount : 0;
        const maxOpenLane =
          cfg.lanes - 1 - (sim.squeezeActive ? sim.closedRightCount : 0);
        const openSpan = Math.max(1, maxOpenLane - minOpenLane + 1);
        const pickOpenLane = () =>
          minOpenLane + Math.floor(Math.random() * openSpan);

        // EMP Pulse & Blue Shield Lane (LV 24-30)
        if (cfg.hasEmpPulse) {
          if (sim.empShieldActive) {
            sim.empShieldTimer -= dt;
            if (sim.empShieldTimer <= 0) {
              sim.empShieldActive = false;
            }
          }

          if (sim.empWaveProgress < 0) {
            sim.empTimer -= dt;
            // Deploy protective blue shield lane 2.1s before the purple EMP wave hits
            if (sim.empTimer <= 2.1 && !sim.empShieldActive) {
              sim.empShieldActive = true;
              sim.empShieldTimer = 2.4;
              sim.empShieldLane = pickOpenLane();
            }
            if (sim.empTimer <= 0) {
              sim.empTimer = cfg.empInterval;
              sim.empWaveProgress = 0;
              triggerCameraShake(8, 0.24, '#a855f7', 0.2);
            }
          } else {
            sim.empWaveProgress += rawDt * 1.35;
            if (player && sim.empWaveProgress >= player.y - 0.04 && sim.empWaveProgress <= player.y + 0.06) {
              if (sim.empWaveProgress < player.y + 0.02) {
                const playerLogicalLane = Math.max(
                  minOpenLane,
                  Math.min(maxOpenLane, Math.round(player.x))
                );
                const inShieldLane =
                  sim.empShieldActive && playerLogicalLane === sim.empShieldLane;
                const shielded = inShieldLane || sim.drafting;

                if (shielded) {
                  pushCallout(
                    inShieldLane ? 'EMP SHIELDED!' : 'DRAFT BLOCKED EMP!',
                    Math.min(trackRight - 66, Math.max(trackLeft + 66, trackLeft + (player.x - minOpenLane + 0.5) * laneW)),
                    player.y * ch - 68,
                    '#38bdf8',
                    '#e0f2fe',
                    'rgba(10, 28, 46, 0.94)',
                    0.95
                  );
                } else if (sim.nitro > 0) {
                  const lost = Math.min(sim.nitro, 30);
                  sim.nitro = Math.max(0, sim.nitro - 30);
                  triggerCameraShake(11, 0.28, '#a855f7', 0.28);
                  triggerHaptic([30, 20, 40]);
                  pushCallout(
                    `EMP HIT · -${lost}% NITRO`,
                    Math.min(trackRight - 70, Math.max(trackLeft + 70, trackLeft + (player.x - minOpenLane + 0.5) * laneW)),
                    player.y * ch - 68,
                    '#c084fc',
                    '#fae8ff',
                    'rgba(46, 16, 78, 0.95)',
                    1.05
                  );
                }
                // Advance past player check window
                sim.empWaveProgress = Math.max(sim.empWaveProgress, player.y + 0.07);
              }
            }
            if (sim.empWaveProgress > 1.15) {
              sim.empWaveProgress = -1;
              sim.empShieldActive = false;
            }
          }
        }

        // Final 3 Frenzy Gold N2O Supply Drops (LV 27-30 when <= 3 racers)
        if (sim.frenzyActive) {
          sim.frenzyDropTimer -= dt;
          if (sim.frenzyDropTimer <= 0) {
            sim.frenzyDropTimer = 2.6 + Math.random() * 0.7;
            const dropLane = pickOpenLane();
            canistersRef.current.push({
              id: sim.canisterId++,
              lane: dropLane,
              y: -45,
              isGold: true,
              isFrenzyDrop: true,
              collected: false,
            });
          }
        }

        if (cfg.laneNitroSpawn) {
          sim.canisterSpawnTimer -= dt;
          if (sim.canisterSpawnTimer <= 0) {
            sim.canisterSpawnTimer = 1.5 + Math.random() * 0.6;
            canistersRef.current.push({
              id: sim.canisterId++,
              lane: pickOpenLane(),
              y: -40,
              isGold: false,
              collected: false,
            });
          }
        }

        if (cfg.hasGoldNitro) {
          sim.goldSpawnTimer -= dt;
          if (sim.goldSpawnTimer <= 0) {
            sim.goldSpawnTimer = 5.6 + Math.random() * 2.2;
            const goldLane = pickOpenLane();
            canistersRef.current.push({
              id: sim.canisterId++,
              lane: goldLane,
              y: -50,
              isGold: true,
              collected: false,
            });

            if (cfg.hasBombs) {
              const adjLanes = [goldLane - 1, goldLane + 1].filter(
                (l) => l >= minOpenLane && l <= maxOpenLane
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
        }

        if (cfg.hasBoostPads) {
          sim.padSpawnTimer -= dt;
          if (sim.padSpawnTimer <= 0) {
            sim.padSpawnTimer = 2.2 + Math.random() * 1.0;
            boostPadsRef.current.push({
              id: sim.padId++,
              lane: pickOpenLane(),
              y: -55,
              triggeredBy: new Set<string>(),
            });
          }
        }

        // Bombs only spawn in LV 1-20 (removed in LV 21-30)
        if (cfg.hasBombs) {
          sim.bombSpawnTimer -= dt;
          if (sim.bombSpawnTimer <= 0) {
            sim.bombSpawnTimer = 1.45 + Math.random() * 0.75;
            const candLane = pickOpenLane();
            const overlapsObject =
              canistersRef.current.some(
                (c) => !c.collected && c.lane === candLane && c.y < 120
              ) ||
              boostPadsRef.current.some(
                (p) => p.lane === candLane && p.y < 150
              );
            const finalLane = overlapsObject
              ? minOpenLane + ((candLane - minOpenLane + 1) % openSpan)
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

        sim.drafting = false;
        sim.draftTargetY = 0;
        if (player) {
          const perf = player.perfRatio;
          for (const other of aliveNow) {
            if (other.isPlayer) continue;
            const sameLane = Math.abs(other.x - player.x) < 0.55;
            const dy = player.y - other.y;
            if (sameLane && dy > 0.05 && dy < 0.30) {
              sim.drafting = true;
              sim.draftTargetY = other.y;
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

        aliveNow.forEach((r) => {
          if (!r.sprite && spritesRef.current[r.id]) {
            r.sprite = spritesRef.current[r.id];
          }

          if (sim.squeezeActive) {
            if (r.lane < minOpenLane) r.lane = minOpenLane;
            if (r.lane > maxOpenLane) r.lane = maxOpenLane;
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
                r.vy -= (isFinal3Now ? 0.62 : 0.54) * dt;
              } else {
                r.aiNitro = Math.min(100, r.aiNitro + (isFinal3Now ? 22 : 16) * dt);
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
                    c.lane >= minOpenLane &&
                    c.lane <= maxOpenLane &&
                    c.y > 0 &&
                    c.y < r.y * ch &&
                    r.y * ch - c.y < 220
                );

              if (nearCan && Math.random() < 0.45) {
                const step = Math.sign(nearCan.lane - r.lane);
                r.lane = Math.max(minOpenLane, Math.min(maxOpenLane, r.lane + step));
                r.roll = (r.lane - r.x) * 0.055;
              } else if (Math.random() < cfg.aiWeaveChance) {
                const delta = Math.random() < 0.5 ? -1 : 1;
                r.lane = Math.max(minOpenLane, Math.min(maxOpenLane, r.lane + delta));
                r.roll = (r.lane - r.x) * 0.055;
              }
            }

            const targetY =
              r.aiBaseY +
              Math.sin(sim.elapsed * (1.0 + cfg.level * 0.06) + r.aiPhase) * 0.08;
            r.vy += (targetY - r.y) * cfg.aiSurgeStrength * dt;
          }

          const rx = getLaneCenterX(
            r.x,
            cfg,
            trackLeft,
            laneW,
            sim.squeezeAnim,
            sim.closedLeftCount
          );
          const ry = r.y * ch;

          if (cfg.laneNitroSpawn || cfg.hasGoldNitro || sim.frenzyActive) {
            for (const c of canistersRef.current) {
              if (c.collected) continue;
              if (sim.squeezeActive && (c.lane < minOpenLane || c.lane > maxOpenLane)) continue;
              const cx = getLaneCenterX(
                c.lane,
                cfg,
                trackLeft,
                laneW,
                sim.squeezeAnim,
                sim.closedLeftCount
              );
              if (Math.abs(cx - rx) < laneW * 0.48 && Math.abs(c.y - ry) < 46) {
                c.collected = true;
                if (r.isPlayer) {
                  const gain = c.isGold ? 85 : 40;
                  sim.nitro = Math.min(100, sim.nitro + gain);
                  r.slowTimer = 0;
                  r.vy -= c.isGold ? 0.36 : 0.25;
                  spawnCrosshairBurst(
                    rx,
                    ry,
                    laneW * (c.isGold ? 0.92 : 0.72),
                    c.isGold ? '#eab308' : '#38bdf8'
                  );
                  pushCallout(
                    c.isFrenzyDrop
                      ? 'FRENZY GOLD +85%'
                      : c.isGold
                      ? '+GOLD N2O'
                      : '+40% N2O',
                    Math.min(trackRight - 64, Math.max(trackLeft + 64, rx)),
                    ry - 66,
                    c.isGold ? '#fde047' : '#7dd3fc',
                    '#09090b',
                    c.isGold ? '#eab308' : '#38bdf8',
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
              if (sim.squeezeActive && (p.lane < minOpenLane || p.lane > maxOpenLane)) continue;
              const px = getLaneCenterX(
                p.lane,
                cfg,
                trackLeft,
                laneW,
                sim.squeezeAnim,
                sim.closedLeftCount
              );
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
                    'rgba(10, 32, 22, 0.94)',
                    0.9
                  );
                }
              }
            }
          }

          if (cfg.hasBombs) {
            for (const b of bombsRef.current) {
              if (b.exploded) continue;
              if (sim.squeezeActive && (b.lane < minOpenLane || b.lane > maxOpenLane)) continue;
              const bx = getLaneCenterX(
                b.lane,
                cfg,
                trackLeft,
                laneW,
                sim.squeezeAnim,
                sim.closedLeftCount
              );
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
                b.y > ry + 30 &&
                Math.abs(b.lane - Math.round(r.x)) === 1
              ) {
                b.dodged = true;
                pushCallout(
                  'BOMB DODGE!',
                  Math.min(trackRight - 64, Math.max(trackLeft + 64, rx)),
                  ry - 66,
                  '#ffffff',
                  '#ffffff',
                  '#ea580c',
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

        for (let i = 0; i < aliveNow.length; i++) {
          for (let j = i + 1; j < aliveNow.length; j++) {
            const a = aliveNow[i];
            const b = aliveNow[j];
            if (Math.abs(a.x - b.x) < 0.52 && Math.abs(a.y - b.y) < 0.09) {
              const push = a.y < b.y ? -0.04 : 0.04;
              a.vy += push;
              b.vy -= push;
            }
          }
        }

        const elimDrainRate = sim.frenzyActive ? 1.45 : 1.0;
        sim.elimTimer -= dt * elimDrainRate;
        const whole = Math.ceil(sim.elimTimer);
        if (whole !== sim.lastWholeSec && whole > 0 && whole <= 3) {
          sim.lastWholeSec = whole;
        }

        if (sim.elimTimer <= 0) {
          const victim = sortedNow[sortedNow.length - 1];
          if (victim) {
            victim.alive = false;
            const vx = getLaneCenterX(
              victim.x,
              cfg,
              trackLeft,
              laneW,
              sim.squeezeAnim,
              sim.closedLeftCount
            );
            const vy = victim.y * ch;
            spawnEliminationEffect(vx, vy, laneW, victim);
            sim.slowMoTimer = 0.42;

            if (victim.isPlayer) {
              triggerCameraShake(24, 0.65, '#ef4444', 0.48);
              triggerHaptic([80, 35, 140]);
              sim.eliminatingDelay = 0.55;
              statusRef.current = 'eliminating';
              setStatus('eliminating');
            } else {
              triggerCameraShake(15, 0.42, '#ef4444', 0.22);
              triggerHaptic(50);

              const remaining = racersRef.current.filter((r) => r.alive);
              if (remaining.length <= 1) {
                statusRef.current = 'won';
                setStatus('won');
                if (userRef.current) {
                  recordLevelWin(cfg.level);
                } else {
                  const nextGuestWins = Math.min(
                    GUEST_MAX_LEVEL,
                    Math.max(guestWinsRef.current, cfg.level)
                  );
                  guestWinsRef.current = nextGuestWins;
                  setGuestWins(nextGuestWins);
                  try {
                    window.localStorage.setItem(
                      GUEST_WINS_STORAGE_KEY,
                      String(nextGuestWins)
                    );
                  } catch {
                    // Ignore storage errors
                  }
                  if (guestPlaysRef.current >= GUEST_MAX_GAMES) {
                    setGuestPopupOpen(true);
                  }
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

      // 2. Outer Hazard Walls & Inner F1 Kerbs
      const isHazardTier = cfg.level >= 12 || cfg.lanes === 5;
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
            ctx.fillStyle = isHazardTier
              ? isYellow
                ? '#eab308'
                : '#14151a'
              : '#14161c';
            ctx.fillRect(wallX, segTop, wallW, hazardSegH + 0.5);
          }

          if (isHazardTier) {
            const shadeGrad = ctx.createLinearGradient(
              isLeft ? wallX : wallX + wallW,
              0,
              isLeft ? wallX + wallW : wallX,
              0
            );
            shadeGrad.addColorStop(0, 'rgba(10, 12, 16, 0.52)');
            shadeGrad.addColorStop(1, 'rgba(10, 12, 16, 0.12)');
            ctx.fillStyle = shadeGrad;
            ctx.fillRect(wallX, 0, wallW, ch);
          }

          if (sim.squeezeWarnTimer > 0 && Math.floor(now / 120) % 2 === 0) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.34)';
            ctx.fillRect(wallX, 0, wallW, ch);
          }
          ctx.restore();
        };

        drawHazardWall(0, leftOuterW, true);
        drawHazardWall(rightOuterX, rightOuterW, false);
      }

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

      // Final 3 Frenzy golden edge pulse
      if (sim.frenzyActive) {
        const fPulse = 0.65 + Math.sin(now * 0.015) * 0.35;
        ctx.save();
        ctx.strokeStyle = `rgba(250, 204, 21, ${0.42 * fPulse})`;
        ctx.lineWidth = 3;
        ctx.strokeRect(trackLeft + 1.5, 0, Math.max(0, trackW - 3), ch);
        ctx.restore();
      }

      // EMP Shield Safe Lane Highlight (LV 24-30)
      if (
        cfg.hasEmpPulse &&
        sim.empShieldActive &&
        statusRef.current === 'playing'
      ) {
        const minOpenLane = sim.squeezeActive ? sim.closedLeftCount : 0;
        const maxOpenLane =
          cfg.lanes - 1 - (sim.squeezeActive ? sim.closedRightCount : 0);
        const safeLane = Math.max(
          minOpenLane,
          Math.min(maxOpenLane, sim.empShieldLane)
        );
        const sLeft =
          trackLeft + (safeLane - (sim.squeezeAnim > 0.05 ? sim.closedLeftCount : 0)) * laneW;
        const sPulse = 0.75 + Math.sin(now * 0.016) * 0.25;

        ctx.save();
        const sGrad = ctx.createLinearGradient(0, 0, 0, ch);
        sGrad.addColorStop(0, `rgba(56, 189, 248, ${0.06 * sPulse})`);
        sGrad.addColorStop(0.5, `rgba(56, 189, 248, ${0.18 * sPulse})`);
        sGrad.addColorStop(1, `rgba(56, 189, 248, ${0.08 * sPulse})`);
        ctx.fillStyle = sGrad;
        ctx.fillRect(sLeft + 2, 0, Math.max(0, laneW - 4), ch);

        ctx.strokeStyle = `rgba(56, 189, 248, ${0.7 * sPulse})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(sLeft + 3, 4, Math.max(0, laneW - 6), ch - 8);
        ctx.setLineDash([]);

        ctx.fillStyle = '#7dd3fc';
        ctx.font = '900 9px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('EMP SHIELD', sLeft + laneW / 2, ch * 0.22);
        ctx.restore();
      }

      // Subtle Player Active Lane Guide Spotlight
      if (player && statusRef.current === 'playing') {
        const laneSpotlightX =
          getLaneCenterX(
            player.x,
            cfg,
            trackLeft,
            laneW,
            sim.squeezeAnim,
            sim.closedLeftCount
          ) - laneW / 2;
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

      // Dashed lane dividers
      const dashPeriod = 46;
      const dashOffset = sim.scrollDist % dashPeriod;
      const openLanesRounded = Math.max(
        1,
        Math.round(
          cfg.lanes -
            (sim.squeezeAnim > 0.5
              ? sim.closedLeftCount + sim.closedRightCount
              : 0)
        )
      );
      for (let i = 1; i < openLanesRounded; i++) {
        const lx = trackLeft + i * laneW;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
        ctx.lineWidth = 2;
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
        edgeGrad.addColorStop(0, 'rgba(250, 204, 21, 0.14)');
        edgeGrad.addColorStop(0.18, 'rgba(250, 204, 21, 0)');
        edgeGrad.addColorStop(0.82, 'rgba(250, 204, 21, 0)');
        edgeGrad.addColorStop(1, 'rgba(250, 204, 21, 0.14)');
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

      // 4. Boost Pads, Nitro Canisters, Spiky Bombs (LV 1-20 only)
      const minOpenLane = sim.squeezeActive ? sim.closedLeftCount : 0;
      const maxOpenLane =
        cfg.lanes - 1 - (sim.squeezeActive ? sim.closedRightCount : 0);

      boostPadsRef.current.forEach((p) => {
        if (sim.squeezeActive && (p.lane < minOpenLane || p.lane > maxOpenLane)) return;
        const px = getLaneCenterX(
          p.lane,
          cfg,
          trackLeft,
          laneW,
          sim.squeezeAnim,
          sim.closedLeftCount
        );
        drawBoostPad(ctx, px, p.y, laneW, now);
      });

      canistersRef.current.forEach((c) => {
        if (sim.squeezeActive && (c.lane < minOpenLane || c.lane > maxOpenLane)) return;
        const cx = getLaneCenterX(
          c.lane,
          cfg,
          trackLeft,
          laneW,
          sim.squeezeAnim,
          sim.closedLeftCount
        );
        drawNitroCanister(ctx, cx, c.y, now, c.isGold);
      });

      if (cfg.hasBombs) {
        bombsRef.current.forEach((b) => {
          if (sim.squeezeActive && (b.lane < minOpenLane || b.lane > maxOpenLane)) return;
          const bx = getLaneCenterX(
            b.lane,
            cfg,
            trackLeft,
            laneW,
            sim.squeezeAnim,
            sim.closedLeftCount
          );
          drawSpikyBomb(ctx, bx, b.y, now);
        });
      }

      // 5. Drafting Slipstream Lines
      if (player && sim.drafting && statusRef.current === 'playing') {
        const px = getLaneCenterX(
          player.x,
          cfg,
          trackLeft,
          laneW,
          sim.squeezeAnim,
          sim.closedLeftCount
        );
        const py = player.y * ch;
        const topY =
          sim.draftTargetY > 0
            ? Math.max(py - 120, sim.draftTargetY * ch + 22)
            : py - 92;
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([12, 10]);
        ctx.lineDashOffset = -(dashOffset * 1.9);
        ctx.beginPath();
        ctx.moveTo(px - 18, topY);
        ctx.lineTo(px - 18, py - 18);
        ctx.moveTo(px + 18, topY);
        ctx.lineTo(px + 18, py - 18);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Eliminated Car Burnout Ghost
      ghostsRef.current.forEach((g) => {
        g.y += g.vy * rawDt;
        g.life -= rawDt * 1.3;
        if (g.life > 0) {
          ctx.save();
          ctx.translate(g.x, g.y);
          ctx.rotate(g.roll);
          ctx.globalAlpha = Math.max(0, g.life * 0.85);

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

      // 7. Racers
      sortedNow.forEach((r) => {
        const cx = getLaneCenterX(
          r.x,
          cfg,
          trackLeft,
          laneW,
          sim.squeezeAnim,
          sim.closedLeftCount
        );
        const cy = r.y * ch;
        const isLast =
          lastPlace && r.id === lastPlace.id && aliveNow.length > 1;
        const isActivePlayer = r.isPlayer && statusRef.current === 'playing';

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(r.roll);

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

          const underGlow = ctx.createRadialGradient(0, 6, 8, 0, 6, laneW * 0.56);
          underGlow.addColorStop(0, glowRgba);
          underGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = underGlow;
          ctx.beginPath();
          ctx.ellipse(0, 6, laneW * 0.56, 30, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = ringStroke;
          ctx.globalAlpha = 0.65 * ringPulse;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(0, 14, laneW * 0.43, 15, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        if (isActivePlayer) {
          if (sim.nitroTimer > 0) {
            drawTwinExhaustFlames(
              ctx,
              96,
              5.8,
              '#fef9c3',
              '#facc15',
              '#ea580c',
              18
            );
          } else if (r.boostPadTimer > 0) {
            drawTwinExhaustFlames(
              ctx,
              74,
              5.0,
              '#fef08a',
              '#f59e0b',
              '#ea580c',
              14
            );
          } else if (r.slowTimer <= 0) {
            drawTwinExhaustFlames(
              ctx,
              44,
              4.2,
              '#fef08a',
              '#f59e0b',
              '#c2410c',
              8
            );
          }
        } else if (!r.isPlayer && r.aiNitroTimer > 0) {
          drawTwinExhaustFlames(
            ctx,
            52,
            4.2,
            '#ffedd5',
            '#fb923c',
            '#dc2626',
            10
          );
        }

        ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
        ctx.beginPath();
        ctx.ellipse(0, 20, laneW * 0.36, 10.5, 0, 0, Math.PI * 2);
        ctx.fill();

        const targetW = Math.min(
          laneW * (r.isPlayer ? 0.96 : 0.88),
          cfg.lanes === 5 ? 96 : 120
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
            ctx.globalAlpha = 0.9;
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
              'rgba(250, 204, 21, 0.85)'
            );
          } else if (sim.nitro >= 100) {
            drawPlayerMarkerBadge(
              ctx,
              0,
              badgeY,
              '⚡ NITRO MAX',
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

      // Purple EMP Pulse Wave sweeping down from top of track (LV 24-30)
      if (
        cfg.hasEmpPulse &&
        sim.empWaveProgress >= 0 &&
        sim.empWaveProgress <= 1.15
      ) {
        const waveY = sim.empWaveProgress * ch;
        ctx.save();
        ctx.beginPath();
        ctx.rect(trackLeft, 0, trackW, ch);
        ctx.clip();

        const trailGrad = ctx.createLinearGradient(0, waveY - 56, 0, waveY);
        trailGrad.addColorStop(0, 'rgba(168, 85, 247, 0)');
        trailGrad.addColorStop(1, 'rgba(168, 85, 247, 0.34)');
        ctx.fillStyle = trailGrad;
        ctx.fillRect(trackLeft, waveY - 56, trackW, 56);

        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 14;
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(trackLeft, waveY);
        ctx.lineTo(trackRight, waveY);
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#f5d0fe';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(trackLeft, waveY);
        ctx.lineTo(trackRight, waveY);
        ctx.stroke();
        ctx.restore();
      }

      // 8. SEMI-TRANSPARENT FULL-WIDTH ELIMINATION ZONE
      const urgency =
        1 - Math.max(0, Math.min(1, sim.elimTimer / cfg.elimInterval));
      const zoneTop = ch * (0.875 - urgency * 0.145);
      const glowPulse =
        sim.elimTimer <= 2.5
          ? 0.72 + Math.sin(now * 0.018) * 0.28
          : 0.48 + urgency * 0.25;

      const bleedHeight = 68;
      const bleedGrad = ctx.createLinearGradient(0, zoneTop - bleedHeight, 0, zoneTop);
      bleedGrad.addColorStop(0, 'rgba(220, 38, 38, 0)');
      bleedGrad.addColorStop(0.6, `rgba(220, 38, 38, ${0.14 * glowPulse})`);
      bleedGrad.addColorStop(1, `rgba(239, 68, 68, ${0.42 * glowPulse})`);
      ctx.fillStyle = bleedGrad;
      ctx.fillRect(0, zoneTop - bleedHeight, cw, bleedHeight);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, zoneTop, cw, ch - zoneTop);
      ctx.clip();

      const zoneGrad = ctx.createLinearGradient(0, zoneTop, 0, ch);
      zoneGrad.addColorStop(0, 'rgba(220, 38, 38, 0.34)');
      zoneGrad.addColorStop(0.55, 'rgba(185, 28, 28, 0.45)');
      zoneGrad.addColorStop(1, 'rgba(127, 29, 29, 0.58)');
      ctx.fillStyle = zoneGrad;
      ctx.fillRect(0, zoneTop, cw, ch - zoneTop);

      ctx.strokeStyle = 'rgba(248, 113, 113, 0.24)';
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

      const zoneLabel = `▲  ELIMINATION ZONE  ·  0${Math.max(
        0,
        sim.elimTimer
      ).toFixed(1)}s  ▲`;
      drawTacticalPill(
        ctx,
        cw / 2,
        zoneTop + 17,
        zoneLabel,
        sim.elimTimer <= 2.2 ? '#ef4444' : 'rgba(255, 255, 255, 0.18)',
        sim.elimTimer <= 2.2 ? '#fecaca' : '#f4f4f5',
        'rgba(12, 13, 18, 0.88)'
      );

      // 9. Concentric Crosshair Bursts & Sparks
      burstsRef.current.forEach((b) => {
        b.radius += (b.maxRadius - b.radius) * Math.min(1, rawDt * 8.5);
        b.life -= rawDt * 1.75;
        if (b.life > 0) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, b.life * 0.9);
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 2.2 * Math.max(0.45, b.life);
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          ctx.stroke();

          if (b.hasCrosshair) {
            const tick = Math.max(8, b.radius * 0.25);
            ctx.beginPath();
            ctx.moveTo(b.x - b.radius - tick * 0.5, b.y);
            ctx.lineTo(b.x - b.radius + tick * 0.5, b.y);
            ctx.moveTo(b.x + b.radius - tick * 0.5, b.y);
            ctx.lineTo(b.x + b.radius + tick * 0.5, b.y);
            ctx.moveTo(b.x, b.y - b.radius - tick * 0.5);
            ctx.lineTo(b.x, b.y - b.radius + tick * 0.5);
            ctx.moveTo(b.x, b.y + b.radius - tick * 0.5);
            ctx.lineTo(b.x, b.y + b.radius + tick * 0.5);
            ctx.stroke();
          }
          ctx.restore();
        }
      });
      burstsRef.current = burstsRef.current.filter((b) => b.life > 0);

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

      // 10. Drafting & Callouts
      if (
        player &&
        sim.drafting &&
        sim.nitroTimer <= 0 &&
        statusRef.current === 'playing'
      ) {
        const px = getLaneCenterX(
          player.x,
          cfg,
          trackLeft,
          laneW,
          sim.squeezeAnim,
          sim.closedLeftCount
        );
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
          'rgba(12, 22, 34, 0.94)'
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

      // 11. Screen Flash Vignette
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

      // 12. Floating Top Telemetry HUD Card
      if (
        statusRef.current === 'playing' ||
        statusRef.current === 'eliminating'
      ) {
        const hudW = Math.min(cw - 24, 396);
        const hudX = (cw - hudW) / 2;
        const hudY = 14;
        const hudH = 48;

        ctx.save();
        ctx.fillStyle = 'rgba(17, 19, 24, 0.92)';
        ctx.strokeStyle = isFinal3Now
          ? 'rgba(250, 204, 21, 0.45)'
          : 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(hudX, hudY, hudW, hudH, 10);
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

        const leftX = hudX + 14;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#9ca3af';
        ctx.font = '800 8px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText('LEVEL', leftX, hudY + 8);

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 15px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(
          `LV. ${String(cfg.level).padStart(2, '0')}`,
          leftX,
          hudY + 20
        );

        const badgeW = 94;
        const badgeH = 26;
        const badgeX = hudX + hudW - 12 - badgeW;
        const badgeY = hudY + (hudH - badgeH) / 2;

        let badgeBg = '#2563eb';
        let badgeFg = '#ffffff';
        let badgeGlow = 'rgba(37, 99, 235, 0.42)';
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
        ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 6);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.fillStyle = badgeFg;
        ctx.font = '900 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.5);

        const barLeft = leftX + 74;
        const barRight = badgeX - 14;
        const barW = Math.max(66, barRight - barLeft);
        const barH = 9;
        const barY = hudY + 24;

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const isReady = sim.nitro >= 100 && sim.nitroTimer <= 0;
        ctx.fillStyle =
          sim.nitroTimer > 0 || isReady ? '#facc15' : '#9ca3af';
        ctx.font = '800 8px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(
          sim.nitroTimer > 0
            ? 'NITRO'
            : isReady
            ? 'NITRO MAX'
            : 'NITRO',
          barLeft,
          hudY + 8
        );

        ctx.fillStyle = '#272b36';
        ctx.beginPath();
        ctx.roundRect(barLeft, barY, barW, barH, 4);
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
          ctx.fillStyle = isGoldBar ? '#facc15' : '#38bdf8';
          ctx.beginPath();
          ctx.roundRect(barLeft, barY, Math.max(6, barW * fillPct), barH, 4);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        ctx.restore();

        // 13. NITRO OVERDRIVE! / FINAL 3 FRENZY / STATUS BANNER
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

          ctx.shadowColor = 'rgba(250, 204, 21, 0.5)';
          ctx.shadowBlur = 14;
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.roundRect(-ovW / 2, -ovH / 2, ovW, ovH, 4);
          ctx.fill();

          ctx.shadowBlur = 0;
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
            'rgba(17, 19, 24, 0.92)'
          );
          ctx.restore();
        } else if (isFinal3Now) {
          drawTacticalPill(
            ctx,
            cw / 2,
            hudY + hudH + 20,
            '⚡ FINAL 3 FRENZY · GOLD N2O',
            '#facc15',
            '#09090b',
            '#facc15',
            0.95
          );
        } else if (cfg.hasEmpPulse && sim.empTimer <= 2.1) {
          drawTacticalPill(
            ctx,
            cw / 2,
            hudY + hudH + 20,
            `EMP PULSE IN ${Math.max(0.1, sim.empTimer).toFixed(1)}s · SHIELD/DRAFT`,
            '#c084fc',
            '#fae8ff',
            'rgba(46, 16, 78, 0.94)',
            0.95
          );
        }
      }

      ctx.restore();

      hudSyncAccum += rawDt;
      if (hudSyncAccum >= 0.065) {
        hudSyncAccum = 0;
        const pIdx = sortedNow.findIndex((r) => r.isPlayer);
        const pRacer = aliveNow.find((r) => r.isPlayer);
        const perfBonusKmh = Math.round((pRacer?.perfRatio ?? 0) * 14);
        const baseKmh = 220 + cfg.level * 6 + perfBonusKmh + (sim.frenzyActive ? 25 : 0);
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
          frenzy: sim.frenzyActive,
          activeLanes: openLanesRounded,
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
  const guestLimitReached = !user && guestPlays >= GUEST_MAX_GAMES;
  const guestRemainingGames = Math.max(0, GUEST_MAX_GAMES - guestPlays);

  return (
    <div className="bg-white dark:bg-neutral-950 min-h-screen text-neutral-900 dark:text-neutral-100 transition-colors duration-200">
      {/* Header Banner matching Store.tsx */}
      <div className="pt-16 md:pt-20 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8 md:pt-16 md:pb-10">
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <Flag className="w-7 h-7 text-neutral-900 dark:text-white" />
            <h1 className="text-4xl md:text-5xl font-bold text-neutral-900 dark:text-white tracking-tight">
              Eliminator Run
            </h1>
            <span className="inline-flex items-center px-3 py-1 rounded-md bg-blue-600 text-white text-xs sm:text-sm font-bold uppercase tracking-wider leading-none">
              WIN BRICK PRIZES.
            </span>
          </div>
          <p className="text-neutral-500 dark:text-neutral-400">
            {TOTAL_LEVELS} levels · Survive the zone
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Game Stage */}
          <div className="lg:col-span-7 flex flex-col">
            <div ref={stageFrameRef} className="will-change-transform">
              <div
                ref={containerRef}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onTouchCancel={handleTouchEnd}
                className={`relative w-full h-[540px] sm:h-[660px] rounded-2xl overflow-hidden border bg-[#14161c] shadow-2xl select-none ${
                  theme === 'dark' ? 'border-neutral-800' : 'border-neutral-300'
                } ${status === 'playing' ? 'touch-none' : ''}`}
              >
                <canvas ref={canvasRef} className="w-full h-full block" />

                {/* CLEAN OPAQUE PADDOCK GARAGE OVERLAY */}
                {status === 'idle' && (
                  <div className="absolute inset-0 bg-[#f4f5f7] dark:bg-[#0d0e11] flex flex-col justify-between p-4 sm:p-6">
                    <div className="w-full max-w-xl mx-auto shrink-0 space-y-3">
                      <div className="flex items-center justify-between gap-3 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-4 py-3 shadow-sm">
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
                            {activeCfg.lanes}L · {activeCfg.aiCount + 1} CARS · ELIM {activeCfg.elimInterval}s · SPD {activeCfg.scrollSpeed}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setGarageTab('cars')}
                          className="shrink-0 inline-flex items-center gap-2.5 pl-2.5 pr-3.5 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 transition-all"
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

                      {/* Guest Trial Status Bar */}
                      {!user && (
                        <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px]">
                          <span className="font-mono font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                            {guestLimitReached
                              ? `Guest Limit Reached (${GUEST_MAX_GAMES}/${GUEST_MAX_GAMES} Games)`
                              : `Guest Trial: ${guestPlays}/${GUEST_MAX_GAMES} Games Used (LV 1–${GUEST_MAX_LEVEL})`}
                          </span>
                          <button
                            type="button"
                            onClick={() => setAuthModalOpen(true)}
                            className="shrink-0 font-mono font-black uppercase tracking-wider text-neutral-900 dark:text-white underline hover:opacity-80"
                          >
                            Sign In →
                          </button>
                        </div>
                      )}

                      {/* Segmented Pill Switcher */}
                      <div className="grid grid-cols-2 p-1 rounded-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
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
                            const cleared = user
                              ? lv <= paddockWins
                              : lv <= guestWins;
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
                                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 hover:-translate-y-0.5'
                                    : 'bg-neutral-100/80 dark:bg-neutral-900/35 text-neutral-400 dark:text-neutral-600 border-neutral-200/60 dark:border-neutral-800/40 cursor-not-allowed'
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
                                      : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                                  }`}
                                >
                                  {!user && lv > GUEST_MAX_LEVEL
                                    ? 'LOGIN LV 6+'
                                    : cfg.shortTag}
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
                                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 hover:-translate-y-0.5'
                                    : 'bg-neutral-100/80 dark:bg-neutral-900/35 text-neutral-400 dark:text-neutral-600 border-neutral-200/60 dark:border-neutral-800/40 cursor-not-allowed'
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
                                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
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
                      {guestLimitReached ? (
                        <button
                          type="button"
                          onClick={() => setAuthModalOpen(true)}
                          className="w-full py-3.5 px-6 rounded-full bg-emerald-500 text-neutral-950 text-xs sm:text-sm font-black uppercase tracking-wider hover:bg-emerald-400 transition-all hover:scale-[1.01] active:scale-[0.99] shadow-lg flex items-center justify-center gap-2"
                        >
                          <UserPlus className="w-4 h-4" />
                          <span>SIGN IN / REGISTER TO CONTINUE (5/5 FREE GAMES USED)</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startRace(currentLevel)}
                          className="w-full py-3.5 px-6 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs sm:text-sm font-black uppercase tracking-wider hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all hover:scale-[1.01] active:scale-[0.99] shadow-lg"
                        >
                          PLAY NOW · LV. {String(currentLevel).padStart(2, '0')} ({selectedCar.name})
                          {!user ? ` · ${guestRemainingGames} LEFT` : ''}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Win Overlay */}
                {status === 'won' && (
                  <div className="absolute inset-0 bg-[#14161c]/95 backdrop-blur-md flex flex-col items-center justify-center p-5 sm:p-6 text-center text-white">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-3 sm:mb-4 border border-emerald-500/40">
                      <Trophy className="w-6 h-6 sm:w-7 sm:h-7" />
                    </div>
                    <p className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-400 mb-1">
                      LV. {String(currentLevel).padStart(2, '0')} CLEARED ·{' '}
                      {user
                        ? `${paddockWins}/${TOTAL_LEVELS} LEVELS`
                        : `GUEST ${guestPlays}/${GUEST_MAX_GAMES} GAMES`}
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white mb-2">
                      Victory
                    </h2>
                    <p className="text-xs sm:text-sm text-neutral-300 max-w-sm mb-5 sm:mb-6">
                      {!user ? (
                        guestLimitReached || currentLevel >= GUEST_MAX_LEVEL ? (
                          <>
                            You&apos;ve reached the 5-game / Level 5 guest limit! Sign in or register to unlock Levels 6–{TOTAL_LEVELS} and earn Polybag gifts +{' '}
                            <span className="font-mono font-bold text-white">
                              {paddockPromoCode}
                            </span>{' '}
                            (10% off).
                          </>
                        ) : (
                          <>
                            Great drive! You have{' '}
                            <span className="font-mono font-bold text-white">
                              {guestRemainingGames}
                            </span>{' '}
                            free guest {guestRemainingGames === 1 ? 'game' : 'games'} left (up to Level {GUEST_MAX_LEVEL}). Register or sign in anytime to save progress and unlock all {TOTAL_LEVELS} levels.
                          </>
                        )
                      ) : paddockDiscountUnlocked ? (
                        <>
                          Level {currentLevel} cleared! Use{' '}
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
                      {!user && (guestLimitReached || currentLevel >= GUEST_MAX_LEVEL) ? (
                        <button
                          type="button"
                          onClick={() => setAuthModalOpen(true)}
                          className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-full bg-emerald-500 text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-emerald-400 transition-colors"
                        >
                          <UserPlus className="w-4 h-4" />
                          <span>Register / Sign In to Play LV {currentLevel + 1}</span>
                        </button>
                      ) : currentLevel < (user ? TOTAL_LEVELS : GUEST_MAX_LEVEL) ? (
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

                      {!user && !guestLimitReached && currentLevel < GUEST_MAX_LEVEL && (
                        <button
                          type="button"
                          onClick={() => setAuthModalOpen(true)}
                          className="inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-full bg-emerald-500 text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-emerald-400 transition-colors"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Register / Sign In
                        </button>
                      )}

                      {(paddockPolybagUnlocked || paddockDiscountUnlocked) && (
                        <button
                          type="button"
                          onClick={openCart}
                          className="inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-full bg-emerald-500 text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-emerald-400 transition-colors"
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
                  <div className="absolute inset-0 bg-[#14161c]/92 backdrop-blur-md flex flex-col items-center justify-center p-5 sm:p-6 text-center text-white">
                    <p className="text-xs font-mono font-bold uppercase tracking-widest text-red-500 mb-1">
                      LV. {String(currentLevel).padStart(2, '0')} · ELIMINATED
                      {!user ? ` · GUEST ${guestPlays}/${GUEST_MAX_GAMES}` : ''}
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white mb-2">
                      Caught By The Zone
                    </h2>
                    <p className="text-xs sm:text-sm text-neutral-400 max-w-xs mb-5 sm:mb-6">
                      {guestLimitReached
                        ? `You've used all ${GUEST_MAX_GAMES} free guest games. Sign in or register to continue playing and unlock all ${TOTAL_LEVELS} levels!`
                        : 'Draft behind rivals to charge Nitro, or stay inside EMP shields & hit Boost Pads to stay ahead.'}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                      {guestLimitReached ? (
                        <button
                          type="button"
                          onClick={() => setAuthModalOpen(true)}
                          className="inline-flex items-center gap-2 px-6 sm:px-7 py-3 rounded-full bg-emerald-500 text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-emerald-400 transition-colors"
                        >
                          <UserPlus className="w-4 h-4" />
                          Register / Sign In
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startRace(currentLevel)}
                          className="inline-flex items-center gap-2 px-6 sm:px-7 py-3 rounded-full bg-white text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-neutral-200 transition-colors"
                        >
                          <RotateCcw className="w-4 h-4" />
                          Try Again{!user ? ` (${guestRemainingGames} Left)` : ''}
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
                  className="py-3 sm:py-3.5 rounded-xl bg-neutral-100 dark:bg-[#161922] border border-neutral-200 dark:border-neutral-800 flex items-center justify-center gap-1 text-xs font-mono font-bold uppercase tracking-wider text-neutral-900 dark:text-white active:scale-95 transition-all"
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
                      ? 'bg-yellow-400 text-neutral-950 shadow-lg shadow-yellow-400/30'
                      : nitroReady
                      ? 'bg-yellow-400 text-neutral-950 shadow-lg shadow-yellow-400/35 animate-pulse'
                      : 'bg-neutral-100 dark:bg-[#161922] border border-neutral-200 dark:border-neutral-800 text-neutral-400'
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
                  className="py-3 sm:py-3.5 rounded-xl bg-neutral-100 dark:bg-[#161922] border border-neutral-200 dark:border-neutral-800 flex items-center justify-center gap-1 text-xs font-mono font-bold uppercase tracking-wider text-neutral-900 dark:text-white active:scale-95 transition-all"
                >
                  Right
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Right Info: Rewards Ladder + Mechanics Guide */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-900 dark:bg-neutral-950 text-white text-[9px] font-mono font-bold uppercase tracking-widest border border-neutral-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>ELIMINATOR RUN REWARDS</span>
                </div>
                <span className="text-xs font-mono font-bold tabular-nums text-neutral-900 dark:text-white">
                  {user
                    ? `${paddockWins}/${TOTAL_LEVELS} Cleared`
                    : `Guest: ${guestPlays}/${GUEST_MAX_GAMES} Games`}
                </span>
              </div>

              <h3 className="text-xl font-black uppercase tracking-tight text-neutral-900 dark:text-white">
                UNLOCK REAL PRIZES
              </h3>
              <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3">
                {TOTAL_LEVELS} STAGES • {unlockedCarCount}/20 UNLOCKABLE CARS
              </p>

              <div className="w-full h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden mb-4">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{
                    width: `${
                      user
                        ? Math.min(100, (paddockWins / TOTAL_LEVELS) * 100)
                        : Math.min(100, (guestWins / TOTAL_LEVELS) * 100)
                    }%`,
                  }}
                />
              </div>

              <div className="space-y-3">
                {/* TIER 01 · LV. 10 */}
                <div className="rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 shadow-sm flex items-stretch">
                  <div className="w-24 shrink-0 bg-emerald-500 text-white flex flex-col items-center justify-center py-3 px-2 text-center">
                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider opacity-90">
                      TIER 01
                    </span>
                    <span className="text-lg font-mono font-black leading-tight">
                      LV. 10
                    </span>
                  </div>
                  <div className="flex-1 px-3.5 py-3 flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-black uppercase tracking-tight text-neutral-900 dark:text-white truncate">
                        1x RANDOM POLYBAG
                      </p>
                      <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 truncate mt-0.5">
                        WITH YOUR NEXT PURCHASE
                      </p>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        {paddockPolybagUnlocked ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            UNLOCKED
                          </span>
                        ) : paddockPolybagClaimed && paddockWins >= 10 ? (
                          <span className="text-[10px] font-mono font-bold text-neutral-400">
                            REDEEMED
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono font-bold text-neutral-400">
                            {user ? `${Math.min(paddockWins, 10)}/10` : `${guestWins}/10`}
                          </span>
                        )}
                      </div>
                    </div>
                    <img
                      src={`${GITHUB_STICKER_BASE_URL}/12.webp`}
                      alt="Tier 01 Car"
                      className="w-16 h-11 object-contain shrink-0"
                    />
                  </div>
                </div>

                {/* TIER 02 · LV. 15 */}
                <div className="rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 shadow-sm flex items-stretch">
                  <div className="w-24 shrink-0 bg-amber-500 text-white flex flex-col items-center justify-center py-3 px-2 text-center">
                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider opacity-90">
                      TIER 02
                    </span>
                    <span className="text-lg font-mono font-black leading-tight">
                      LV. 15
                    </span>
                  </div>
                  <div className="flex-1 px-3.5 py-3 flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-black uppercase tracking-tight text-neutral-900 dark:text-white truncate">
                        2x RANDOM POLYBAGS
                      </p>
                      <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 truncate mt-0.5">
                        WITH YOUR NEXT PURCHASE
                      </p>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        {paddockDoublePolybagUnlocked ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            UNLOCKED
                          </span>
                        ) : paddockPolybagClaimed && paddockWins >= 15 ? (
                          <span className="text-[10px] font-mono font-bold text-neutral-400">
                            REDEEMED
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono font-bold text-neutral-400">
                            {user ? `${Math.min(paddockWins, 15)}/15` : `${guestWins}/15`}
                          </span>
                        )}
                      </div>
                    </div>
                    <img
                      src={`${GITHUB_STICKER_BASE_URL}/14.webp`}
                      alt="Tier 02 Car"
                      className="w-16 h-11 object-contain shrink-0"
                    />
                  </div>
                </div>

                {/* FINALE · LV. 20 */}
                <div className="rounded-2xl overflow-hidden border border-neutral-800 bg-[#171920] shadow-md flex items-stretch">
                  <div className="w-24 shrink-0 bg-red-500 text-white flex flex-col items-center justify-center py-3 px-2 text-center">
                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider opacity-90">
                      FINALE
                    </span>
                    <span className="text-lg font-mono font-black leading-tight">
                      LV. 20
                    </span>
                  </div>
                  <div className="flex-1 px-3.5 py-3 flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-black uppercase tracking-tight text-white">
                        10% OFF
                      </p>
                      <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-400 truncate mt-0.5">
                        PROMO CODE:{' '}
                        <span className="text-sky-400 font-black">
                          {paddockPromoCode}
                        </span>
                      </p>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        {paddockDiscountUnlocked ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            UNLOCKED
                          </span>
                        ) : paddockCouponClaimed && paddockWins >= 20 ? (
                          <span className="text-[10px] font-mono font-bold text-neutral-400">
                            REDEEMED
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono font-bold text-neutral-500">
                            {user ? `${Math.min(paddockWins, 20)}/20` : `${guestWins}/20`}
                          </span>
                        )}
                      </div>
                    </div>
                    <img
                      src={`${GITHUB_STICKER_BASE_URL}/16.webp`}
                      alt="Finale Car"
                      className="w-16 h-11 object-contain shrink-0"
                    />
                  </div>
                </div>
              </div>

              {!user && (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="mt-4 w-full py-2.5 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
                >
                  Register / Sign In To Unlock All {TOTAL_LEVELS} Levels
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
                    className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 hover:underline"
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

              <div className="space-y-2 pt-1">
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
                      Tuck behind a rival to charge Nitro and block EMP drain.
                    </p>
                  </div>
                </div>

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
                      Grants <strong>+40% Nitro</strong> instantly and clears slowdowns.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-2.5">
                  <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shrink-0">
                    <CanisterLegendSvg isGold={true} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-neutral-900 dark:text-white">
                        Gold 2X N2O Canister
                      </p>
                      <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400">
                        LV 13+
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      Grants <strong>+85% Nitro</strong> and extra drops during Final 3 Frenzy.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-2.5">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shrink-0">
                    <BoostPadLegendSvg />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-neutral-900 dark:text-white">
                        Floor Boost Pad
                      </p>
                      <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        LV 11+
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      Drive over chevrons for a <strong>0.55s surge</strong> without spending Nitro.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-2.5">
                  <div className="w-10 h-10 rounded-lg bg-orange-500/10 border border-orange-500/25 flex items-center justify-center shrink-0">
                    <BombLegendSvg />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-neutral-900 dark:text-white">
                        Spiky Mine Hazard
                      </p>
                      <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-600 dark:text-orange-400">
                        LV 10–20
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      Slows cars for <strong>1.05s</strong> in LV 10–20 (removed in LV 21–30).
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-2.5">
                  <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/25 flex items-center justify-center shrink-0">
                    <Shield className="w-5 h-5 text-purple-500" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-neutral-900 dark:text-white">
                        EMP Pulse & Shield Lane
                      </p>
                      <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-600 dark:text-purple-400">
                        LV 24+
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      Purple EMP wave drains <strong>30% Nitro</strong> unless inside the blue shield lane or drafting.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-2.5">
                  <div className="w-10 h-10 rounded-lg bg-yellow-500/10 border border-yellow-500/25 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5 text-yellow-500" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-neutral-900 dark:text-white">
                        5-Lane Grid, Squeeze & Final 3
                      </p>
                      <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-yellow-500/15 text-yellow-700 dark:text-yellow-400">
                        LV 21+
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      7 racers on 5 lanes (5→4 in LV 21–23, 5→3 dual squeeze in LV 24+); Final 3 triggers Frenzy in LV 27+.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* GUEST LIMIT / POST-GAME POPUP MODAL */}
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
              {guestLimitReached ? (
                <Lock className="w-6 h-6 text-amber-500" />
              ) : (
                <Gift className="w-6 h-6 text-neutral-900 dark:text-white" />
              )}
            </div>

            <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-1">
              {guestLimitReached
                ? `Guest Limit Reached (${guestPlays}/${GUEST_MAX_GAMES} Games)`
                : 'Eliminator Run Rewards'}
            </p>
            <h3 className="text-2xl font-black uppercase tracking-tight text-neutral-900 dark:text-white mb-2">
              {guestLimitReached
                ? 'Sign In Or Register To Keep Playing'
                : 'Save Your Wins & Earn Gifts'}
            </h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed mb-4">
              {guestLimitReached
                ? `Guest players can play up to ${GUEST_MAX_GAMES} free games (Levels 1–${GUEST_MAX_LEVEL}). Register or sign in now to play Game ${guestPlays + 1}+, unlock Levels 6–${TOTAL_LEVELS} & all 20 cars, and claim rewards:`
                : `Register or sign in to save your level progress across devices, unlock all 20 cars & ${TOTAL_LEVELS} levels, and claim rewards with your next purchase:`}
            </p>

            <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-3.5 space-y-2 mb-6 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-neutral-900 dark:text-white">
                  Clear Level 10
                </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  1× Polybag w/ Next Purchase
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-neutral-200 dark:border-neutral-800">
                <span className="font-bold text-neutral-900 dark:text-white">
                  Clear Level 15
                </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  2× Polybags w/ Next Purchase
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-neutral-200 dark:border-neutral-800">
                <span className="font-bold text-neutral-900 dark:text-white">
                  Clear Level 20
                </span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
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
                {guestLimitReached ? 'Close' : 'Continue as Guest'}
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