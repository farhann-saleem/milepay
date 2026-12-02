"use client";

// cal.com's assistant orb: dots on a slowly spinning, breathing sphere, drawn on a canvas.
// Ported from the original `ParticleOrb` (audio-reactive input left out: nothing here feeds it).
import { useEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/cn";
import { screenScale, useOnScreen } from "@/lib/motion";

type Params = { spin: number; breathe: number; brightness: number; turbulence: number; wave: number; talk: number; scale: number };
export type OrbState = "idle" | "active" | "listening" | "analyzing" | "talking";

const PRESETS: Record<OrbState, Params> = {
  idle: { spin: 0.12, breathe: 1, brightness: 0.72, turbulence: 0, wave: 0, talk: 0, scale: 0.95 },
  active: { spin: 0.45, breathe: 0.35, brightness: 1, turbulence: 0, wave: 0, talk: 0, scale: 1 },
  listening: { spin: 0.22, breathe: 0, brightness: 0.95, turbulence: 1, wave: 0, talk: 0, scale: 1 },
  analyzing: { spin: 0.6, breathe: 0, brightness: 0.8, turbulence: 0, wave: 1, talk: 0, scale: 0.98 },
  talking: { spin: 0.32, breathe: 0, brightness: 1, turbulence: 0, wave: 0, talk: 1, scale: 1 },
};
const PARAM_KEYS = Object.keys(PRESETS.idle) as (keyof Params)[];

const LIGHT_LEN = Math.hypot(0.5, -0.6, 0.65);
const LIGHT = { x: 0.5 / LIGHT_LEN, y: -0.6 / LIGHT_LEN, z: 0.65 / LIGHT_LEN };
// Fixed tilt of the sphere towards the viewer.
const TILT_COS = 0.9393727128473789;
const TILT_SIN = -0.34289780745545134;

type Geometry = { radius: number; center: number; maxDot: number; spinBoost: number; breathBoost: number };
type Point = { x: number; y: number; z: number; phase: number };
type Dot = { rx: number; ry: number; rz: number; visibility: number; cx: number; cy: number; dotSize: number; r: number; opacity: number };

const smoothstep = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Sphere radius, dot size and (for small orbs) faster spin/breath. */
function geometry(size: number, count: number, dotScale: number): Geometry {
  const radius = size * 0.4;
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

const emptyDot = (): Dot => ({ rx: 0, ry: 0, rz: 0, visibility: 0, cx: 0, cy: 0, dotSize: 0, r: 0, opacity: 0 });

function round6(dot: Dot) {
  dot.cx = Math.round(dot.cx * 1e6) / 1e6;
  dot.cy = Math.round(dot.cy * 1e6) / 1e6;
  dot.r = Math.round(dot.r * 1e6) / 1e6;
  dot.opacity = Math.round(dot.opacity * 1e6) / 1e6;
}

/** Spin around Y, tilt around X; dots on the far side fade out. */
function rotate(p: Point, cos: number, sin: number, tiltCos: number, tiltSin: number, out: Dot) {
  out.rx = p.x * cos + p.z * sin;
  const z = -p.x * sin + p.z * cos;
  out.ry = p.y * tiltCos - z * tiltSin;
  out.rz = p.y * tiltSin + z * tiltCos;
  out.visibility = smoothstep(-0.2, 0.25, out.rz);
}

/** Perspective-project a rotated dot and light it. */
function project(
  dot: Dot, geo: Geometry, scale: number, dx: number, dy: number, dz: number,
  minOpacity: number, brightness: number, wave: number, glow: number,
) {
  const perspective = 1 / (1 - (dot.rz * scale + dz) * 0.12);
  dot.cx = geo.center + (dot.rx * scale + dx) * geo.radius * perspective;
  dot.cy = geo.center + (dot.ry * scale + dy) * geo.radius * perspective;
  const light = 0.1 + 0.9 * Math.max(0, dot.rx * LIGHT.x + dot.ry * LIGHT.y + dot.rz * LIGHT.z) ** 1.15;
  const facing = Math.max(0.05, dot.rz) ** 0.35;
  dot.dotSize = geo.maxDot * (0.22 + 0.78 * light) * facing * perspective * (1 + 0.45 * wave);
  dot.r = Math.max(0.3, dot.dotSize);
  dot.opacity = Math.min(1, (minOpacity + (1 - minOpacity) * light) * brightness * dot.visibility * (1 + glow) + 0.9 * wave);
}

/** Evenly spread points on a unit sphere (Fibonacci lattice). */
function sphere(count: number): Point[] {
  const points: Point[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const ring = Math.sqrt(1 - y * y);
    const angle = golden * i;
    points.push({ x: Math.cos(angle) * ring, y, z: Math.sin(angle) * ring, phase: (i * 12.9898) % (2 * Math.PI) });
  }
  return points;
}

/** Cheap 3D noise for the "listening" turbulence. */
function noise(x: number, y: number, z: number, t: number, seed: number) {
  return (
    Math.sin(x * 2.3 + t * 1.1 + seed + Math.sin(y * 3.1 - t * 0.7)) * Math.cos(z * 2.7 + t * 1.3 + Math.sin(x * 1.7 + t + seed)) +
    0.5 * Math.sin(y * 5.3 - t * 2.2 + z * 4.1 + seed)
  );
}

/** Soft round sprite used to glow the "analyzing" wave. */
function glowSprite(color: string) {
  const sprite = document.createElement("canvas");
  sprite.width = 64;
  sprite.height = 64;
  const ctx = sprite.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#000";
    ctx.fillStyle = color;
    const solid = String(ctx.fillStyle);
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, solid);
    gradient.addColorStop(0.25, solid);
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }
  return sprite;
}

/** The first frame as static circles, shown (as SVG) until the canvas has painted. */
function idleFrameDots(size: number, count: number, dotScale: number, minOpacity: number, brightness: number) {
  const small = size < 48;
  const n = small ? Math.round(count * 0.7) : count;
  const geo = geometry(size, n, dotScale);
  const dots: { cx: number; cy: number; r: number; opacity: number }[] = [];
  const dot = emptyDot();
  for (const p of sphere(n)) {
    rotate(p, 1, 0, TILT_COS, TILT_SIN, dot);
    if (dot.visibility <= 0.001) continue;
    project(dot, geo, PRESETS.idle.scale, 0, 0, 0, minOpacity, PRESETS.idle.brightness * brightness, 0, 0);
    round6(dot);
    if (small && dot.r < 0.5) continue;
    if (small) dot.r = Math.max(dot.r, 0.75);
    dots.push({ cx: dot.cx, cy: dot.cy, r: dot.r, opacity: dot.opacity });
  }
  return dots;
}

type ParticleOrbProps = {
  state?: OrbState;
  size?: number;
  particleCount?: number;
  minOpacity?: number;
  dotScale?: number;
  brightnessScale?: number;
  color?: string;
  glowColor?: string;
  decorative?: boolean;
  className?: string;
};

export function ParticleOrb({
  state = "idle",
  size = 320,
  particleCount = 720,
  minOpacity = 0.12,
  dotScale = 1,
  brightnessScale = 1,
  color = "currentColor",
  glowColor,
  decorative = false,
  className,
}: ParticleOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallback = useMemo(
    () => idleFrameDots(size, particleCount, dotScale, minOpacity, brightnessScale),
    [size, particleCount, dotScale, minOpacity, brightnessScale],
  );
  const target = useRef(PRESETS[state]);
  useEffect(() => {
    target.current = PRESETS[state];
  }, [state]);

  // Animation loop: ease towards the state's parameters, spin, breathe and redraw every frame.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pixelRatio = Math.min(screenScale(), 2);
    canvas.width = Math.round(size * pixelRatio);
    canvas.height = Math.round(size * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = size < 48;
    const points = sphere(small ? Math.round(particleCount * 0.7) : particleCount);
    let fill = color === "currentColor" ? getComputedStyle(canvas).color : color;
    let glow = glowColor ?? fill;
    let sprite = glowSprite(glow);
    const geo = geometry(size, points.length, dotScale);
    const dot = emptyDot();
    const params = { ...PRESETS.idle };
    let angle = 0;
    let time = 0;
    let last = performance.now();
    let level = 0;
    let frame = 0;
    let turbulenceTime = 0;

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      // Reduced motion slows everything to 35%.
      const speed = reduced.matches ? 0.35 : 1;
      time += dt * speed;
      // Follow theme changes when drawing in currentColor.
      if (color === "currentColor") {
        const current = getComputedStyle(canvas).color;
        if (current !== fill) {
          fill = current;
          if (glowColor === undefined) sprite = glowSprite((glow = current));
        }
      }
      const ease = 1 - Math.exp(-4 * dt);
      for (const key of PARAM_KEYS) params[key] += (target.current[key] - params[key]) * ease;
      angle += params.spin * geo.spinBoost * dt * speed;

      // A flickering pseudo voice level drives the "talking" ripple.
      const flicker = (0.55 + 0.45 * Math.sin(time * 9.3)) * (0.5 + 0.5 * Math.sin(time * 2.7 + 1.3)) * (0.7 + 0.3 * Math.sin(time * 17.1));
      level += (flicker - level) * (1 - Math.exp(-14 * dt));
      const breath = 1 + 0.025 * params.breathe * geo.breathBoost * Math.sin(time * 1.6 * geo.breathBoost) * speed;
      const scale = params.scale * breath + params.talk * level * 0.06;
      const turbulence = params.turbulence * speed * (0.085 * (0.65 + 0.7 * 0.5));
      const talk = params.talk * level;
      turbulenceTime += dt * speed * 1.4;

      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = fill;
      const glows: number[] = [];
      for (const p of points) {
        rotate(p, cos, sin, TILT_COS, TILT_SIN, dot);
        if (dot.visibility <= 0.001) continue;
        let push = 0;
        let dx = 0;
        let dy = 0;
        let dz = 0;
        if (turbulence > 5e-4) {
          const t = turbulenceTime;
          dx = noise(p.x, p.y, p.z, t, 0) * turbulence;
          dy = noise(p.y, p.z, p.x, t, 2.1) * turbulence;
          dz = noise(p.z, p.x, p.y, t, 4.7) * turbulence;
          push += noise(p.x * 1.6, p.y * 1.6, p.z * 1.6, t * 1.3, p.phase) * turbulence * 0.6;
        }
        let wave = 0;
        if (params.wave > 0.001) {
          wave = (0.5 + 0.5 * Math.cos(Math.atan2(p.z, p.x) + Math.asin(p.y) * 1.2 - time * 2.6)) ** 6 * params.wave;
          push += 0.07 * wave;
        }
        if (talk > 0.001) push += 0.05 * talk * Math.sin(Math.acos(Math.max(-1, Math.min(1, dot.rz))) * 5 - time * 9);
        project(dot, geo, scale * (1 + push), dx, dy, dz, minOpacity, params.brightness * brightnessScale, wave, 0.25 * talk);
        if (time === 0) round6(dot);
        if (small && dot.r < 0.5) continue;
        if (small) dot.r = Math.max(dot.r, 0.75);
        ctx.globalAlpha = dot.opacity;
        ctx.beginPath();
        ctx.arc(dot.cx, dot.cy, dot.r, 0, 2 * Math.PI);
        ctx.fill();
        if (wave > 0.04) glows.push(dot.cx, dot.cy, dot.dotSize, wave * dot.visibility);
      }
      if (glows.length) {
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < glows.length; i += 4) {
          const d = glows[i + 2] * 6;
          ctx.globalAlpha = 0.55 * glows[i + 3];
          ctx.drawImage(sprite, glows[i] - d / 2, glows[i + 1] - d / 2, d, d);
        }
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.globalAlpha = 1;
      if (!canvas.hasAttribute("data-painted")) canvas.dataset.painted = "";
      frame = requestAnimationFrame(draw);
    };
    draw(last);
    return () => {
      cancelAnimationFrame(frame);
      delete canvas.dataset.painted;
    };
  }, [size, particleCount, color, glowColor, minOpacity, dotScale, brightnessScale]);

  return (
    <span className={cn("relative block shrink-0", className)} style={{ width: size, height: size }}>
      <canvas
        ref={canvasRef}
        role={decorative ? undefined : "img"}
        aria-label={decorative ? undefined : `Assistant orb, ${state}`}
        aria-hidden={decorative || undefined}
        className="peer absolute inset-0 block size-full opacity-0 data-[painted]:opacity-100"
      />
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox={`0 0 ${size} ${size}`}
        width={size}
        height={size}
        fill={color}
        style={{ margin: 0, opacity: 1 }}
        className="absolute inset-0 block size-full peer-data-[painted]:hidden"
      >
        {fallback.map((d) => (
          <circle key={`${d.cx}:${d.cy}`} cx={d.cx} cy={d.cy} r={d.r} opacity={d.opacity} />
        ))}
      </svg>
    </span>
  );
}

/** The 18px orb in chat headers; only animates while on screen. */
export function ChatOrb({ size, state = "idle", className }: { size: number; state?: OrbState; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const onScreen = useOnScreen(ref);
  return (
    <span aria-hidden="true" className={cn("block shrink-0 text-foreground", className)} ref={ref} style={{ width: size, height: size }}>
      {onScreen && (
        <ParticleOrb
          brightnessScale={1.25}
          decorative
          dotScale={1.4}
          minOpacity={0.8}
          particleCount={48}
          size={size}
          state={state}
        />
      )}
    </span>
  );
}
