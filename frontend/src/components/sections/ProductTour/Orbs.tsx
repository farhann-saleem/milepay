"use client";

// ChatOrb: the animated particle sphere in the corner "Ask MilePay" panel's title bar
// (ParticleOrb, idle), the same orb identity as the site's Ask MilePay corner.
import { useEffect, useMemo, useRef } from "react";
import { screenScale, useOnScreen } from "@/lib/motion";

/* ----------------------------------------------------------- ParticleOrb */

/** Idle-state tuning (the only state used here). */
const IDLE = { spin: 0.12, breathe: 1, brightness: 0.72, scale: 0.95 };
/** Light direction for shading the dots. */
const LIGHT = (() => {
  const len = Math.hypot(0.5, -0.6, 0.65);
  return { x: 0.5 / len, y: -0.6 / len, z: 0.65 / len };
})();
/** Fixed tilt of the sphere (cos / sin of ~20°). */
const TILT_COS = 0.9393727128473789;
const TILT_SIN = -0.34289780745545134;

type Point = { x: number; y: number; z: number };
type Dot = { rx: number; ry: number; rz: number; visibility: number; cx: number; cy: number; dotSize: number; r: number; opacity: number };

const smoothstep = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Evenly spread `count` points over a unit sphere (Fibonacci lattice). */
function fibonacciSphere(count: number): Point[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    return { x: Math.cos(golden * i) * r, y, z: Math.sin(golden * i) * r };
  });
}

/** Radius, centre and dot sizing for an orb of `size` px with `count` particles. */
function geometry(size: number, count: number, dotScale: number) {
  const radius = 0.4 * size;
  const spacing = Math.sqrt((4 * Math.PI) / count) * radius;
  const small = 1 - smoothstep(32, 160, size);
  return {
    radius,
    center: size / 2,
    maxDot: 0.42 * spacing * (1 - 0.32 * small) * dotScale,
    spinBoost: 1 + 1.8 * small,
    breathBoost: 1 + 1.2 * small,
  };
}

const newDot = (): Dot => ({ rx: 0, ry: 0, rz: 0, visibility: 0, cx: 0, cy: 0, dotSize: 0, r: 0, opacity: 0 });

/** Rotate a point by the spin angle (cos/sin) and the fixed tilt. */
function rotate(p: Point, cos: number, sin: number, dot: Dot) {
  dot.rx = p.x * cos + p.z * sin;
  const z = -p.x * sin + p.z * cos;
  dot.ry = p.y * TILT_COS - z * TILT_SIN;
  dot.rz = p.y * TILT_SIN + z * TILT_COS;
  dot.visibility = smoothstep(-0.2, 0.25, dot.rz);
}

/** Project a rotated point to screen space with light shading. */
function project(dot: Dot, geo: ReturnType<typeof geometry>, scale: number, minOpacity: number, brightness: number) {
  const perspective = 1 / (1 - dot.rz * scale * 0.12);
  dot.cx = geo.center + dot.rx * scale * geo.radius * perspective;
  dot.cy = geo.center + dot.ry * scale * geo.radius * perspective;
  const lit = 0.1 + 0.9 * Math.max(0, dot.rx * LIGHT.x + dot.ry * LIGHT.y + dot.rz * LIGHT.z) ** 1.15;
  const depth = Math.max(0.05, dot.rz) ** 0.35;
  dot.dotSize = geo.maxDot * (0.22 + 0.78 * lit) * depth * perspective;
  dot.r = Math.max(0.3, dot.dotSize);
  dot.opacity = Math.min(1, (minOpacity + (1 - minOpacity) * lit) * brightness * dot.visibility);
}

const round6 = (v: number) => Math.round(1e6 * v) / 1e6;

/** The first frame as SVG circles: shown until the canvas has painted (and before JS). */
function idleFrame(size: number, particleCount: number, dotScale: number, minOpacity: number, brightness: number) {
  const tiny = size < 48;
  const count = tiny ? Math.round(0.7 * particleCount) : particleCount;
  const geo = geometry(size, count, dotScale);
  const dots: { cx: number; cy: number; r: number; opacity: number }[] = [];
  const dot = newDot();
  for (const p of fibonacciSphere(count)) {
    rotate(p, 1, 0, dot);
    if (dot.visibility <= 0.001) continue;
    project(dot, geo, IDLE.scale, minOpacity, IDLE.brightness * brightness);
    const d = { cx: round6(dot.cx), cy: round6(dot.cy), r: round6(dot.r), opacity: round6(dot.opacity) };
    if (tiny && d.r < 0.5) continue;
    if (tiny) d.r = Math.max(d.r, 0.75);
    dots.push(d);
  }
  return dots;
}

function ParticleOrb({
  size,
  particleCount,
  minOpacity,
  dotScale,
  brightnessScale,
}: {
  size: number;
  particleCount: number;
  minOpacity: number;
  dotScale: number;
  brightnessScale: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frame = useMemo(
    () => idleFrame(size, particleCount, dotScale, minOpacity, brightnessScale),
    [size, particleCount, dotScale, minOpacity, brightnessScale],
  );

  // Spin and gently breathe the sphere every animation frame (slower with reduced motion).
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(screenScale(), 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const tiny = size < 48;
    const count = tiny ? Math.round(0.7 * particleCount) : particleCount;
    const points = fibonacciSphere(count);
    let color = getComputedStyle(canvas).color;
    const geo = geometry(size, count, dotScale);
    const dot = newDot();
    let spin = 0;
    let time = 0;
    let last = performance.now();
    let raf = 0;

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const pace = reducedQuery.matches ? 0.35 : 1;
      time += dt * pace;
      // Follow theme changes (the orb is drawn in currentColor).
      color = getComputedStyle(canvas).color;
      spin += IDLE.spin * geo.spinBoost * dt * pace;
      const breath = 1 + 0.025 * IDLE.breathe * geo.breathBoost * Math.sin(1.6 * time * geo.breathBoost) * pace;
      const scale = IDLE.scale * breath;
      const cos = Math.cos(spin);
      const sin = Math.sin(spin);
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = color;
      for (const p of points) {
        rotate(p, cos, sin, dot);
        if (dot.visibility <= 0.001) continue;
        project(dot, geo, scale, minOpacity, IDLE.brightness * brightnessScale);
        if (time === 0) {
          dot.cx = round6(dot.cx);
          dot.cy = round6(dot.cy);
          dot.r = round6(dot.r);
          dot.opacity = round6(dot.opacity);
        }
        if (tiny && dot.r < 0.5) continue;
        if (tiny) dot.r = Math.max(dot.r, 0.75);
        ctx.globalAlpha = dot.opacity;
        ctx.beginPath();
        ctx.arc(dot.cx, dot.cy, dot.r, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!canvas.hasAttribute("data-painted")) canvas.dataset.painted = "";
      raf = requestAnimationFrame(draw);
    };
    draw(last);
    return () => {
      cancelAnimationFrame(raf);
      delete canvas.dataset.painted;
    };
  }, [size, particleCount, dotScale, minOpacity, brightnessScale]);

  return (
    <span className="relative block shrink-0" style={{ width: size, height: size }}>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="peer absolute inset-0 block size-full opacity-0 data-[painted]:opacity-100"
      />
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox={`0 0 ${size} ${size}`}
        width={size}
        height={size}
        fill="currentColor"
        style={{ margin: 0, opacity: 1 }}
        className="absolute inset-0 block size-full peer-data-[painted]:hidden"
      >
        {frame.map((d) => (
          <circle key={`${d.cx}:${d.cy}`} cx={d.cx} cy={d.cy} r={d.r} opacity={d.opacity} />
        ))}
      </svg>
    </span>
  );
}

/** The assistant's avatar: a spinning particle sphere, mounted only while on screen. */
export function ChatOrb({ size }: { size: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const onScreen = useOnScreen(ref);
  return (
    <span aria-hidden="true" className="block shrink-0 text-foreground" ref={ref} style={{ width: size, height: size }}>
      {onScreen && <ParticleOrb brightnessScale={1.25} dotScale={1.4} minOpacity={0.8} particleCount={48} size={size} />}
    </span>
  );
}
