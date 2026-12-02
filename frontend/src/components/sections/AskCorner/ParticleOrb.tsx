"use client";

// Cal.ai's particle orb, ported from cal.com's ParticleOrb: a sphere of dots on a Fibonacci
// lattice, tilted and spun, lit from the top left, drawn on a canvas every frame. Its state
// (idle / analyzing / talking …) eases the spin, breathing, waves and brightness over ~250ms.
// Until the first frame is painted (and during server render) an SVG of the idle frame shows.
import { useEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/cn";
import { screenScale } from "@/lib/motion";

export type OrbState = "idle" | "active" | "listening" | "analyzing" | "talking";

type Motion = {
  spin: number;
  breathe: number;
  brightness: number;
  turbulence: number;
  wave: number;
  talk: number;
  scale: number;
};

const STATES: Record<OrbState, Motion> = {
  idle: { spin: 0.12, breathe: 1, brightness: 0.72, turbulence: 0, wave: 0, talk: 0, scale: 0.95 },
  active: { spin: 0.45, breathe: 0.35, brightness: 1, turbulence: 0, wave: 0, talk: 0, scale: 1 },
  listening: { spin: 0.22, breathe: 0, brightness: 0.95, turbulence: 1, wave: 0, talk: 0, scale: 1 },
  analyzing: { spin: 0.6, breathe: 0, brightness: 0.8, turbulence: 0, wave: 1, talk: 0, scale: 0.98 },
  talking: { spin: 0.32, breathe: 0, brightness: 1, turbulence: 0, wave: 0, talk: 1, scale: 1 },
};
const MOTION_KEYS = Object.keys(STATES.idle) as (keyof Motion)[];

// Fixed light direction (normalised (0.5, -0.6, 0.65)) and the sphere's forward tilt.
const LIGHT_LEN = Math.hypot(0.5, -0.6, 0.65);
const LIGHT = { x: 0.5 / LIGHT_LEN, y: -0.6 / LIGHT_LEN, z: 0.65 / LIGHT_LEN };
const TILT_COS = 0.9393727128473789;
const TILT_SIN = -0.34289780745545134;

type Point = { x: number; y: number; z: number; phase: number };
type Dot = {
  rx: number;
  ry: number;
  rz: number;
  visibility: number;
  cx: number;
  cy: number;
  dotSize: number;
  r: number;
  opacity: number;
};
type Geometry = { radius: number; center: number; maxDot: number; spinBoost: number; breathBoost: number };

function smoothstep(from: number, to: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** Size-dependent radius and dot size; small orbs get bigger dots and livelier motion. */
function geometry(size: number, count: number, dotScale: number): Geometry {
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

const emptyDot = (): Dot => ({ rx: 0, ry: 0, rz: 0, visibility: 0, cx: 0, cy: 0, dotSize: 0, r: 0, opacity: 0 });

function roundDot(dot: Dot) {
  dot.cx = Math.round(1e6 * dot.cx) / 1e6;
  dot.cy = Math.round(1e6 * dot.cy) / 1e6;
  dot.r = Math.round(1e6 * dot.r) / 1e6;
  dot.opacity = Math.round(1e6 * dot.opacity) / 1e6;
}

/** Spin a point around Y (cos/sin) then tilt it around X; back-facing points fade out. */
function rotate(p: Point, cos: number, sin: number, tiltCos: number, tiltSin: number, out: Dot) {
  out.rx = p.x * cos + p.z * sin;
  const z = -p.x * sin + p.z * cos;
  out.ry = p.y * tiltCos - z * tiltSin;
  out.rz = p.y * tiltSin + z * tiltCos;
  out.visibility = smoothstep(-0.2, 0.25, out.rz);
}

/** Project a rotated point to the canvas with a little perspective, and light it. */
function project(
  dot: Dot,
  g: Geometry,
  scale: number,
  dx: number,
  dy: number,
  dz: number,
  minOpacity: number,
  brightness: number,
  glow: number,
  boost: number,
) {
  const perspective = 1 / (1 - (dot.rz * scale + dz) * 0.12);
  dot.cx = g.center + (dot.rx * scale + dx) * g.radius * perspective;
  dot.cy = g.center + (dot.ry * scale + dy) * g.radius * perspective;
  const light = 0.1 + 0.9 * Math.max(0, dot.rx * LIGHT.x + dot.ry * LIGHT.y + dot.rz * LIGHT.z) ** 1.15;
  const facing = Math.max(0.05, dot.rz) ** 0.35;
  dot.dotSize = g.maxDot * (0.22 + 0.78 * light) * facing * perspective * (1 + 0.45 * glow);
  dot.r = Math.max(0.3, dot.dotSize);
  dot.opacity = Math.min(1, (minOpacity + (1 - minOpacity) * light) * brightness * dot.visibility * (1 + boost) + 0.9 * glow);
}

/** Evenly spread points on a unit sphere (Fibonacci lattice). */
function lattice(count: number): Point[] {
  const points: Point[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const ring = Math.sqrt(1 - y * y);
    const angle = golden * i;
    points.push({ x: Math.cos(angle) * ring, y, z: Math.sin(angle) * ring, phase: (12.9898 * i) % (2 * Math.PI) });
  }
  return points;
}

/** The idle orb's first frame as static dots (used for the SVG poster). */
export function idleFrameDots(size: number, particleCount: number, dotScale: number, minOpacity: number, brightnessScale: number) {
  const small = size < 48;
  const count = small ? Math.round(0.7 * particleCount) : particleCount;
  const g = geometry(size, count, dotScale);
  const dots: { cx: number; cy: number; r: number; opacity: number }[] = [];
  const dot = emptyDot();
  for (const point of lattice(count)) {
    rotate(point, 1, 0, TILT_COS, TILT_SIN, dot);
    if (dot.visibility <= 0.001) continue;
    project(dot, g, STATES.idle.scale, 0, 0, 0, minOpacity, STATES.idle.brightness * brightnessScale, 0, 0);
    roundDot(dot);
    if (small && dot.r < 0.5) continue;
    if (small) dot.r = Math.max(dot.r, 0.75);
    dots.push({ cx: dot.cx, cy: dot.cy, r: dot.r, opacity: dot.opacity });
  }
  return dots;
}

/** Smooth pseudo-noise used for the "listening" turbulence. */
function noise(x: number, y: number, z: number, t: number, seed: number) {
  return (
    Math.sin(2.3 * x + 1.1 * t + seed + Math.sin(3.1 * y - 0.7 * t)) * Math.cos(2.7 * z + 1.3 * t + Math.sin(1.7 * x + t + seed)) +
    0.5 * Math.sin(5.3 * y - 2.2 * t + 4.1 * z + seed)
  );
}

/** A soft round sprite in `color`, used to glow the dots lit by the "analyzing" wave. */
function glowSprite(color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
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
  return canvas;
}

export type OrbShape = {
  size: number;
  particleCount: number;
  dotScale: number;
  minOpacity: number;
  brightnessScale: number;
};

/** Static poster of the idle orb (no animation). */
export function GlobePoster({ shape }: { shape: OrbShape }) {
  const dots = idleFrameDots(shape.size, shape.particleCount, shape.dotScale, shape.minOpacity, shape.brightnessScale);
  return (
    <svg aria-hidden="true" className="block size-full" fill="currentColor" focusable="false" viewBox={`0 0 ${shape.size} ${shape.size}`}>
      {dots.map((dot) => (
        <circle key={`${dot.cx}:${dot.cy}`} cx={dot.cx} cy={dot.cy} opacity={dot.opacity} r={dot.r} />
      ))}
    </svg>
  );
}

/** The live, animated orb. */
export function ParticleOrb({
  state = "idle",
  size = 320,
  particleCount = 720,
  minOpacity = 0.12,
  dotScale = 1,
  brightnessScale = 1,
  color = "currentColor",
  decorative = false,
  className,
}: Partial<OrbShape> & {
  state?: OrbState;
  color?: string;
  decorative?: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const poster = useMemo(
    () => idleFrameDots(size, particleCount, dotScale, minOpacity, brightnessScale),
    [size, particleCount, dotScale, minOpacity, brightnessScale],
  );
  const target = useRef(STATES[state]);
  useEffect(() => {
    target.current = STATES[state];
  }, [state]);

  // Draw loop: ease towards the target state, spin, then draw every front-facing dot.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const ratio = Math.min(screenScale(), 2);
    canvas.width = Math.round(size * ratio);
    canvas.height = Math.round(size * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = size < 48;
    const count = small ? Math.round(0.7 * particleCount) : particleCount;
    const points = lattice(count);
    let ink = color === "currentColor" ? getComputedStyle(canvas).color : color;
    let sprite = glowSprite(ink);
    const g = geometry(size, count, dotScale);
    const dot = emptyDot();
    const current: Motion = { ...STATES.idle };
    let angle = 0;
    let time = 0;
    let last = performance.now();
    let level = 0;
    let frame = 0;
    let noiseTime = 0;

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const speed = reduced.matches ? 0.35 : 1;
      time += dt * speed;
      // Follow theme changes when drawing in the text colour.
      if (color === "currentColor") {
        const next = getComputedStyle(canvas).color;
        if (next !== ink) {
          ink = next;
          sprite = glowSprite(ink);
        }
      }
      const ease = 1 - Math.exp(-(4 * dt));
      for (const key of MOTION_KEYS) current[key] += (target.current[key] - current[key]) * ease;
      angle += current.spin * g.spinBoost * dt * speed;

      // A synthetic "voice level" drives the talking ripple.
      const voice =
        (0.55 + 0.45 * Math.sin(9.3 * time)) * (0.5 + 0.5 * Math.sin(2.7 * time + 1.3)) * (0.7 + 0.3 * Math.sin(17.1 * time));
      level += (voice - level) * (1 - Math.exp(-(14 * dt)));

      const breath = 1 + 0.025 * current.breathe * g.breathBoost * Math.sin(1.6 * time * g.breathBoost) * speed;
      const scale = current.scale * breath + current.talk * level * 0.06;
      const turbulence = current.turbulence * speed * (0.085 * (0.65 + 0.7 * 0.5));
      const talk = current.talk * level;
      noiseTime += dt * speed * 1.4;

      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = ink;
      const glows: number[] = [];
      for (const point of points) {
        rotate(point, cos, sin, TILT_COS, TILT_SIN, dot);
        if (dot.visibility <= 0.001) continue;
        let swell = 0;
        let dx = 0;
        let dy = 0;
        let dz = 0;
        if (turbulence > 5e-4) {
          const t = noiseTime;
          dx = noise(point.x, point.y, point.z, t, 0) * turbulence;
          dy = noise(point.y, point.z, point.x, t, 2.1) * turbulence;
          dz = noise(point.z, point.x, point.y, t, 4.7) * turbulence;
          swell += noise(1.6 * point.x, 1.6 * point.y, 1.6 * point.z, 1.3 * t, point.phase) * turbulence * 0.6;
        }
        let wave = 0;
        if (current.wave > 0.001) {
          wave =
            (0.5 + 0.5 * Math.cos(Math.atan2(point.z, point.x) + 1.2 * Math.asin(point.y) - 2.6 * time)) ** 6 * current.wave;
          swell += 0.07 * wave;
        }
        if (talk > 0.001) swell += 0.05 * talk * Math.sin(5 * Math.acos(Math.max(-1, Math.min(1, dot.rz))) - 9 * time);
        project(dot, g, scale * (1 + swell), dx, dy, dz, minOpacity, current.brightness * brightnessScale, wave, 0.25 * talk);
        if (time === 0) roundDot(dot);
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
          const side = 6 * glows[i + 2]!;
          ctx.globalAlpha = 0.55 * glows[i + 3]!;
          ctx.drawImage(sprite, glows[i]! - side / 2, glows[i + 1]! - side / 2, side, side);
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
  }, [size, particleCount, color, minOpacity, dotScale, brightnessScale]);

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
        {poster.map((dot) => (
          <circle key={`${dot.cx}:${dot.cy}`} cx={dot.cx} cy={dot.cy} r={dot.r} opacity={dot.opacity} />
        ))}
      </svg>
    </span>
  );
}
