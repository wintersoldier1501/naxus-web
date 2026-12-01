'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, Zap } from 'lucide-react';

interface HexCell {
  q: number;
  r: number;
  dist: number;
}

const HEX_CELLS: HexCell[] = [];
for (let q = -2; q <= 2; q++) {
  for (let r = -2; r <= 2; r++) {
    if (Math.abs(q + r) <= 2) {
      HEX_CELLS.push({
        q,
        r,
        dist: Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)),
      });
    }
  }
}

export function HeroHexCluster() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surgeRef = useRef<number>(0);
  const lastActiveRef = useRef<number>(12);
  const lastSurgeFlagRef = useRef<boolean>(false);

  const [activeCount, setActiveCount] = useState<number>(12);
  const [isSurging, setIsSurging] = useState<boolean>(false);

  const triggerSurge = () => {
    surgeRef.current = 1;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = 0;
    let h = 0;
    let rafId = 0;
    let mouseX = -999;
    let mouseY = -999;
    let normMX = 0.5;
    let normMY = 0.5;
    let smoothMX = 0.5;
    let smoothMY = 0.5;

    const setSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(260, parent.clientWidth);
      h = Math.max(240, parent.clientHeight);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
      normMX = mouseX / rect.width;
      normMY = mouseY / rect.height;
    };

    const handleMouseLeave = () => {
      mouseX = -999;
      mouseY = -999;
      normMX = 0.5;
      normMY = 0.5;
    };

    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseleave', handleMouseLeave);

    const drawIsoHex = (
      cx: number,
      cy: number,
      size: number,
      elev: number,
      activeLevel: number,
      isCore: boolean
    ) => {
      const topY = cy - elev;
      const ptsTop: { x: number; y: number }[] = [];
      const ptsBot: { x: number; y: number }[] = [];

      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i;
        const hx = Math.cos(angle) * size;
        const hy = Math.sin(angle) * size * 0.54;
        ptsTop.push({ x: cx + hx, y: topY + hy });
        ptsBot.push({ x: cx + hx, y: cy + hy });
      }

      const isHigh = activeLevel > 0.45;
      const isPeak = activeLevel > 0.82;

      // Extruded front 3 sides
      if (elev > 1) {
        for (let i = 0; i < 3; i++) {
          const j = (i + 1) % 6;
          ctx.beginPath();
          ctx.moveTo(ptsTop[i].x, ptsTop[i].y);
          ctx.lineTo(ptsTop[j].x, ptsTop[j].y);
          ctx.lineTo(ptsBot[j].x, ptsBot[j].y);
          ctx.lineTo(ptsBot[i].x, ptsBot[i].y);
          ctx.closePath();

          if (isHigh) {
            const shade = i === 1 ? 0.22 : 0.13;
            ctx.fillStyle = isPeak
              ? `rgba(34, 211, 238, ${shade + activeLevel * 0.12})`
              : `rgba(16, 185, 129, ${shade + activeLevel * 0.14})`;
          } else {
            ctx.fillStyle =
              i === 1 ? 'rgba(26, 30, 42, 0.92)' : 'rgba(18, 21, 31, 0.92)';
          }
          ctx.fill();

          ctx.strokeStyle = isHigh
            ? isPeak
              ? `rgba(34, 211, 238, ${0.42 + activeLevel * 0.38})`
              : `rgba(52, 211, 153, ${0.32 + activeLevel * 0.35})`
            : 'rgba(212, 216, 197, 0.11)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Top face
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        if (i === 0) ctx.moveTo(ptsTop[i].x, ptsTop[i].y);
        else ctx.lineTo(ptsTop[i].x, ptsTop[i].y);
      }
      ctx.closePath();

      if (isHigh) {
        ctx.fillStyle = isPeak
          ? `rgba(34, 211, 238, ${0.16 + activeLevel * 0.22})`
          : `rgba(52, 211, 153, ${0.12 + activeLevel * 0.22})`;
      } else {
        ctx.fillStyle = 'rgba(22, 25, 36, 0.92)';
      }
      ctx.fill();

      ctx.strokeStyle = isCore
        ? '#d4d8c5'
        : isHigh
        ? isPeak
          ? '#22d3ee'
          : '#34d399'
        : 'rgba(212, 216, 197, 0.18)';
      ctx.lineWidth = isCore ? 1.8 : isHigh ? 1.45 : 1;
      ctx.stroke();

      // Inner accent hex on center core or peak cells
      if (isCore || isPeak) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI / 3) * i;
          const hx = Math.cos(angle) * size * 0.48;
          const hy = Math.sin(angle) * size * 0.48 * 0.54;
          if (i === 0) ctx.moveTo(cx + hx, topY + hy);
          else ctx.lineTo(cx + hx, topY + hy);
        }
        ctx.closePath();
        ctx.strokeStyle = isCore
          ? 'rgba(52, 211, 153, 0.8)'
          : 'rgba(34, 211, 238, 0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Luminous status node on active cells
      if (activeLevel > 0.52) {
        ctx.beginPath();
        ctx.arc(cx, topY, isCore ? 3.5 : 2.5, 0, Math.PI * 2);
        ctx.fillStyle = isCore ? '#d4d8c5' : isPeak ? '#22d3ee' : '#34d399';
        ctx.shadowColor = isPeak ? '#22d3ee' : '#34d399';
        ctx.shadowBlur = isCore ? 12 : 8;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    };

    const render = (t: number) => {
      smoothMX += (normMX - smoothMX) * 0.08;
      smoothMY += (normMY - smoothMY) * 0.08;

      if (surgeRef.current > 0) {
        surgeRef.current *= 0.968;
        if (surgeRef.current < 0.01) surgeRef.current = 0;
      }
      const surge = surgeRef.current;

      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5 + (smoothMX - 0.5) * 18;
      const cy = h * 0.55 + (smoothMY - 0.5) * 12;
      const hexSize = Math.min(w * 0.105, h * 0.125, 44);

      // Ambient emerald/cyan aura underneath cluster
      const aura = ctx.createRadialGradient(
        cx,
        cy - 10,
        10,
        cx,
        cy,
        hexSize * 5.2
      );
      aura.addColorStop(0, `rgba(52, 211, 153, ${0.17 + surge * 0.16})`);
      aura.addColorStop(0.5, `rgba(34, 211, 238, ${0.07 + surge * 0.08})`);
      aura.addColorStop(1, 'rgba(18, 20, 28, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // Subtle expanding ripple ellipse on surge
      if (surge > 0.03) {
        const ringProgress = 1 - surge;
        const rx = hexSize * (1.5 + ringProgress * 4.2);
        const ry = rx * 0.54;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(34, 211, 238, ${surge * 0.55})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      const waveRadius =
        ((Math.sin(t * 1.05) + 1) * 0.5) * 2.15 + surge * 2.35;

      const rendered = HEX_CELLS.map((cell) => {
        const sx = cx + hexSize * 1.62 * cell.q;
        const sy = cy + hexSize * 0.98 * (cell.r + cell.q * 0.5);

        // Mouse proximity elevation boost
        const distMouse = Math.hypot(sx - mouseX, sy - mouseY);
        const mouseBoost =
          mouseX > -500
            ? Math.max(0, 1 - distMouse / (hexSize * 2.6)) * 0.65
            : 0;

        const baseActive = Math.max(
          0,
          Math.min(
            1,
            waveRadius - cell.dist * 0.72 + 0.42 + mouseBoost
          )
        );
        const floatWave = Math.sin(t * 2.1 + cell.q * 0.8 + cell.r * 0.6) * 2.2;
        const elev =
          6 +
          baseActive * (hexSize * 0.78) +
          (cell.dist === 0 ? hexSize * 0.25 : 0) +
          floatWave;

        return {
          sx,
          sy,
          elev,
          active: baseActive,
          isCore: cell.dist === 0,
        };
      }).sort((a, b) => a.sy - b.sy);

      let activeNow = 0;
      const coreNode = rendered.find((c) => c.isCore);

      for (const c of rendered) {
        if (c.active > 0.45) activeNow++;
        drawIsoHex(c.sx, c.sy, hexSize * 0.92, c.elev, c.active, c.isCore);
      }

      // Subtle glowing telemetry bridges from center core to peak outer nodes
      if (coreNode) {
        for (const c of rendered) {
          if (!c.isCore && c.active > 0.78) {
            ctx.beginPath();
            ctx.moveTo(coreNode.sx, coreNode.sy - coreNode.elev);
            ctx.lineTo(c.sx, c.sy - c.elev);
            ctx.strokeStyle = `rgba(34, 211, 238, ${(c.active - 0.75) * 1.4})`;
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 4]);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      }

      if (activeNow !== lastActiveRef.current) {
        lastActiveRef.current = activeNow;
        setActiveCount(activeNow);
      }

      const surgingNow = surge > 0.18;
      if (surgingNow !== lastSurgeFlagRef.current) {
        lastSurgeFlagRef.current = surgingNow;
        setIsSurging(surgingNow);
      }
    };

    const animate = (now: number) => {
      render(now * 0.001);
      rafId = requestAnimationFrame(animate);
    };

    setSize();
    if (prefersReducedMotion) {
      render(1.2);
    } else {
      rafId = requestAnimationFrame(animate);
    }

    const resizeObserver = new ResizeObserver(() => {
      setSize();
      if (prefersReducedMotion) {
        render(1.2);
      }
    });

    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    return () => {
      resizeObserver.disconnect();
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mouseleave', handleMouseLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.75, ease: 'easeOut' }}
      className="relative w-full flex flex-col gap-4 mt-4 lg:mt-0"
    >
      {/* Interactive 3D Hex Cluster Canvas Stage */}
      <div
        onClick={triggerSurge}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerSurge();
          }
        }}
        aria-label="Clúster hexagonal interactivo. Haz clic para simular un pico de escalabilidad 100x."
        className="relative w-full h-[290px] sm:h-[360px] lg:h-[470px] cursor-pointer select-none"
      >
        <canvas ref={canvasRef} className="block w-full h-full" />

        {/* Desktop Floating HUD 1: Top-Right Auto-Scaling Cluster */}
        <div className="hidden lg:block pointer-events-none absolute top-4 right-0 bg-[#0d0f16]/90 backdrop-blur-xl border border-cyan-500/30 rounded-xl px-4 py-3 shadow-2xl min-w-[196px]">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest">
              Auto-Scaling Cluster
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <div className="text-2xl font-black font-mono text-white tabular-nums leading-tight">
            {activeCount}{' '}
            <span className="text-sm font-normal text-gray-500">/ 19 nodos</span>
          </div>
          <div className="mt-1 text-[10px] font-mono uppercase tracking-wider text-emerald-400">
            {isSurging ? '⚡ Pico absorbido' : '● Carga balanceada'}
          </div>
        </div>

        {/* Desktop Floating HUD 2: Bottom-Left Escalabilidad 100x */}
        <div className="hidden lg:flex items-center gap-3.5 absolute bottom-4 left-0 bg-[#0d0f16]/90 backdrop-blur-xl border border-emerald-500/30 rounded-xl px-4 py-3.5 shadow-2xl">
          <div className="p-2.5 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
            <Activity className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">
              Escalabilidad
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400 leading-none">
                100x
              </span>
              <span className="text-[10px] font-mono text-[#d4d8c5]/70 uppercase tracking-wider">
                Latencia &lt; 12ms
              </span>
            </div>
          </div>
        </div>

        {/* Subtle interactive surge trigger pill (bottom-right on desktop) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            triggerSurge();
          }}
          className="hidden lg:inline-flex items-center gap-1.5 absolute bottom-4 right-0 px-3 py-1.5 rounded-lg bg-[#0d0f16]/85 backdrop-blur-md border border-white/10 hover:border-emerald-400/50 text-[10px] font-mono text-[#d4d8c5]/80 hover:text-emerald-300 uppercase tracking-widest transition-colors cursor-pointer"
        >
          <Zap className="w-3 h-3 text-emerald-400" />
          Simular pico
        </button>
      </div>

      {/* Mobile / Tablet Clean HUD Strip (below canvas, zero overlap) */}
      <div className="grid grid-cols-2 gap-3 lg:hidden">
        <div className="bg-[#0d0f16]/90 backdrop-blur-xl border border-emerald-500/30 rounded-xl p-3.5">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">
              Escalabilidad
            </span>
          </div>
          <div className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400 leading-tight">
            100x
          </div>
          <div className="text-[10px] font-mono text-[#d4d8c5]/60 uppercase mt-0.5">
            Latencia &lt; 12ms
          </div>
        </div>

        <button
          type="button"
          onClick={triggerSurge}
          className="text-left bg-[#0d0f16]/90 backdrop-blur-xl border border-cyan-500/30 rounded-xl p-3.5 active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest">
              Auto-Scaling
            </span>
            <Zap className="w-3 h-3 text-emerald-400" />
          </div>
          <div className="text-2xl font-black font-mono text-white tabular-nums leading-tight">
            {activeCount}
            <span className="text-xs font-normal text-gray-500">/19</span>
          </div>
          <div className="text-[10px] font-mono text-emerald-400 uppercase mt-0.5">
            {isSurging ? '⚡ Pico absorbido' : 'Toca para pico'}
          </div>
        </button>
      </div>
    </motion.div>
  );
}
