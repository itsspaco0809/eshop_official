import { useEffect, useRef, useState, useCallback } from 'react';
import {
  Flag,
  Zap,
  Volume2,
  VolumeX,
  RotateCcw,
  Trophy,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react';
import { useTheme } from '@/lib/theme';
import { useCart } from '@/lib/cart';
import { Link } from '@/lib/router';

/* =========================================================
   GITHUB WEBP ASSET CONFIG (0.webp – 20.webp)
   ========================================================= */

const GITHUB_STICKER_BASE_URL =
  'https://raw.githubusercontent.com/itsspaco0809/scitem-images/main/stroke_webp';

interface CarSpec {
  id: string;
  name: string;
  file: string;
  accent: string;
}

const CAR_ROSTER: CarSpec[] = [
  { id: 'car-0', name: 'Spec #00', file: '0.webp', accent: '#1d4ed8' },
  { id: 'car-1', name: 'Spec #01', file: '1.webp', accent: '#0284c7' },
  { id: 'car-2', name: 'Spec #02', file: '2.webp', accent: '#dc2626' },
  { id: 'car-3', name: 'Spec #03', file: '3.webp', accent: '#1e3a8a' },
  { id: 'car-4', name: 'Spec #04', file: '4.webp', accent: '#ca8a04' },
  { id: 'car-5', name: 'Spec #05', file: '5.webp', accent: '#525252' },
  { id: 'car-6', name: 'Spec #06', file: '6.webp', accent: '#b91c1c' },
  { id: 'car-7', name: 'Spec #07', file: '7.webp', accent: '#991b1b' },
  { id: 'car-8', name: 'Spec #08', file: '8.webp', accent: '#15803d' },
  { id: 'car-9', name: 'Spec #09', file: '9.webp', accent: '#404040' },
  { id: 'car-10', name: 'Spec #10', file: '10.webp', accent: '#ea580c' },
  { id: 'car-11', name: 'Spec #11', file: '11.webp', accent: '#7f1d1d' },
  { id: 'car-12', name: 'Spec #12', file: '12.webp', accent: '#262626' },
  { id: 'car-13', name: 'Spec #13', file: '13.webp', accent: '#2563eb' },
  { id: 'car-14', name: 'Spec #14', file: '14.webp', accent: '#dc2626' },
  { id: 'car-15', name: 'Spec #15', file: '15.webp', accent: '#525252' },
  { id: 'car-16', name: 'Spec #16', file: '16.webp', accent: '#059669' },
  { id: 'car-17', name: 'Spec #17', file: '17.webp', accent: '#7c3aed' },
  { id: 'car-18', name: 'Spec #18', file: '18.webp', accent: '#f97316' },
  { id: 'car-19', name: 'Spec #19', file: '19.webp', accent: '#e11d48' },
  { id: 'car-20', name: 'Spec #20', file: '20.webp', accent: '#0ea5e9' },
];

/* =========================================================
   TYPES
   ========================================================= */

type GameStatus = 'idle' | 'playing' | 'won' | 'eliminated';

interface Racer {
  id: string;
  name: string;
  isPlayer: boolean;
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
}

interface NitroPad {
  id: number;
  lane: number;
  y: number;
  collected: boolean;
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  life: number;
  color: string;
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
   CARTOON NITRO CANISTER CANVAS ICON
   ========================================================= */

function drawNitroCanister(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number
) {
  const bob = Math.sin(time * 0.006) * 3;
  const pulse = 0.85 + Math.sin(time * 0.009) * 0.15;

  ctx.save();
  ctx.translate(x, y + bob);

  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
  glow.addColorStop(0, `rgba(14, 165, 233, ${0.42 * pulse})`);
  glow.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(-0.18);

  // Red valve top
  ctx.fillStyle = '#ef4444';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-6, -24, 12, 5, 2);
  ctx.fill();
  ctx.stroke();

  // Silver neck collar
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.roundRect(-4.5, -19, 9, 5, 1.5);
  ctx.fill();
  ctx.stroke();

  // Blue cylinder body
  const bodyGrad = ctx.createLinearGradient(-11, 0, 11, 0);
  bodyGrad.addColorStop(0, '#0284c7');
  bodyGrad.addColorStop(0.35, '#38bdf8');
  bodyGrad.addColorStop(0.75, '#0ea5e9');
  bodyGrad.addColorStop(1, '#0369a1');

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(-11, -14, 22, 32, 7);
  ctx.fill();
  ctx.stroke();

  // Gloss highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.beginPath();
  ctx.roundRect(-7.5, -10, 3.5, 24, 2);
  ctx.fill();

  // Cartoon yellow lightning bolt
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(2, -9);
  ctx.lineTo(-5, 1);
  ctx.lineTo(0, 1);
  ctx.lineTo(-2, 11);
  ctx.lineTo(6, -1);
  ctx.lineTo(1, -1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // N2O label
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 7px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N2O', 0, 14);

  ctx.restore();
}

/* =========================================================
   PROCEDURAL WEB AUDIO SFX
   ========================================================= */

function createAudioEngine() {
  let ctx: AudioContext | null = null;

  const ensure = () => {
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const tone = (
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    vol: number
  ) => {
    const c = ensure();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, endFreq),
      c.currentTime + dur
    );
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur);
  };

  return {
    laneShift: () => tone(240, 390, 0.07, 'triangle', 0.08),
    nitroPickup: () => {
      tone(520, 960, 0.14, 'sine', 0.12);
      setTimeout(() => tone(780, 1280, 0.12, 'triangle', 0.09), 50);
    },
    nitroFire: () => tone(180, 680, 0.34, 'sawtooth', 0.11),
    tick: (urgent: boolean) =>
      tone(urgent ? 880 : 540, urgent ? 880 : 540, 0.05, 'square', 0.05),
    shatter: () => {
      tone(160, 36, 0.35, 'sawtooth', 0.16);
      tone(420, 90, 0.25, 'square', 0.09);
    },
    win: () => {
      tone(523.25, 523.25, 0.12, 'triangle', 0.12);
      setTimeout(() => tone(659.25, 659.25, 0.12, 'triangle', 0.12), 110);
      setTimeout(() => tone(783.99, 1046.5, 0.3, 'triangle', 0.14), 220);
    },
  };
}

/* =========================================================
   MAIN COMPONENT
   ========================================================= */

const LANES = 4;
const ELIM_INTERVAL = 7.0;

export default function EliminatorRun() {
  const { theme } = useTheme();
  const { openCart, unlockPaddockReward, paddockRewardUnlocked } = useCart();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<ReturnType<typeof createAudioEngine> | null>(null);
  const spritesRef = useRef<Record<string, HTMLCanvasElement>>({});

  const [status, setStatus] = useState<GameStatus>('idle');
  const [selectedCarIdx, setSelectedCarIdx] = useState(0);
  const [muted, setMuted] = useState(false);

  const [hud, setHud] = useState({
    rank: 1,
    aliveCount: 6,
    countdown: ELIM_INTERVAL,
    nitro: 0,
    nitroActive: false,
    drafting: false,
    speedKmh: 250,
    elapsed: 0,
  });

  const statusRef = useRef<GameStatus>('idle');
  const mutedRef = useRef(false);
  const themeRef = useRef(theme);
  const racersRef = useRef<Racer[]>([]);
  const padsRef = useRef<NitroPad[]>([]);
  const shardsRef = useRef<Shard[]>([]);
  const simRef = useRef({
    roadOffset: 0,
    elimTimer: ELIM_INTERVAL,
    lastWholeSec: Math.ceil(ELIM_INTERVAL),
    nitro: 35,
    nitroTimer: 0,
    drafting: false,
    elapsed: 0,
    padId: 1,
    padSpawnTimer: 0.8,
    slowMoTimer: 0,
    shakeTimer: 0,
    bannerText: '',
    bannerTimer: 0,
  });

  // Strict 1-lane-per-swipe touch refs
  const touchRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    swipeConsumed: false,
  });

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    audioRef.current = createAudioEngine();
  }, []);

  // Preload all 21 GitHub WebP stickers (0.webp – 20.webp)
  useEffect(() => {
    CAR_ROSTER.forEach((car) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          spritesRef.current[car.id] = tightCropAlpha(img);
        } catch {
          // Fallback gracefully if canvas is tainted
        }
      };
      img.src = `${GITHUB_STICKER_BASE_URL}/${car.file}`;
    });
  }, []);

  const shiftPlayerLane = useCallback((delta: number) => {
    if (statusRef.current !== 'playing') return;
    const player = racersRef.current.find((r) => r.isPlayer && r.alive);
    if (!player) return;

    const nextLane = Math.max(0, Math.min(LANES - 1, player.lane + delta));
    if (nextLane !== player.lane) {
      player.lane = nextLane;
      player.roll = delta > 0 ? 0.075 : -0.075;
      if (!mutedRef.current) audioRef.current?.laneShift();
    }
  }, []);

  const triggerNitro = useCallback(() => {
    if (statusRef.current !== 'playing') return;
    if (simRef.current.nitro < 100 || simRef.current.nitroTimer > 0) return;

    simRef.current.nitro = 0;
    simRef.current.nitroTimer = 2.6;
    simRef.current.shakeTimer = 0.18;
    if (!mutedRef.current) audioRef.current?.nitroFire();
  }, []);

  const startRace = useCallback(() => {
    const playerSpec = CAR_ROSTER[selectedCarIdx] || CAR_ROSTER[0];
    const pool = CAR_ROSTER.filter((_, idx) => idx !== selectedCarIdx);
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 5);
    const lineup = [playerSpec, ...shuffled];

    // Balanced grid: player starts mid-pack, AI spread from front to back
    const startSlots = [
      { lane: 1, y: 0.48, baseY: 0.48 },
      { lane: 2, y: 0.34, baseY: 0.34 },
      { lane: 0, y: 0.42, baseY: 0.44 },
      { lane: 3, y: 0.54, baseY: 0.55 },
      { lane: 1, y: 0.62, baseY: 0.63 },
      { lane: 2, y: 0.69, baseY: 0.70 },
    ];

    racersRef.current = lineup.map((spec, idx) => ({
      id: spec.id,
      name: spec.name,
      isPlayer: idx === 0,
      lane: startSlots[idx].lane,
      x: startSlots[idx].lane,
      y: startSlots[idx].y,
      vy: 0,
      roll: 0,
      alive: true,
      accent: spec.accent,
      sprite: spritesRef.current[spec.id] || null,
      aiTimer: 0.8 + Math.random() * 1.4,
      aiBaseY: startSlots[idx].baseY,
      aiPhase: Math.random() * Math.PI * 2,
    }));

    padsRef.current = [];
    shardsRef.current = [];
    simRef.current = {
      roadOffset: 0,
      elimTimer: ELIM_INTERVAL,
      lastWholeSec: Math.ceil(ELIM_INTERVAL),
      nitro: 35,
      nitroTimer: 0,
      drafting: false,
      elapsed: 0,
      padId: 1,
      padSpawnTimer: 0.75,
      slowMoTimer: 0,
      shakeTimer: 0,
      bannerText: 'RACE LIVE',
      bannerTimer: 1.1,
    };

    statusRef.current = 'playing';
    setStatus('playing');
  }, [selectedCarIdx]);

  const returnToGarage = useCallback(() => {
    statusRef.current = 'idle';
    setStatus('idle');
  }, []);

  // Keyboard controls (PC)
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

  // Main 60fps Canvas Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const getTrackMetrics = (w: number, h: number) => {
      const trackW = Math.min(w - 24, 500);
      const trackLeft = (w - trackW) / 2;
      const laneW = trackW / LANES;
      return { trackW, trackLeft, laneW, h };
    };

    const spawnShatter = (x: number, y: number, color: string) => {
      for (let i = 0; i < 26; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 70 + Math.random() * 240;
        shardsRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 4 + Math.random() * 9,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 12,
          life: 1,
          color: i % 3 === 0 ? '#ef4444' : color,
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
      const ch = Math.max(420, Math.floor(rect.height));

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
      const dt = sim.slowMoTimer > 0 ? rawDt * 0.35 : rawDt;
      if (sim.slowMoTimer > 0) sim.slowMoTimer = Math.max(0, sim.slowMoTimer - rawDt);
      if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - rawDt);
      if (sim.bannerTimer > 0) sim.bannerTimer = Math.max(0, sim.bannerTimer - rawDt);

      const { trackW, trackLeft, laneW } = getTrackMetrics(cw, ch);

      if (sim.shakeTimer > 0) {
        const mag = sim.shakeTimer * 16;
        ctx.translate(
          (Math.random() - 0.5) * mag,
          (Math.random() - 0.5) * mag
        );
      }

      // 1. Background & Track
      ctx.fillStyle = isDark ? '#0a0a0a' : '#fafafa';
      ctx.fillRect(0, 0, cw, ch);

      ctx.fillStyle = isDark ? '#121212' : '#ffffff';
      ctx.fillRect(trackLeft, 0, trackW, ch);

      const scrollSpeed = sim.nitroTimer > 0 ? 760 : 500;
      if (statusRef.current === 'playing') {
        sim.elapsed += dt;
        sim.roadOffset = (sim.roadOffset + scrollSpeed * dt) % 80;

        if (sim.nitroTimer > 0) {
          sim.nitroTimer = Math.max(0, sim.nitroTimer - dt);
        }

        // Spawn Nitro canisters more frequently so player can reliably climb
        sim.padSpawnTimer -= dt;
        if (sim.padSpawnTimer <= 0) {
          sim.padSpawnTimer = 0.95 + Math.random() * 0.55;
          padsRef.current.push({
            id: sim.padId++,
            lane: Math.floor(Math.random() * LANES),
            y: -40,
            collected: false,
          });
        }

        padsRef.current.forEach((pad) => {
          pad.y += scrollSpeed * dt;
        });
        padsRef.current = padsRef.current.filter(
          (p) => !p.collected && p.y < ch + 60
        );

        const aliveRacers = racersRef.current.filter((r) => r.alive);
        const player = aliveRacers.find((r) => r.isPlayer);

        // Player drafting & balanced pace
        sim.drafting = false;
        if (player) {
          for (const other of aliveRacers) {
            if (other.isPlayer) continue;
            const sameLane = Math.abs(other.x - player.x) < 0.45;
            const dy = player.y - other.y;
            if (sameLane && dy > 0.07 && dy < 0.26) {
              sim.drafting = true;
              break;
            }
          }

          if (sim.drafting && sim.nitroTimer <= 0) {
            sim.nitro = Math.min(100, sim.nitro + 42 * dt);
            player.vy -= 0.28 * dt;
          }

          if (sim.nitroTimer > 0) {
            player.vy -= 0.65 * dt;
          } else {
            // Very gentle drift so player doesn't get left behind automatically
            player.vy += 0.015 * dt;
          }
        }

        // Update all racers
        aliveRacers.forEach((r) => {
          if (!r.sprite && spritesRef.current[r.id]) {
            r.sprite = spritesRef.current[r.id];
          }

          const laneDiff = r.lane - r.x;
          r.x += laneDiff * Math.min(1, dt * 15);
          r.roll *= Math.pow(0.08, dt);

          if (!r.isPlayer) {
            r.aiTimer -= dt;
            if (r.aiTimer <= 0) {
              r.aiTimer = 0.9 + Math.random() * 1.3;
              const nearPad = padsRef.current.find(
                (p) => p.y > 0 && p.y < r.y * ch && r.y * ch - p.y < 200
              );
              // AI only goes for Nitro ~35% of the time so player has fair shots
              if (nearPad && Math.random() < 0.35) {
                const step = Math.sign(nearPad.lane - r.lane);
                r.lane = Math.max(0, Math.min(LANES - 1, r.lane + step));
              } else if (Math.random() < 0.6) {
                const delta = Math.random() < 0.5 ? -1 : 1;
                r.lane = Math.max(0, Math.min(LANES - 1, r.lane + delta));
              }
              r.roll = (r.lane - r.x) * 0.055;
            }

            // AI oscillates smoothly around its assigned pack slot
            const targetY =
              r.aiBaseY + Math.sin(sim.elapsed * 1.15 + r.aiPhase) * 0.08;
            r.vy += (targetY - r.y) * 0.35 * dt;
          }

          // Check Nitro canister pickup
          const rx = trackLeft + (r.x + 0.5) * laneW;
          const ry = r.y * ch;
          for (const pad of padsRef.current) {
            if (pad.collected) continue;
            const px = trackLeft + (pad.lane + 0.5) * laneW;
            if (Math.abs(px - rx) < laneW * 0.48 && Math.abs(pad.y - ry) < 46) {
              pad.collected = true;
              r.vy -= r.isPlayer ? 0.34 : 0.10;
              if (r.isPlayer) {
                sim.nitro = Math.min(100, sim.nitro + 45);
                if (!mutedRef.current) audioRef.current?.nitroPickup();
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

        // Soft car-to-car bump resolution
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

        // Elimination countdown
        sim.elimTimer -= dt;
        const whole = Math.ceil(sim.elimTimer);
        if (whole !== sim.lastWholeSec && whole > 0 && whole <= 3) {
          sim.lastWholeSec = whole;
          if (!mutedRef.current) audioRef.current?.tick(whole === 1);
        }

        if (sim.elimTimer <= 0) {
          const sorted = [...aliveRacers].sort((a, b) => a.y - b.y);
          const victim = sorted[sorted.length - 1];
          if (victim) {
            victim.alive = false;
            const vx = trackLeft + (victim.x + 0.5) * laneW;
            const vy = victim.y * ch;
            spawnShatter(vx, vy, victim.accent);
            sim.slowMoTimer = 0.42;
            sim.shakeTimer = 0.25;
            if (!mutedRef.current) audioRef.current?.shatter();

            if (victim.isPlayer) {
              statusRef.current = 'eliminated';
              setStatus('eliminated');
            } else {
              const remaining = racersRef.current.filter((r) => r.alive);
              if (remaining.length <= 1) {
                statusRef.current = 'won';
                setStatus('won');
                unlockPaddockReward();
                if (!mutedRef.current) audioRef.current?.win();
              } else {
                sim.elimTimer = ELIM_INTERVAL;
                sim.lastWholeSec = Math.ceil(ELIM_INTERVAL);
                sim.bannerText = `${victim.name.toUpperCase()} ELIMINATED`;
                sim.bannerTimer = 1.6;
              }
            }
          }
        }
      } else {
        sim.roadOffset = (sim.roadOffset + 150 * rawDt) % 80;
      }

      // 2. Track borders & lane hairlines
      ctx.strokeStyle = isDark ? '#262626' : '#e5e5e5';
      ctx.lineWidth = 1;
      ctx.strokeRect(trackLeft + 0.5, 0, trackW - 1, ch);

      for (let i = 1; i < LANES; i++) {
        const lx = trackLeft + i * laneW;
        ctx.save();
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
        ctx.setLineDash([18, 22]);
        ctx.lineDashOffset = -sim.roadOffset;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, ch);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.16)';
      for (let y = (sim.roadOffset % 40) - 40; y < ch; y += 40) {
        ctx.fillRect(trackLeft + 3, y, 5, 1);
        ctx.fillRect(trackLeft + trackW - 8, y, 5, 1);
      }

      // 3. Elimination Zone
      const aliveNow = racersRef.current.filter((r) => r.alive);
      const sortedNow = [...aliveNow].sort((a, b) => a.y - b.y);
      const lastPlace = sortedNow[sortedNow.length - 1];
      const urgency = 1 - Math.max(0, Math.min(1, sim.elimTimer / ELIM_INTERVAL));
      const zoneTop = ch * (0.91 - urgency * 0.13);

      const zoneGrad = ctx.createLinearGradient(0, zoneTop, 0, ch);
      zoneGrad.addColorStop(0, 'rgba(239, 68, 68, 0.28)');
      zoneGrad.addColorStop(1, 'rgba(239, 68, 68, 0.06)');
      ctx.fillStyle = zoneGrad;
      ctx.fillRect(trackLeft, zoneTop, trackW, ch - zoneTop);

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(trackLeft, zoneTop);
      ctx.lineTo(trackLeft + trackW, zoneTop);
      ctx.stroke();

      ctx.fillStyle = '#ef4444';
      ctx.font = '700 10px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('ELIMINATION ZONE', trackLeft + 12, zoneTop + 15);
      ctx.textAlign = 'right';
      ctx.fillText(
        `0${Math.max(0, sim.elimTimer).toFixed(1)}s`,
        trackLeft + trackW - 12,
        zoneTop + 15
      );

      // 4. Cartoon Nitro Canisters
      padsRef.current.forEach((pad) => {
        const px = trackLeft + (pad.lane + 0.5) * laneW;
        drawNitroCanister(ctx, px, pad.y, now);
      });

      // 5. Drafting Slipstream Lines
      const player = aliveNow.find((r) => r.isPlayer);
      if (player && sim.drafting && statusRef.current === 'playing') {
        const px = trackLeft + (player.x + 0.5) * laneW;
        const py = player.y * ch;
        ctx.save();
        ctx.strokeStyle = 'rgba(14, 165, 233, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 10]);
        ctx.lineDashOffset = -sim.roadOffset * 1.5;
        ctx.beginPath();
        ctx.moveTo(px - 14, py - 70);
        ctx.lineTo(px - 14, py - 10);
        ctx.moveTo(px + 14, py - 70);
        ctx.lineTo(px + 14, py - 10);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Racers
      sortedNow.forEach((r) => {
        const cx = trackLeft + (r.x + 0.5) * laneW;
        const cy = r.y * ch;
        const isLast = lastPlace && r.id === lastPlace.id && aliveNow.length > 1;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(r.roll);

        if (r.isPlayer && sim.nitroTimer > 0) {
          const flameGrad = ctx.createLinearGradient(0, 18, 0, 68);
          flameGrad.addColorStop(0, 'rgba(56, 189, 248, 0.85)');
          flameGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = flameGrad;
          ctx.beginPath();
          ctx.moveTo(-12, 20);
          ctx.lineTo(12, 20);
          ctx.lineTo(0, 66 + Math.random() * 14);
          ctx.closePath();
          ctx.fill();
        }

        ctx.fillStyle = isDark ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.16)';
        ctx.beginPath();
        ctx.ellipse(0, 18, laneW * 0.34, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        const targetW = Math.min(laneW * 0.82, 96);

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
            targetW * 0.56,
            targetW * 0.92,
            r.accent,
            isDark,
            r.isPlayer
          );
        }

        if (r.isPlayer) {
          ctx.fillStyle = '#0ea5e9';
          ctx.font = '800 9px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('YOU', 0, -targetW * 0.48);
        } else if (isLast && sim.elimTimer < 3) {
          ctx.fillStyle = '#ef4444';
          ctx.font = '800 9px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('AT RISK', 0, -targetW * 0.48);
        }

        ctx.restore();
      });

      // 7. Shatter shards
      shardsRef.current.forEach((s) => {
        s.x += s.vx * rawDt;
        s.y += s.vy * rawDt;
        s.rot += s.vrot * rawDt;
        s.life -= rawDt * 1.6;
        if (s.life > 0) {
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rot);
          ctx.globalAlpha = Math.max(0, s.life);
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(-s.size / 2, -s.size / 2, s.size, s.size);
          ctx.restore();
        }
      });
      shardsRef.current = shardsRef.current.filter((s) => s.life > 0);

      // 8. Status banner
      if (sim.bannerTimer > 0 && sim.bannerText) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, sim.bannerTimer);
        ctx.fillStyle = isDark ? 'rgba(10,10,10,0.85)' : 'rgba(255,255,255,0.92)';
        ctx.strokeStyle = isDark ? '#262626' : '#e5e5e5';
        ctx.lineWidth = 1;
        const bw = 240;
        const bh = 32;
        ctx.beginPath();
        ctx.roundRect(cw / 2 - bw / 2, 22, bw, bh, 999);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isDark ? '#ffffff' : '#171717';
        ctx.font = '700 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sim.bannerText, cw / 2, 38);
        ctx.restore();
      }

      ctx.restore();

      hudSyncAccum += rawDt;
      if (hudSyncAccum >= 0.065) {
        hudSyncAccum = 0;
        const pIdx = sortedNow.findIndex((r) => r.isPlayer);
        setHud({
          rank: pIdx >= 0 ? pIdx + 1 : aliveNow.length,
          aliveCount: aliveNow.length,
          countdown: Math.max(0, sim.elimTimer),
          nitro: Math.round(sim.nitro),
          nitroActive: sim.nitroTimer > 0,
          drafting: sim.drafting,
          speedKmh: sim.nitroTimer > 0 ? 348 : sim.drafting ? 292 : 254,
          elapsed: sim.elapsed,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [unlockPaddockReward]);

  // Strict 1-lane-per-swipe touch handlers
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (statusRef.current !== 'playing') return;
    const t = e.touches[0];
    if (!t) return;
    touchRef.current = {
      active: true,
      startX: t.clientX,
      startY: t.clientY,
      swipeConsumed: false,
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
      shiftPlayerLane(dx > 0 ? 1 : -1);
      touchRef.current.swipeConsumed = true;
    }
  };

  const handleTouchEnd = () => {
    touchRef.current.active = false;
    touchRef.current.swipeConsumed = false;
  };

  const nitroReady = hud.nitro >= 100 && !hud.nitroActive;

  return (
    <div className="min-h-[100dvh] bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-50 pt-24 min-[1536px]:pt-32 pb-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="bg-grain pointer-events-none fixed inset-0 opacity-20 dark:opacity-15" />

      <div className="max-w-5xl mx-auto relative z-10">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-[11px] font-bold uppercase tracking-widest text-neutral-600 dark:text-neutral-400 mb-2 relative overflow-hidden">
              <Flag className="w-3.5 h-3.5 text-neutral-900 dark:text-white" />
              <span>LCP.works Paddock</span>
              <span className="kits-exclusive-sweep absolute inset-y-0 bg-white/40 pointer-events-none" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight uppercase text-neutral-900 dark:text-white">
              Eliminator Run
            </h1>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
              Outrun the elimination zone, grab Nitro canisters, and finish P1 to unlock 10% off your cart.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="p-2.5 rounded-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors"
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={openCart}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Cart</span>
            </button>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Game Stage */}
          <div className="lg:col-span-8 flex flex-col">
            {/* Live HUD Strip */}
            <div className="grid grid-cols-4 gap-2 mb-3">
              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                  Position
                </p>
                <p className="text-lg font-black tabular-nums text-neutral-900 dark:text-white">
                  P{hud.rank}
                  <span className="text-xs font-semibold text-neutral-400">
                    /{hud.aliveCount}
                  </span>
                </p>
              </div>

              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                  Elimination
                </p>
                <p
                  className={`text-lg font-black tabular-nums ${
                    hud.countdown <= 2.2
                      ? 'text-red-500'
                      : 'text-neutral-900 dark:text-white'
                  }`}
                >
                  {hud.countdown.toFixed(1)}s
                </p>
              </div>

              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                  Speed
                </p>
                <p className="text-lg font-black tabular-nums text-neutral-900 dark:text-white">
                  {hud.speedKmh}
                  <span className="text-[10px] font-semibold text-neutral-400 ml-0.5">
                    km/h
                  </span>
                </p>
              </div>

              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                  Nitro
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <div className="flex-1 h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-100 ${
                        hud.nitroActive
                          ? 'bg-sky-400'
                          : nitroReady
                          ? 'bg-sky-500'
                          : 'bg-neutral-900 dark:bg-white'
                      }`}
                      style={{ width: `${hud.nitroActive ? 100 : hud.nitro}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold tabular-nums text-neutral-700 dark:text-neutral-300">
                    {hud.nitroActive ? 'ON' : `${hud.nitro}%`}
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
              className="relative w-full h-[520px] sm:h-[580px] rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0a0a0a] select-none touch-none"
            >
              <canvas ref={canvasRef} className="w-full h-full block" />

              {/* Start / Car Selector Overlay */}
              {status === 'idle' && (
                <div className="absolute inset-0 bg-white/90 dark:bg-neutral-950/90 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-500 mb-1">
                    6 Cars · 4 Lanes · Last Place Eliminated Every 7s
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-neutral-900 dark:text-white mb-4">
                    Select Your Chassis
                  </h2>

                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 w-full max-w-lg max-h-[260px] overflow-y-auto pr-1 mb-5">
                    {CAR_ROSTER.map((car, idx) => (
                      <button
                        key={car.id}
                        type="button"
                        onClick={() => setSelectedCarIdx(idx)}
                        className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                          selectedCarIdx === idx
                            ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 border-neutral-900 dark:border-white shadow-sm'
                            : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600'
                        }`}
                      >
                        <img
                          src={`${GITHUB_STICKER_BASE_URL}/${car.file}`}
                          alt={car.name}
                          className="w-14 h-9 object-contain pointer-events-none"
                          loading="lazy"
                        />
                        <span className="text-[10px] font-bold uppercase tracking-wider truncate w-full text-center">
                          {car.name}
                        </span>
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={startRace}
                    className="px-8 py-3.5 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-sm font-bold uppercase tracking-wider hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    Start Eliminator Run
                  </button>
                </div>
              )}

              {/* Win Overlay (Play Again + Change Chassis always available) */}
              {status === 'won' && (
                <div className="absolute inset-0 bg-white/90 dark:bg-neutral-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center mb-4">
                    <Trophy className="w-7 h-7" />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-1">
                    P1 Survivor · Reward Unlocked
                  </p>
                  <h2 className="text-3xl font-black uppercase tracking-tight text-neutral-900 dark:text-white mb-2">
                    Victory
                  </h2>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400 max-w-sm mb-6">
                    Promo code <span className="font-bold text-neutral-900 dark:text-white">PADDOCK10</span> (-10% off) is unlocked in your cart. Want another run?
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={startRace}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Play Again
                    </button>
                    <button
                      type="button"
                      onClick={returnToGarage}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Change Car
                    </button>
                    <button
                      type="button"
                      onClick={openCart}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider hover:bg-emerald-500 transition-colors"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Open Cart
                    </button>
                  </div>
                </div>
              )}

              {/* Eliminated Overlay */}
              {status === 'eliminated' && (
                <div className="absolute inset-0 bg-white/90 dark:bg-neutral-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
                  <p className="text-xs font-bold uppercase tracking-widest text-red-500 mb-1">
                    Eliminated
                  </p>
                  <h2 className="text-3xl font-black uppercase tracking-tight text-neutral-900 dark:text-white mb-2">
                    Caught By The Zone
                  </h2>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400 max-w-xs mb-6">
                    Draft behind rivals and grab blue Nitro canisters to stay ahead of the red line.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={startRace}
                      className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Try Again
                    </button>
                    <button
                      type="button"
                      onClick={returnToGarage}
                      className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Change Car
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile / Touch Controls Bar */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => shiftPlayerLane(-1)}
                disabled={status !== 'playing'}
                className="py-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center gap-1 text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white active:scale-95 disabled:opacity-40 transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
                Left
              </button>

              <button
                type="button"
                onClick={triggerNitro}
                disabled={status !== 'playing' || !nitroReady}
                className={`py-3.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider active:scale-95 transition-all ${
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
                disabled={status !== 'playing'}
                className="py-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center gap-1 text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white active:scale-95 disabled:opacity-40 transition-all"
              >
                Right
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Info & Reward Column */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Paddock Reward
                </span>
                {paddockRewardUnlocked ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Unlocked
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-neutral-400">
                    Finish P1
                  </span>
                )}
              </div>

              <p className="text-base font-bold text-neutral-900 dark:text-white">
                10% Off Your Order
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
                Survive all 5 elimination rounds to unlock code{' '}
                <span className="font-mono font-bold text-neutral-900 dark:text-white">
                  PADDOCK10
                </span>{' '}
                inside your cart drawer.
              </p>

              <div className="mt-4 pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                <Link
                  to="/store"
                  className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white hover:underline"
                >
                  Browse Kits →
                </Link>
                {paddockRewardUnlocked && (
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

            <div className="rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                How To Play
              </h3>
              <ul className="text-xs text-neutral-600 dark:text-neutral-300 space-y-2.5 leading-relaxed">
                <li>
                  <strong className="text-neutral-900 dark:text-white">Desktop:</strong>{' '}
                  Use <kbd className="px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-neutral-800 font-mono text-[10px]">←</kbd>{' '}
                  <kbd className="px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-neutral-800 font-mono text-[10px]">→</kbd> or{' '}
                  <kbd className="px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-neutral-800 font-mono text-[10px]">A</kbd> /{' '}
                  <kbd className="px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-neutral-800 font-mono text-[10px]">D</kbd> to switch lanes, and{' '}
                  <kbd className="px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-neutral-800 font-mono text-[10px]">Space</kbd> to fire Nitro.
                </li>
                <li>
                  <strong className="text-neutral-900 dark:text-white">Mobile:</strong>{' '}
                  Swipe left or right (1 lane per swipe) or use the buttons below the track.
                </li>
                <li>
                  <strong className="text-neutral-900 dark:text-white">Nitro Canisters:</strong>{' '}
                  Grab blue N2O bottles on the track and draft behind rivals to charge Nitro to 100%.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
