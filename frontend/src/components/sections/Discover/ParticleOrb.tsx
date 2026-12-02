"use client";

// Particle orb: a sphere of dots (Fibonacci lattice) that spins, breathes and lights up from the
// top-left, drawn on a canvas every frame. Until the first frame is painted an SVG poster of the
// idle pose is shown, so the server HTML already looks right.
// Rewritten from cal.com's `ParticleOrb`; the microphone/analyser input (unused on the homepage)
// is left out.
import { useEffect, useMemo, useRef } from "react";
import { screenScale } from "@/lib/motion";
import { cn } from "@/lib/cn";

export type OrbState = "idle" | "active" | "listening" | "analyzing" | "talking";
type Pose = { spin: number; breathe: number; brightness: number; turbulence: number; wave: number; talk: number; scale: number };

/** Target pose for each state; the live pose eases toward it. */
const POSES: Record<OrbState, Pose> = {
  idle: { spin: 0.12, breathe: 1, brightness: 0.72, turbulence: 0, wave: 0, talk: 0, scale: 0.95 },
  active: { spin: 0.45, breathe: 0.35, brightness: 1, turbulence: 0, wave: 0, talk: 0, scale: 1 },
  listening: { spin: 0.22, breathe: 0, brightness: 0.95, turbulence: 1, wave: 0, talk: 0, scale: 1 },
  analyzing: { spin: 0.6, breathe: 0, brightness: 0.8, turbulence: 0, wave: 1, talk: 0, scale: 0.98 },
  talking: { spin: 0.32, breathe: 0, brightness: 1, turbulence: 0, wave: 0, talk: 1, scale: 1 },
};
const POSE_KEYS = Object.keys(POSES.idle) as (keyof Pose)[];

const LIGHT_LEN = Math.hypot(0.5, -0.6, 0.65);
/** Direction of the light (up and to the left, towards the viewer). */
const LIGHT = { x: 0.5 / LIGHT_LEN, y: -0.6 / LIGHT_LEN, z: 0.65 / LIGHT_LEN };
/** Fixed forward tilt of the sphere. */
const TILT_COS = 0.9393727128473789;
const TILT_SIN = -0.34289780745545134;

type Point = { x: number; y: number; z: number; phase: number };
type Projected = { rx: number; ry: number; rz: number; visibility: number; cx: number; cy: number; dotSize: number; r: number; opacity: number };
type Layout = { radius: number; center: number; maxDot: number; spinBoost: number; breathBoost: number };

const smoothstep = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Sphere radius and dot size for a canvas size; small orbs spin and breathe a bit more. */
function layoutFor(size: number, count: number, dotScale: number): Layout {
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

const emptyProjection = (): Projected => ({ rx: 0, ry: 0, rz: 0, visibility: 0, cx: 0, cy: 0, dotSize: 0, r: 0, opacity: 0 });

/** Rounds to 6 decimals so the first canvas frame and the SVG poster agree exactly. */
function round6(p: Projected) {
  p.cx = Math.round(1e6 * p.cx) / 1e6;
  p.cy = Math.round(1e6 * p.cy) / 1e6;
  p.r = Math.round(1e6 * p.r) / 1e6;
  p.opacity = Math.round(1e6 * p.opacity) / 1e6;
}

/** Spins a point around the vertical axis, then tilts it; dots fade out as they turn away. */
function rotate(pt: Point, cos: number, sin: number, tiltCos: number, tiltSin: number, out: Projected) {
  out.rx = pt.x * cos + pt.z * sin;
  const z = -pt.x * sin + pt.z * cos;
  out.ry = pt.y * tiltCos - z * tiltSin;
  out.rz = pt.y * tiltSin + z * tiltCos;
  out.visibility = smoothstep(-0.2, 0.25, out.rz);
}

/** Projects a rotated point with a little perspective and works out its dot size and opacity. */
function project(
  p: Projected,
  layout: Layout,
  scale: number,
  dx: number,
  dy: number,
  dz: number,
  minOpacity: number,
  brightness: number,
  wave: number,
  glow: number,
) {
  const perspective = 1 / (1 - (p.rz * scale + dz) * 0.12);
  p.cx = layout.center + (p.rx * scale + dx) * layout.radius * perspective;
  p.cy = layout.center + (p.ry * scale + dy) * layout.radius * perspective;
  const lit = 0.1 + 0.9 * Math.max(0, p.rx * LIGHT.x + p.ry * LIGHT.y + p.rz * LIGHT.z) ** 1.15;
  const facing = Math.max(0.05, p.rz) ** 0.35;
  p.dotSize = layout.maxDot * (0.22 + 0.78 * lit) * facing * perspective * (1 + 0.45 * wave);
  p.r = Math.max(0.3, p.dotSize);
  p.opacity = Math.min(1, (minOpacity + (1 - minOpacity) * lit) * brightness * p.visibility * (1 + glow) + 0.9 * wave);
}

/** Evenly spread points on a unit sphere (Fibonacci lattice). */
function fibonacciSphere(count: number): Point[] {
  const points: Point[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    points.push({ x: Math.cos(theta) * r, y, z: Math.sin(theta) * r, phase: (12.9898 * i) % (2 * Math.PI) });
  }
  return points;
}

/** Smooth pseudo-noise used to jitter dots in the "listening" state. */
function noise(a: number, b: number, c: number, t: number, phase: number) {
  return (
    Math.sin(2.3 * a + 1.1 * t + phase + Math.sin(3.1 * b - 0.7 * t)) *
      Math.cos(2.7 * c + 1.3 * t + Math.sin(1.7 * a + t + phase)) +
    0.5 * Math.sin(5.3 * b - 2.2 * t + 4.1 * c + phase)
  );
}

/** Dots of the idle pose at time zero: the static SVG poster. */
export function idleFrameDots(size: number, particleCount: number, dotScale: number, minOpacity: number, brightnessScale: number) {
  const small = size < 48;
  const count = small ? Math.round(0.7 * particleCount) : particleCount;
  const layout = layoutFor(size, count, dotScale);
  const dots: { cx: number; cy: number; r: number; opacity: number }[] = [];
  const p = emptyProjection();
  for (const pt of fibonacciSphere(count)) {
    rotate(pt, 1, 0, TILT_COS, TILT_SIN, p);
    if (p.visibility <= 0.001) continue;
    project(p, layout, POSES.idle.scale, 0, 0, 0, minOpacity, POSES.idle.brightness * brightnessScale, 0, 0);
    round6(p);
    if (small && p.r < 0.5) continue;
    if (small) p.r = Math.max(p.r, 0.75);
    dots.push({ cx: p.cx, cy: p.cy, r: p.r, opacity: p.opacity });
  }
  return dots;
}

/** Soft radial sprite used for the glow of "analyzing" waves. */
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

export type ParticleOrbProps = {
  state?: OrbState;
  size?: number;
  particleCount?: number;
  minOpacity?: number;
  dotScale?: number;
  brightnessScale?: number;
  color?: string;
  glowColor?: string;
  /** Hide from assistive tech (the orb is decoration next to a label). */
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
  const poster = useMemo(
    () => idleFrameDots(size, particleCount, dotScale, minOpacity, brightnessScale),
    [size, particleCount, dotScale, minOpacity, brightnessScale],
  );
  const target = useRef(POSES[state]);
  useEffect(() => {
    target.current = POSES[state];
  }, [state]);

  // Animation loop: ease the pose toward the target state, rotate every dot and draw it.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(screenScale(), 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = size < 48;
    const points = fibonacciSphere(small ? Math.round(0.7 * particleCount) : particleCount);
    let fill = color === "currentColor" ? getComputedStyle(canvas).color : color;
    let glowFill = glowColor ?? fill;
    let sprite = glowSprite(glowFill);
    const layout = layoutFor(size, points.length, dotScale);
    const { spinBoost, breathBoost } = layout;
    const p = emptyProjection();
    const pose: Pose = { ...POSES.idle };
    let angle = 0;
    let clock = 0;
    let last = performance.now();
    let talkLevel = 0;
    let frame = 0;
    let noiseClock = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      // Reduced motion keeps the orb alive but at about a third of the speed.
      const speed = reduced.matches ? 0.35 : 1;
      clock += dt * speed;

      // Follow theme changes when drawing in currentColor.
      if (color === "currentColor") {
        const current = getComputedStyle(canvas).color;
        if (current !== fill) {
          fill = current;
          if (glowColor === undefined) sprite = glowSprite((glowFill = current));
        }
      }

      const ease = 1 - Math.exp(-(4 * dt));
      for (const key of POSE_KEYS) pose[key] += (target.current[key] - pose[key]) * ease;
      angle += pose.spin * spinBoost * dt * speed;

      // A made-up speech envelope drives the "talking" ripple.
      const envelope =
        (0.55 + 0.45 * Math.sin(9.3 * clock)) * (0.5 + 0.5 * Math.sin(2.7 * clock + 1.3)) * (0.7 + 0.3 * Math.sin(17.1 * clock));
      talkLevel += (envelope - talkLevel) * (1 - Math.exp(-(14 * dt)));

      const breath = 1 + 0.025 * pose.breathe * breathBoost * Math.sin(1.6 * clock * breathBoost) * speed;
      const scale = pose.scale * breath + pose.talk * talkLevel * 0.06;
      const turbulence = pose.turbulence * speed * (0.085 * (0.65 + 0.7 * 0.5));
      const talk = pose.talk * talkLevel;
      noiseClock += dt * speed * 1.4;

      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = fill;
      const glows: number[] = [];
      for (const pt of points) {
        rotate(pt, cos, sin, TILT_COS, TILT_SIN, p);
        const { rz, visibility } = p;
        if (visibility <= 0.001) continue;
        let grow = 0;
        let dx = 0;
        let dy = 0;
        let dz = 0;
        if (turbulence > 5e-4) {
          const t = noiseClock;
          dx = noise(pt.x, pt.y, pt.z, t, 0) * turbulence;
          dy = noise(pt.y, pt.z, pt.x, t, 2.1) * turbulence;
          dz = noise(pt.z, pt.x, pt.y, t, 4.7) * turbulence;
          grow += noise(1.6 * pt.x, 1.6 * pt.y, 1.6 * pt.z, 1.3 * t, pt.phase) * turbulence * 0.6;
        }
        // "analyzing": a bright band sweeps around the sphere.
        let wave = 0;
        if (pose.wave > 0.001) {
          wave = (0.5 + 0.5 * Math.cos(Math.atan2(pt.z, pt.x) + 1.2 * Math.asin(pt.y) - 2.6 * clock)) ** 6 * pose.wave;
          grow += 0.07 * wave;
        }
        // "talking": rings ripple outward from the front.
        if (talk > 0.001) grow += 0.05 * talk * Math.sin(5 * Math.acos(Math.max(-1, Math.min(1, rz))) - 9 * clock);
        project(p, layout, scale * (1 + grow), dx, dy, dz, minOpacity, pose.brightness * brightnessScale, wave, 0.25 * talk);
        if (clock === 0) round6(p);
        if (small && p.r < 0.5) continue;
        if (small) p.r = Math.max(p.r, 0.75);
        ctx.globalAlpha = p.opacity;
        ctx.beginPath();
        ctx.arc(p.cx, p.cy, p.r, 0, 2 * Math.PI);
        ctx.fill();
        if (wave > 0.04) glows.push(p.cx, p.cy, p.dotSize, wave * visibility);
      }
      if (glows.length) {
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < glows.length; i += 4) {
          const strength = glows[i + 3] ?? 0;
          const d = 6 * (glows[i + 2] ?? 0);
          ctx.globalAlpha = 0.55 * strength;
          ctx.drawImage(sprite, (glows[i] ?? 0) - d / 2, (glows[i + 1] ?? 0) - d / 2, d, d);
        }
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.globalAlpha = 1;
      // Hide the SVG poster once the canvas has a frame.
      if (!canvas.hasAttribute("data-painted")) canvas.dataset.painted = "";
      frame = requestAnimationFrame(tick);
    };
    tick(last);
    return () => {
      cancelAnimationFrame(frame);
      delete canvas.dataset.painted;
    };
  }, [size, particleCount, color, glowColor, minOpacity, dotScale, brightnessScale]);

  return (
    <span className={cn("relative block shrink-0", className)} style={{ width: size, height: size }}>
      <canvas
        aria-hidden={decorative || undefined}
        aria-label={decorative ? undefined : `Assistant orb, ${state}`}
        className="peer absolute inset-0 block size-full opacity-0 data-[painted]:opacity-100"
        ref={canvasRef}
        role={decorative ? undefined : "img"}
      />
      <svg
        aria-hidden="true"
        className="absolute inset-0 block size-full peer-data-[painted]:hidden"
        fill={color}
        focusable="false"
        height={size}
        style={{ margin: 0, opacity: 1 }}
        viewBox={`0 0 ${size} ${size}`}
        width={size}
      >
        {poster.map((dot) => (
          <circle cx={dot.cx} cy={dot.cy} key={`${dot.cx}:${dot.cy}`} opacity={dot.opacity} r={dot.r} />
        ))}
      </svg>
    </span>
  );
}
