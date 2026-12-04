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
  ChevronsUp,
  AlertTriangle,
} from 'lucide-react';
import { useTheme } from '@/lib/theme';
import { useCart } from '@/lib/cart';
import { useAuth } from '@/lib/auth';
import { Link } from '@/lib/router';
import AuthModal from '@/components/AuthModal';

/* =========================================================
   GITHUB WEBP ASSET CONFIG (0.webp – 19.webp -> Car 1 – Car 20)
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
   - Level 20: 10% Off (GAME10)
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
        y="2"
        width="12"
        height="5"
        rx="2"
        fill={isGold ? '#dc2626' : '#ef4444'}
        stroke="#0f172a"
        strokeWidth="2"
      />
      <rect
        x="14"
        y="7"
        width="8"
        height="4"
        rx="1.5"
        fill={isGold ? '#fef08a' : '#e2e8f0'}
        stroke="#0f172a"
        strokeWidth="1.8"
      />
      <rect
        x="8"
        y="11"
        width="20"
        height="29"
        rx="6"
        fill={isGold ? '#f59e0b' : '#0ea5e9'}
        stroke="#0f172a"
        strokeWidth="2"
      />
      <rect
        x="11"
        y="14"
        width="3"
        height="21"
        rx="1.5"
        fill="rgba(255,255,255,0.45)"
      />
      <path
        d="M20 15L14 23H18.5L16.5 32L23 22H18.5L20 15Z"
        fill={isGold ? '#ffffff' : '#facc15'}
        stroke="#0f172a"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BombLegendSvg() {
  return (
    <svg viewBox="0 0 40 44" className="w-7 h-8 shrink-0" fill="none">
      <rect
        x="14"
        y="9"
        width="8"
        height="5"
        rx="1.5"
        fill="#52525b"
        stroke="#09090b"
        strokeWidth="1.8"
      />
      <path
        d="M18 9C21 4 26 3 29 6"
        stroke="#d6d3d1"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="30" cy="6" r="4" fill="#facc15" />
      <circle cx="30" cy="6" r="2" fill="#ef4444" />
      <circle
        cx="18"
        cy="27"
        r="13"
        fill="#18181b"
        stroke="#09090b"
        strokeWidth="2"
      />
      <path
        d="M11 21C12.5 18.5 15 17.5 17.5 17.5"
        stroke="rgba(255,255,255,0.55)"
        strokeWidth="2"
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
        rx="7"
        fill="rgba(6, 182, 212, 0.16)"
        stroke="#22d3ee"
        strokeWidth="2"
      />
      <path
        d="M12 17L18 11L24 17"
        stroke="#facc15"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 25L18 19L24 25"
        stroke="#22d3ee"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 33L18 27L24 33"
        stroke="#22d3ee"
        strokeOpacity="0.65"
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
   CARTOON NITRO CANISTER CANVAS ICON (CYAN & GOLD)
   ========================================================= */

function drawNitroCanister(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  isGold: boolean
) {
  const bob = Math.sin(time * 0.006) * 3;
  const pulse = 0.85 + Math.sin(time * 0.009) * 0.15;

  ctx.save();
  ctx.translate(x, y + bob);

  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, isGold ? 32 : 26);
  if (isGold) {
    glow.addColorStop(0, `rgba(250, 204, 21, ${0.58 * pulse})`);
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
  } else {
    glow.addColorStop(0, `rgba(14, 165, 233, ${0.42 * pulse})`);
    glow.addColorStop(1, 'rgba(14, 165, 233, 0)');
  }
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, isGold ? 32 : 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(-0.18);
  if (isGold) {
    ctx.scale(1.12, 1.12);
  }

  ctx.fillStyle = isGold ? '#dc2626' : '#ef4444';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-6, -22, 12, 5, 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isGold ? '#fef08a' : '#e2e8f0';
  ctx.beginPath();
  ctx.roundRect(-4.5, -17, 9, 5, 1.5);
  ctx.fill();
  ctx.stroke();

  const bodyGrad = ctx.createLinearGradient(-11, 0, 11, 0);
  if (isGold) {
    bodyGrad.addColorStop(0, '#b45309');
    bodyGrad.addColorStop(0.35, '#fde047');
    bodyGrad.addColorStop(0.75, '#f59e0b');
    bodyGrad.addColorStop(1, '#92400e');
  } else {
    bodyGrad.addColorStop(0, '#0284c7');
    bodyGrad.addColorStop(0.35, '#38bdf8');
    bodyGrad.addColorStop(0.75, '#0ea5e9');
    bodyGrad.addColorStop(1, '#0369a1');
  }

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(-11, -12, 22, 30, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.roundRect(-7.5, -9, 3.5, 22, 2);
  ctx.fill();

  ctx.fillStyle = isGold ? '#ffffff' : '#facc15';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(2, -8);
  ctx.lineTo(-5, 1);
  ctx.lineTo(0, 1);
  ctx.lineTo(-2, 10);
  ctx.lineTo(6, -1);
  ctx.lineTo(1, -1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (isGold) {
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 6.5px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2X', 0, 13.5);
  }

  ctx.restore();
}

/* =========================================================
   GLOWING FLOOR BOOST PAD STRIP CANVAS ICON
   ========================================================= */

function drawBoostPad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  laneW: number,
  time: number
) {
  const padW = Math.min(laneW * 0.72, 68);
  const padH = 54;
  const pulse = 0.7 + Math.sin(time * 0.012) * 0.3;

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = `rgba(6, 182, 212, ${0.18 + pulse * 0.08})`;
  ctx.strokeStyle = `rgba(34, 211, 238, ${0.65 + pulse * 0.3})`;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-padW / 2, -padH / 2, padW, padH, 10);
  ctx.fill();
  ctx.stroke();

  const stepPhase = Math.floor((time * 0.01) % 3);
  for (let i = 0; i < 3; i++) {
    const cy = 14 - i * 14;
    const isLit = 2 - i === stepPhase;
    ctx.strokeStyle = isLit ? '#facc15' : 'rgba(34, 211, 238, 0.75)';
    ctx.lineWidth = isLit ? 3.2 : 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-padW * 0.26, cy + 5);
    ctx.lineTo(0, cy - 4);
    ctx.lineTo(padW * 0.26, cy + 5);
    ctx.stroke();
  }

  ctx.restore();
}

/* =========================================================
   CARTOONISH CLASSIC BLACK BOMB CANVAS ICON
   ========================================================= */

function drawClassicBlackBomb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number
) {
  const wobble = Math.sin(time * 0.014) * 0.08;
  const bob = Math.cos(time * 0.008) * 2.5;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(wobble);

  const aura = ctx.createRadialGradient(0, 2, 4, 0, 2, 26);
  aura.addColorStop(0, 'rgba(249, 115, 22, 0.28)');
  aura.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 2, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#52525b';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-5, -18, 10, 6, 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#d6d3d1';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.quadraticCurveTo(8, -26, 13, -22);
  ctx.stroke();

  const sparkScale = 0.8 + Math.sin(time * 0.025) * 0.35;
  ctx.save();
  ctx.translate(14, -22);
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

  const sphereGrad = ctx.createRadialGradient(-5, -4, 2, 0, 2, 16);
  sphereGrad.addColorStop(0, '#52525b');
  sphereGrad.addColorStop(0.45, '#18181b');
  sphereGrad.addColorStop(1, '#09090b');

  ctx.fillStyle = sphereGrad;
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 2, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 2, 10.5, -Math.PI * 0.85, -Math.PI * 0.45);
  ctx.stroke();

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
  const themeRef = useRef(theme);
  const userRef = useRef(user);
  const levelConfigRef = useRef<LevelConfig>(getLevelConfig(1));
  const racersRef = useRef<Racer[]>([]);
  const canistersRef = useRef<NitroCanister[]>([]);
  const boostPadsRef = useRef<BoostPad[]>([]);
  const bombsRef = useRef<ClassicBomb[]>([]);
  const wavesRef = useRef<EliminationWave[]>([]);
  const ghostsRef = useRef<EliminationGhost[]>([]);
  const sparksRef = useRef<SparkParticle[]>([]);

  const simRef = useRef({
    scrollDist: 0,
    elimTimer: 8.0,
    lastWholeSec: 8,
    nitro: 0,
    nitroTimer: 0,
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
    themeRef.current = theme;
  }, [theme]);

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
      player.roll = delta > 0 ? 0.075 : -0.075;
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
    simRef.current.shakeTimer = 0.16;
    simRef.current.bannerText = `NITRO (${totalDur}s)`;
    simRef.current.bannerTimer = 0.9;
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
        { lane: 2, y: Math.max(0.20, 0.36 - shift) },
        { lane: 0, y: Math.max(0.22, 0.42 - shift) },
        { lane: 3, y: Math.max(0.25, 0.48 - shift) },
        { lane: 1, y: Math.max(0.28, 0.54 - shift) },
        { lane: 2, y: Math.max(0.32, 0.60 - shift) },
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
      wavesRef.current = [];
      ghostsRef.current = [];
      sparksRef.current = [];
      simRef.current = {
        scrollDist: 0,
        elimTimer: cfg.elimInterval,
        lastWholeSec: Math.ceil(cfg.elimInterval),
        nitro: 0,
        nitroTimer: 0,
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
          ? `LEVEL ${cfg.level} · WATCH FOR 3-LANE SQUEEZE`
          : cfg.hasGoldNitro
          ? `LEVEL ${cfg.level} · GOLD 2X NITRO & BOMBS`
          : cfg.hasBoostPads
          ? `LEVEL ${cfg.level} · BOOST PADS & BOMBS`
          : cfg.hasBombs
          ? `LEVEL ${cfg.level} · ${cfg.label.toUpperCase()} & BOMBS`
          : `LEVEL ${cfg.level} · ${cfg.label.toUpperCase()}`,
        bannerTimer: 1.7,
        laneClosed: false,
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

    const getTrackMetrics = (w: number, h: number) => {
      const kerbW = Math.min(14, Math.max(8, Math.floor(w * 0.025)));
      const trackW = Math.min(w - kerbW * 2 - 12, 480);
      const trackLeft = (w - trackW) / 2;
      const laneW = trackW / TOTAL_LANES;
      return { trackW, trackLeft, laneW, kerbW, h };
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
          maxRadius: laneW * 1.45,
          life: 1,
          color: '#ef4444',
        },
        {
          x,
          y,
          radius: 6,
          maxRadius: laneW * 0.9,
          life: 0.85,
          color: '#ffffff',
        }
      );

      ghostsRef.current.push({
        x,
        y,
        vy: 310,
        roll: racer.roll * 1.6,
        life: 1,
        targetW: Math.min(laneW * 0.94, 124),
        accent: racer.accent,
        sprite: racer.sprite,
      });

      for (let i = 0; i < 20; i++) {
        const angle = (Math.PI * 2 * i) / 20 + Math.random() * 0.25;
        const speed = 90 + Math.random() * 190;
        sparksRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed + 60,
          radius: 1.8 + Math.random() * 2.4,
          life: 1,
          color: i % 2 === 0 ? '#ef4444' : '#f97316',
        });
      }
    };

    const spawnBombBlast = (x: number, y: number, laneW: number) => {
      wavesRef.current.push({
        x,
        y,
        radius: 10,
        maxRadius: laneW * 1.15,
        life: 0.9,
        color: '#f97316',
      });

      for (let i = 0; i < 14; i++) {
        const angle = (Math.PI * 2 * i) / 14 + Math.random() * 0.3;
        const speed = 60 + Math.random() * 140;
        sparksRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 2 + Math.random() * 2,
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
      isDark: boolean,
      isPlayer: boolean
    ) => {
      ctx.save();
      ctx.translate(cx, cy);

      ctx.fillStyle = isDark ? '#171717' : '#f5f5f5';
      ctx.strokeStyle = isPlayer ? '#0ea5e9' : accent;
      ctx.lineWidth = isPlayer ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isDark ? '#262626' : '#e5e5e5';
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
      const ch = Math.max(380, Math.floor(rect.height));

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

      const isDark = themeRef.current === 'dark';
      const sim = simRef.current;
      const cfg = levelConfigRef.current;
      const dt = sim.slowMoTimer > 0 ? rawDt * 0.4 : rawDt;
      if (sim.slowMoTimer > 0) sim.slowMoTimer = Math.max(0, sim.slowMoTimer - rawDt);
      if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - rawDt);
      if (sim.bannerTimer > 0) sim.bannerTimer = Math.max(0, sim.bannerTimer - rawDt);

      const { trackW, trackLeft, laneW, kerbW } = getTrackMetrics(cw, ch);

      if (sim.shakeTimer > 0) {
        const mag = sim.shakeTimer * 12;
        ctx.translate(
          (Math.random() - 0.5) * mag,
          (Math.random() - 0.5) * mag
        );
      }

      // 1. Background & Track Surface
      ctx.fillStyle = isDark ? '#0d0e11' : '#f4f4f6';
      ctx.fillRect(0, 0, cw, ch);

      const roadGrad = ctx.createLinearGradient(trackLeft, 0, trackLeft + trackW, 0);
      if (isDark) {
        roadGrad.addColorStop(0, '#141518');
        roadGrad.addColorStop(0.5, '#191b20');
        roadGrad.addColorStop(1, '#141518');
      } else {
        roadGrad.addColorStop(0, '#f4f4f6');
        roadGrad.addColorStop(0.5, '#ffffff');
        roadGrad.addColorStop(1, '#f4f4f6');
      }
      ctx.fillStyle = roadGrad;
      ctx.fillRect(trackLeft, 0, trackW, ch);

      const scrollSpeed = sim.nitroTimer > 0 ? cfg.scrollSpeed + 220 : cfg.scrollSpeed;
      if (statusRef.current === 'playing') {
        sim.elapsed += dt;
        sim.scrollDist += scrollSpeed * dt;

        if (sim.nitroTimer > 0) {
          sim.nitroTimer = Math.max(0, sim.nitroTimer - dt);
        }

        if (cfg.hasLaneNarrowing) {
          if (sim.laneWarnTimer > 0) {
            sim.laneWarnTimer -= dt;
            if (sim.laneWarnTimer <= 0) {
              sim.laneWarnTimer = 0;
              sim.laneClosed = true;
              sim.lanePhaseTimer = 7.5;
              sim.bannerText = '3 LANES ACTIVE · LANE 4 CLOSED';
              sim.bannerTimer = 1.3;
              sim.shakeTimer = 0.14;

              racersRef.current.forEach((r) => {
                if (r.alive && r.lane >= 3) {
                  r.lane = 2;
                  r.roll = -0.11;
                  r.vy += 0.14;
                }
              });
            }
          } else {
            sim.lanePhaseTimer -= dt;
            if (sim.lanePhaseTimer <= 0) {
              if (!sim.laneClosed) {
                sim.laneWarnTimer = 2.0;
                sim.bannerText = 'WARNING · LANE 4 CLOSING';
                sim.bannerTimer = 1.8;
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
        boostPadsRef.current = boostPadsRef.current.filter((p) => p.y < ch + 80);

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
            sim.nitro = Math.min(100, sim.nitro + cfg.draftChargeRate * chargeMult * dt);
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
                r.lane = Math.max(0, Math.min(openLaneCount - 1, r.lane + step));
                r.roll = (r.lane - r.x) * 0.055;
              } else if (Math.random() < cfg.aiWeaveChance) {
                const delta = Math.random() < 0.5 ? -1 : 1;
                r.lane = Math.max(0, Math.min(openLaneCount - 1, r.lane + delta));
                r.roll = (r.lane - r.x) * 0.055;
              }
            }

            const targetY =
              r.aiBaseY +
              Math.sin(sim.elapsed * (1.0 + cfg.level * 0.06) + r.aiPhase) * 0.08;
            r.vy += (targetY - r.y) * cfg.aiSurgeStrength * dt;
          }

          const rx = trackLeft + (r.x + 0.5) * laneW;
          const ry = r.y * ch;

          if (cfg.laneNitroSpawn || cfg.hasGoldNitro) {
            for (const c of canistersRef.current) {
              if (c.collected) continue;
              const cx = trackLeft + (c.lane + 0.5) * laneW;
              if (Math.abs(cx - rx) < laneW * 0.48 && Math.abs(c.y - ry) < 46) {
                c.collected = true;
                if (r.isPlayer) {
                  const gain = c.isGold ? 85 : 40;
                  sim.nitro = Math.min(100, sim.nitro + gain);
                  r.slowTimer = 0;
                  r.vy -= c.isGold ? 0.36 : 0.25;
                  if (c.isGold) {
                    sim.bannerText = 'GOLD N2O · +85% NITRO';
                    sim.bannerTimer = 1.0;
                  }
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
              const px = trackLeft + (p.lane + 0.5) * laneW;
              if (Math.abs(px - rx) < laneW * 0.48 && Math.abs(p.y - ry) < 44) {
                p.triggeredBy.add(r.id);
                r.slowTimer = 0;
                r.boostPadTimer = 0.55;
                r.vy = Math.min(r.vy, -0.28);
              }
            }
          }

          if (cfg.hasBombs) {
            for (const b of bombsRef.current) {
              if (b.exploded) continue;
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
                  sim.shakeTimer = 0.18;
                  sim.bannerText = isBoosting
                    ? 'NITRO DEFLECTED BOMB!'
                    : 'BOMB HIT · BOOST TO RECOVER';
                  sim.bannerTimer = 1.0;
                }
                spawnBombBlast(bx, b.y, laneW);
              }
            }
          }

          r.y += r.vy * dt;
          r.vy *= Math.pow(0.18, dt);

          if (r.y < 0.14) {
            r.y = 0.14;
            r.vy = Math.max(0, r.vy);
          }
          if (r.y > 0.84) {
            r.y = 0.84;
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
            sim.shakeTimer = 0.2;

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

      // 2. Smooth, flicker-free red/white kerbs
      const kerbSegH = 36;
      const drawKerbStrip = (stripX: number) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(stripX, 0, kerbW, ch);
        ctx.clip();

        const firstIdx = Math.floor(-sim.scrollDist / kerbSegH) - 1;
        const lastIdx = Math.floor((ch - sim.scrollDist) / kerbSegH) + 1;

        for (let idx = firstIdx; idx <= lastIdx; idx++) {
          const segTop = idx * kerbSegH + sim.scrollDist;
          ctx.fillStyle =
            Math.abs(idx) % 2 === 0
              ? '#ef4444'
              : isDark
              ? '#e4e4e7'
              : '#ffffff';
          ctx.fillRect(stripX, segTop, kerbW, kerbSegH + 0.5);
        }
        ctx.restore();
      };

      drawKerbStrip(trackLeft - kerbW);
      drawKerbStrip(trackLeft + trackW);

      // 3. Lane 4 Warning / Closed Barrier Overlay (Levels 15+)
      const lane4Left = trackLeft + 3 * laneW;
      if (sim.laneWarnTimer > 0 && statusRef.current === 'playing') {
        const blink = Math.floor(now / 120) % 2 === 0;
        ctx.save();
        ctx.fillStyle = blink
          ? 'rgba(245, 158, 11, 0.22)'
          : 'rgba(239, 68, 68, 0.12)';
        ctx.fillRect(lane4Left, 0, laneW, ch);

        ctx.fillStyle = '#f59e0b';
        ctx.font = '800 10px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CLOSING', lane4Left + laneW / 2, ch * 0.45);
        ctx.restore();
      } else if (sim.laneClosed && statusRef.current === 'playing') {
        ctx.save();
        ctx.beginPath();
        ctx.rect(lane4Left, 0, laneW, ch);
        ctx.clip();

        ctx.fillStyle = isDark ? 'rgba(24, 24, 27, 0.92)' : 'rgba(228, 228, 231, 0.92)';
        ctx.fillRect(lane4Left, 0, laneW, ch);

        ctx.strokeStyle = 'rgba(239, 68, 68, 0.35)';
        ctx.lineWidth = 8;
        const stripeStep = 28;
        const offset = sim.scrollDist % stripeStep;
        for (let y = -laneW - stripeStep + offset; y < ch + laneW; y += stripeStep) {
          ctx.beginPath();
          ctx.moveTo(lane4Left - 10, y);
          ctx.lineTo(lane4Left + laneW + 10, y + laneW);
          ctx.stroke();
        }

        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lane4Left, 0);
        ctx.lineTo(lane4Left, ch);
        ctx.stroke();

        ctx.restore();
      }

      ctx.strokeStyle = isDark ? '#2e323b' : '#d4d4d8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(trackLeft, 0, trackW, ch);

      const dashPeriod = 40;
      const dashOffset = sim.scrollDist % dashPeriod;
      const dividerCount = sim.laneClosed ? 2 : TOTAL_LANES - 1;
      for (let i = 1; i <= dividerCount; i++) {
        const lx = trackLeft + i * laneW;
        ctx.save();
        ctx.strokeStyle = isDark
          ? 'rgba(255,255,255,0.14)'
          : 'rgba(24,24,27,0.14)';
        ctx.lineWidth = 2;
        ctx.setLineDash([20, 20]);
        ctx.lineDashOffset = -dashOffset;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, ch);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Elimination Zone
      const aliveNow = racersRef.current.filter((r) => r.alive);
      const sortedNow = [...aliveNow].sort((a, b) => a.y - b.y);
      const lastPlace = sortedNow[sortedNow.length - 1];
      const urgency = 1 - Math.max(0, Math.min(1, sim.elimTimer / cfg.elimInterval));
      const zoneTop = ch * (0.91 - urgency * 0.13);

      const zoneGrad = ctx.createLinearGradient(0, zoneTop, 0, ch);
      zoneGrad.addColorStop(0, 'rgba(239, 68, 68, 0.30)');
      zoneGrad.addColorStop(1, 'rgba(239, 68, 68, 0.07)');
      ctx.fillStyle = zoneGrad;
      ctx.fillRect(trackLeft, zoneTop, trackW, ch - zoneTop);

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(trackLeft, zoneTop);
      ctx.lineTo(trackLeft + trackW, zoneTop);
      ctx.stroke();

      ctx.fillStyle = '#ef4444';
      ctx.font = '800 10px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('ELIMINATION ZONE', trackLeft + 10, zoneTop + 15);
      ctx.textAlign = 'right';
      ctx.fillText(
        `0${Math.max(0, sim.elimTimer).toFixed(1)}s`,
        trackLeft + trackW - 10,
        zoneTop + 15
      );

      // 5. Glowing Floor Boost Pads
      boostPadsRef.current.forEach((p) => {
        if (sim.laneClosed && p.lane >= 3) return;
        const px = trackLeft + (p.lane + 0.5) * laneW;
        drawBoostPad(ctx, px, p.y, laneW, now);
      });

      // 6. Cartoon Nitro Canisters (Cyan & Gold)
      canistersRef.current.forEach((c) => {
        if (sim.laneClosed && c.lane >= 3) return;
        const cx = trackLeft + (c.lane + 0.5) * laneW;
        drawNitroCanister(ctx, cx, c.y, now, c.isGold);
      });

      // 7. Cartoonish Classic Black Bombs
      bombsRef.current.forEach((b) => {
        if (sim.laneClosed && b.lane >= 3) return;
        const bx = trackLeft + (b.lane + 0.5) * laneW;
        drawClassicBlackBomb(ctx, bx, b.y, now);
      });

      // 8. Drafting Slipstream Lines
      const player = aliveNow.find((r) => r.isPlayer);
      if (player && sim.drafting && statusRef.current === 'playing') {
        const px = trackLeft + (player.x + 0.5) * laneW;
        const py = player.y * ch;
        ctx.save();
        ctx.strokeStyle = 'rgba(14, 165, 233, 0.75)';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 10]);
        ctx.lineDashOffset = -(dashOffset * 1.6);
        ctx.beginPath();
        ctx.moveTo(px - 16, py - 82);
        ctx.lineTo(px - 16, py - 10);
        ctx.moveTo(px + 16, py - 82);
        ctx.lineTo(px + 16, py - 10);
        ctx.stroke();
        ctx.restore();
      }

      // 9. Eliminated Car Burnout Ghost
      ghostsRef.current.forEach((g) => {
        g.y += g.vy * rawDt;
        g.life -= rawDt * 1.45;
        if (g.life > 0) {
          ctx.save();
          ctx.translate(g.x, g.y);
          ctx.rotate(g.roll);
          ctx.globalAlpha = Math.max(0, g.life * 0.72);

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
              isDark,
              false
            );
          }

          ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
          ctx.fillRect(-g.targetW * 0.45, -4, g.targetW * 0.9, 8);
          ctx.restore();
        }
      });
      ghostsRef.current = ghostsRef.current.filter((g) => g.life > 0);

      // 10. Racers
      sortedNow.forEach((r) => {
        const cx = trackLeft + (r.x + 0.5) * laneW;
        const cy = r.y * ch;
        const isLast = lastPlace && r.id === lastPlace.id && aliveNow.length > 1;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(r.roll);

        if (r.isPlayer && sim.nitroTimer > 0) {
          const flameGrad = ctx.createLinearGradient(0, 22, 0, 82);
          flameGrad.addColorStop(0, 'rgba(56, 189, 248, 0.92)');
          flameGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = flameGrad;
          ctx.beginPath();
          ctx.moveTo(-15, 22);
          ctx.lineTo(15, 22);
          ctx.lineTo(0, 80 + Math.random() * 16);
          ctx.closePath();
          ctx.fill();
        } else if (r.boostPadTimer > 0) {
          const padFlame = ctx.createLinearGradient(0, 22, 0, 64);
          padFlame.addColorStop(0, 'rgba(250, 204, 21, 0.88)');
          padFlame.addColorStop(1, 'rgba(34, 211, 238, 0)');
          ctx.fillStyle = padFlame;
          ctx.beginPath();
          ctx.moveTo(-12, 22);
          ctx.lineTo(12, 22);
          ctx.lineTo(0, 62 + Math.random() * 12);
          ctx.closePath();
          ctx.fill();
        }

        if (!r.isPlayer && r.aiNitroTimer > 0) {
          const bossFlame = ctx.createLinearGradient(0, 22, 0, 76);
          bossFlame.addColorStop(0, 'rgba(249, 115, 22, 0.92)');
          bossFlame.addColorStop(0.5, 'rgba(239, 68, 68, 0.58)');
          bossFlame.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = bossFlame;
          ctx.beginPath();
          ctx.moveTo(-14, 22);
          ctx.lineTo(14, 22);
          ctx.lineTo(0, 74 + Math.random() * 14);
          ctx.closePath();
          ctx.fill();
        }

        ctx.fillStyle = isDark ? 'rgba(0,0,0,0.58)' : 'rgba(0,0,0,0.18)';
        ctx.beginPath();
        ctx.ellipse(0, 22, laneW * 0.39, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        const targetW = Math.min(laneW * 0.94, 124);

        if (r.sprite) {
          const ratio = r.sprite.height / r.sprite.width;
          const targetH = targetW * ratio;

          if (isLast && sim.elimTimer < 2.5 && Math.floor(now / 70) % 2 === 0) {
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
            isDark,
            r.isPlayer
          );
        }

        if (r.slowTimer > 0) {
          ctx.fillStyle = '#f97316';
          ctx.font = '800 9px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('SLOWED', 0, -targetW * 0.52);
        } else if (r.isPlayer) {
          ctx.fillStyle = sim.nitro >= 100 ? '#38bdf8' : '#0ea5e9';
          ctx.font = '800 9px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(
            sim.nitro >= 100 ? 'NITRO READY' : 'YOU',
            0,
            -targetW * 0.52
          );
        } else if (r.aiNitroTimer > 0) {
          ctx.fillStyle = '#f97316';
          ctx.font = '800 9px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('NITRO', 0, -targetW * 0.52);
        } else if (isLast && sim.elimTimer < 3) {
          ctx.fillStyle = '#ef4444';
          ctx.font = '800 9px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('AT RISK', 0, -targetW * 0.52);
        }

        ctx.restore();
      });

      // 11. Shockwave Rings & Sparks
      wavesRef.current.forEach((w) => {
        w.radius += (w.maxRadius - w.radius) * Math.min(1, rawDt * 8.5);
        w.life -= rawDt * 1.8;
        if (w.life > 0) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, w.life);
          ctx.strokeStyle = w.color;
          ctx.lineWidth = 2.5 * w.life;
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

      // 12. Status banner
      if (sim.bannerTimer > 0 && sim.bannerText) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, sim.bannerTimer);
        ctx.fillStyle = isDark ? 'rgba(10,10,10,0.88)' : 'rgba(255,255,255,0.94)';
        ctx.strokeStyle = isDark ? '#2e323b' : '#d4d4d8';
        ctx.lineWidth = 1.2;
        const bw = 285;
        const bh = 32;
        ctx.beginPath();
        ctx.roundRect(cw / 2 - bw / 2, 18, bw, bh, 999);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isDark ? '#ffffff' : '#171717';
        ctx.font = '700 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sim.bannerText, cw / 2, 34);
        ctx.restore();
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
    return () => cancelAnimationFrame(rafId);
  }, [recordLevelWin]);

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
          <div className="flex items-center gap-3 mb-2">
            <Flag className="w-7 h-7 text-neutral-900 dark:text-white" />
            <h1 className="text-4xl md:text-5xl font-bold text-neutral-900 dark:text-white tracking-tight">
              Eliminator Run
            </h1>
          </div>
          <p className="text-neutral-500 dark:text-neutral-400">
            20 stages · Outrun the zone to win prizes
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Game Stage */}
          <div className="lg:col-span-7 flex flex-col">
            {/* Compact Live HUD Strip */}
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2 mb-2.5 sm:mb-3">
              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-2.5 sm:px-3 py-2 sm:py-2.5">
                <p className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                  Level
                </p>
                <p className="text-base sm:text-lg font-black tabular-nums text-neutral-900 dark:text-white">
                  LV {currentLevel}
                  <span className="text-[11px] font-semibold text-neutral-400">
                    /{TOTAL_LEVELS}
                  </span>
                </p>
              </div>

              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-2.5 sm:px-3 py-2 sm:py-2.5">
                <p className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                  Position
                </p>
                <p className="text-base sm:text-lg font-black tabular-nums text-neutral-900 dark:text-white">
                  {isPlaying ? (
                    <>
                      P{hud.rank}
                      <span className="text-[11px] font-semibold text-neutral-400">
                        /{hud.aliveCount}
                      </span>
                    </>
                  ) : (
                    <span className="text-sm sm:text-base tracking-wider text-emerald-600 dark:text-emerald-400">
                      READY
                    </span>
                  )}
                </p>
              </div>

              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-2.5 sm:px-3 py-2 sm:py-2.5">
                <p className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                  Elimination
                </p>
                <p
                  className={`text-base sm:text-lg font-black tabular-nums ${
                    isPlaying && hud.countdown <= 2.2
                      ? 'text-red-500'
                      : 'text-neutral-900 dark:text-white'
                  }`}
                >
                  {(isPlaying ? hud.countdown : activeCfg.elimInterval).toFixed(1)}s
                </p>
              </div>

              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-2.5 sm:px-3 py-2 sm:py-2.5">
                <p className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                  {hud.slowed ? 'Slowed' : hud.activeLanes === 3 ? '3-Lane' : 'Nitro'}
                </p>
                <div className="flex items-center gap-1 mt-1">
                  <div className="flex-1 h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-100 ${
                        hud.slowed
                          ? 'bg-orange-500'
                          : hud.nitroActive
                          ? 'bg-sky-400'
                          : nitroReady
                          ? 'bg-sky-500'
                          : 'bg-neutral-900 dark:bg-white'
                      }`}
                      style={{ width: `${isPlaying ? (hud.nitroActive ? 100 : hud.nitro) : 0}%` }}
                    />
                  </div>
                  <span className="text-[10px] sm:text-[11px] font-bold tabular-nums text-neutral-700 dark:text-neutral-300">
                    {isPlaying ? (hud.nitroActive ? 'ON' : `${hud.nitro}%`) : '0%'}
                  </span>
                </div>
              </div>
            </div>

            {/* Canvas Wrapper */}
            <div
              ref={containerRef}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchEnd}
              className={`relative w-full h-[500px] sm:h-[620px] rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0d0e11] select-none ${
                status === 'playing' ? 'touch-none' : ''
              }`}
            >
              <canvas ref={canvasRef} className="w-full h-full block" />

              {/* CLEAN OPAQUE PADDOCK GARAGE OVERLAY (NO BLEED-THROUGH) */}
              {status === 'idle' && (
                <div className="absolute inset-0 bg-white dark:bg-[#0d0e11] flex flex-col justify-between p-4 sm:p-6">
                  {/* Top Bar: Active Telemetry Header + Segmented Tabs */}
                  <div className="w-full max-w-xl mx-auto shrink-0 space-y-3">
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-4 py-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span className="text-[10px] font-extrabold uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
                            LV {activeCfg.level} · {activeCfg.shortTag}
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
                                <span className="text-xs sm:text-sm font-black tracking-tight tabular-nums">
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

                              {/* Full-width Sticker Showcase without dark gray inner box */}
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
                <div className="absolute inset-0 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md flex flex-col items-center justify-center p-5 sm:p-6 text-center">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center mb-3 sm:mb-4">
                    <Trophy className="w-6 h-6 sm:w-7 sm:h-7" />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-1">
                    Level {currentLevel} Cleared · {user ? `${paddockWins}/${TOTAL_LEVELS} Levels` : 'Guest Run'}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-neutral-900 dark:text-white mb-2">
                    Victory
                  </h2>
                  <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 max-w-sm mb-5 sm:mb-6">
                    {!user ? (
                      <>
                        Great drive! Sign in or register to save your progress across all 20 levels and earn Polybag gifts +{' '}
                        <span className="font-mono font-bold text-neutral-900 dark:text-white">
                          {paddockPromoCode}
                        </span>{' '}
                        (10% off).
                      </>
                    ) : paddockDiscountUnlocked ? (
                      <>
                        All 20 levels conquered! Use{' '}
                        <span className="font-mono font-bold text-neutral-900 dark:text-white">
                          {paddockPromoCode}
                        </span>{' '}
                        for 10% off + 2× free random Polybags included with your next purchase.
                      </>
                    ) : paddockDoublePolybagUnlocked ? (
                      <>
                        2× free random Polybag gifts with your next purchase are unlocked! Clear Level 20 to unlock{' '}
                        <span className="font-mono font-bold text-neutral-900 dark:text-white">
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
                        className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
                      >
                        <span>Next: Level {currentLevel + 1}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startRace(currentLevel)}
                        className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Play Again
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={returnToGarage}
                      className="inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Garage
                    </button>

                    {!user && (
                      <button
                        type="button"
                        onClick={() => setAuthModalOpen(true)}
                        className="inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-full bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider hover:bg-emerald-500 transition-colors"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Register / Sign In
                      </button>
                    )}

                    {(paddockPolybagUnlocked || paddockDiscountUnlocked) && (
                      <button
                        type="button"
                        onClick={openCart}
                        className="inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-full bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider hover:bg-emerald-500 transition-colors"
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
                <div className="absolute inset-0 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md flex flex-col items-center justify-center p-5 sm:p-6 text-center">
                  <p className="text-xs font-bold uppercase tracking-widest text-red-500 mb-1">
                    Level {currentLevel} · Eliminated
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-neutral-900 dark:text-white mb-2">
                    Caught By The Zone
                  </h2>
                  <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 max-w-xs mb-5 sm:mb-6">
                    Draft behind rivals to charge Nitro, or fire Nitro / hit Boost Pads to recover from black bombs.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => startRace(currentLevel)}
                      className="inline-flex items-center gap-2 px-6 sm:px-7 py-3 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Try Again
                    </button>
                    <button
                      type="button"
                      onClick={returnToGarage}
                      className="inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Garage
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Active Gameplay Touch / Controls Bar (shown only while racing) */}
            {isPlaying && (
              <div className="mt-2.5 sm:mt-3 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => shiftPlayerLane(-1)}
                  className="py-3 sm:py-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center gap-1 text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white active:scale-95 transition-all"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Left
                </button>

                <button
                  type="button"
                  onClick={triggerNitro}
                  disabled={!nitroReady}
                  className={`py-3 sm:py-3.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider active:scale-95 transition-all ${
                    nitroReady
                      ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/25'
                      : 'bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-400'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  {hud.nitroActive ? 'Nitro On' : nitroReady ? 'Fire Nitro' : `Nitro ${hud.nitro}%`}
                </button>

                <button
                  type="button"
                  onClick={() => shiftPlayerLane(1)}
                  className="py-3 sm:py-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center gap-1 text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white active:scale-95 transition-all"
                >
                  Right
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Right Info, Rewards & Visual Mechanics Guide Column */}
          <div className="lg:col-span-5 space-y-4">
            {/* Paddock Rewards Card */}
            <div className="rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Paddock Rewards
                </span>
                <span className="text-xs font-bold tabular-nums text-neutral-900 dark:text-white">
                  {user ? `${paddockWins}/${TOTAL_LEVELS} Cleared` : 'Guest Mode'}
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden mb-4">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{
                    width: `${user ? Math.min(100, (paddockWins / TOTAL_LEVELS) * 100) : 0}%`,
                  }}
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-neutral-900 dark:text-white">
                      Garage Unlocks · {unlockedCarCount}/20 Cars
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Higher car numbers offer slightly stronger pace & Nitro efficiency.
                    </p>
                  </div>
                  <span className="text-[11px] font-bold tabular-nums text-neutral-400 shrink-0">
                    {unlockedCarCount}/20
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                  <div>
                    <p className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                      <Gift className="w-3.5 h-3.5 text-emerald-500" />
                      Level 10 · 1× Random Polybag
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Comes with your next purchase (not instant).
                    </p>
                  </div>
                  {paddockPolybagUnlocked ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <span className="text-[11px] font-bold tabular-nums text-neutral-400 shrink-0">
                      {user ? `${Math.min(paddockWins, 10)}/10` : '0/10'}
                    </span>
                  )}
                </div>

                <div className="flex items-start justify-between gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                  <div>
                    <p className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                      <Gift className="w-3.5 h-3.5 text-emerald-500" />
                      Level 15 · 2× Random Polybags
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      2 random Polybag gifts come with your next purchase.
                    </p>
                  </div>
                  {paddockDoublePolybagUnlocked ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <span className="text-[11px] font-bold tabular-nums text-neutral-400 shrink-0">
                      {user ? `${Math.min(paddockWins, 15)}/15` : '0/15'}
                    </span>
                  )}
                </div>

                <div className="flex items-start justify-between gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                  <div>
                    <p className="text-sm font-bold text-neutral-900 dark:text-white">
                      Level 20 · 10% Off
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Unlocks code{' '}
                      <span className="font-mono font-bold text-neutral-900 dark:text-white">
                        {paddockPromoCode}
                      </span>{' '}
                      at checkout.
                    </p>
                  </div>
                  {paddockDiscountUnlocked ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <span className="text-[11px] font-bold tabular-nums text-neutral-400 shrink-0">
                      {user ? `${Math.min(paddockWins, 20)}/20` : '0/20'}
                    </span>
                  )}
                </div>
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
                    className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    View in Cart
                  </button>
                )}
              </div>
            </div>

            {/* HOW TO PLAY + TRACK MECHANICS WITH VISUAL ICONS */}
            <div className="rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 sm:p-5 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                How To Play & Track Mechanics
              </h3>

              {/* Controls Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-3">
                  <p className="font-bold text-neutral-900 dark:text-white mb-1">
                    Desktop Controls
                  </p>
                  <p className="text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    <kbd className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 font-mono text-[10px]">←</kbd>{' '}
                    <kbd className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 font-mono text-[10px]">→</kbd> or{' '}
                    <kbd className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 font-mono text-[10px]">A</kbd>/
                    <kbd className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 font-mono text-[10px]">D</kbd> to steer ·{' '}
                    <kbd className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 font-mono text-[10px]">Space</kbd> for Nitro.
                  </p>
                </div>

                <div className="rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-3">
                  <p className="font-bold text-neutral-900 dark:text-white mb-1">
                    Mobile Controls
                  </p>
                  <p className="text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    Swipe left / right (1 lane per swipe) · <strong>Long-hold</strong> track at 100% to fire Nitro.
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
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-500">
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
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-400">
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
                  <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shrink-0">
                    <CanisterLegendSvg isGold={true} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-neutral-900 dark:text-white">
                        Gold 2X N2O Canister
                      </p>
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400">
                        LV 13+
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      Spawns between bombs — grants <strong>+85% Nitro</strong> and a strong forward burst.
                    </p>
                  </div>
                </div>

                {/* 4. Boost Pad Strip */}
                <div className="flex items-center gap-3 rounded-xl bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-2.5">
                  <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center shrink-0">
                    <BoostPadLegendSvg />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-neutral-900 dark:text-white">
                        Floor Boost Pad
                      </p>
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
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
                  <div className="w-10 h-10 rounded-lg bg-orange-500/10 border border-orange-500/25 flex items-center justify-center shrink-0">
                    <BombLegendSvg />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-neutral-900 dark:text-white">
                        Black Bomb Hazard
                      </p>
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-600 dark:text-orange-400">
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
                  <div className="w-10 h-10 rounded-lg bg-red-500/10 border border-red-500/25 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5 text-red-500" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-neutral-900 dark:text-white">
                        3-Lane Track Squeeze
                      </p>
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-red-500/15 text-red-600 dark:text-red-400">
                        LV 15+
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      After a 2s warning, Lane 4 closes temporarily and forces all racers into 3 lanes.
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

            <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-1">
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
