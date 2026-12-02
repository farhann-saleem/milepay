"use client";

// Team: 8x.life's #team scroll sequence, rebuilt with DOM layers and `motion`'s useScroll.
// A sticky stage (100vh) inside a tall track. Each person is one full screen layer whose clip-path
// window and photo transform move between a card and the full screen:
//   1. the first card stands alone, its name one word per line over its right edge,
//   2. it grows to full screen; name (solid) and role (outlined) run past as a huge marquee
//      behind the person,
//   3. a wobbly blob reveals the next person in their own tint, with their own marquee,
//   4. the last person shrinks into the centred two card row, uncovering the other card, and the
//      names rise under the cards.
// Sizes follow 8x (measured at 1024 x 723 and 1512 x 945): cards 60% of the viewport tall at 4:5,
// gap 9% of a card, corner 4%, names fill the card width, role 6% of the card width.
// Phones and prefers-reduced-motion get the finished row with no pinning (phones keep a small
// marquee on each card while it is on screen).
import { useMotionValueEvent, useScroll } from "motion/react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react";
import { SectionBadge } from "@/components/ui/Overline";
import { useOnScreen, useStill } from "@/lib/motion";
import { heading, intro, team, type TeamMember } from "./data";
import {
  blobPolygon,
  cardCropStyle,
  clamp01,
  coverRect,
  easeInOut,
  easeOut,
  introRect,
  lerp,
  lerpRect,
  timeline,
  type Rect,
} from "./geometry";
import { TintedPhoto } from "./TintedPhoto";
import { capRatio, fitWords, NAME_TRACKING, useNameFit, type NameFit } from "./typeFit";

const WIDE = "(min-width: 810px)";
function subscribeWide(onChange: () => void) {
  const q = window.matchMedia(WIDE);
  q.addEventListener("change", onChange);
  return () => q.removeEventListener("change", onChange);
}
const useWide = () => useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => false);

/** Height of the floating nav (top-2 + h-16) that the stage keeps clear of. */
const NAV_H = 72;

/** Content width of `page-measure`, usable inside calc(). */
const ROW = "(min(100vw - 2 * var(--page-margin), var(--page-max)) - 2 * var(--page-gutter))";

export function TeamClient() {
  const still = useStill();
  const wide = useWide();
  const fit = useNameFit(team.map((m) => m.name));
  const pinned = wide && !still;
  return (
    <>
      <Header />
      {pinned ? <TeamPinned fit={fit} /> : <TeamStatic fit={fit} animateMarquee={!still} />}
    </>
  );
}

/** Badge, title and one line of intro, in the page column like every section. */
function Header() {
  return (
    <header className="page-measure flex items-end justify-between gap-x-12 gap-y-5 pt-[128px] max-desktop:flex-col max-desktop:items-start max-desktop:pt-24 max-tablet:pt-[72px]">
      <div className="grid justify-items-start gap-6">
        <SectionBadge>Team</SectionBadge>
        <h2 id="team-title" className="m-0 font-display text-[56px] leading-[1.05] text-balance text-hp-ink max-desktop:text-[44px] max-tablet:text-[34px]">
          {heading}
        </h2>
      </div>
      <p className="m-0 max-w-[420px] text-lg leading-7 text-pretty text-hp-muted max-tablet:text-base">{intro}</p>
    </header>
  );
}

/** Huge name (solid) then role (outlined), one line, white like 8x. */
function MarqueeText({ member, className = "", style }: { member: TeamMember; className?: string; style?: CSSProperties }) {
  return (
    <div
      className={`flex w-max items-baseline gap-[0.3em] font-[family-name:var(--font-team)] font-normal whitespace-nowrap uppercase leading-none ${className}`}
      style={{ letterSpacing: `${NAME_TRACKING}em`, ...style }}
    >
      <span className="text-white">{member.name}</span>
      <span className="text-transparent [-webkit-text-stroke:max(1.5px,0.012em)_#fff]">{member.role}</span>
    </div>
  );
}

/** One card in the row: photo card, big name filling the card width, small role line. */
function Slot({
  member,
  index,
  fit,
  cardRef,
  nameRef,
  drawn,
  children,
}: {
  member: TeamMember;
  index: number;
  fit: NameFit | null;
  cardRef?: Ref<HTMLDivElement>;
  nameRef?: Ref<HTMLDivElement>;
  /** True when an animated layer draws the photo over this card. */
  drawn?: boolean;
  children?: ReactNode;
}) {
  const lines = fit?.lines[index];
  return (
    <li className="w-(--cw) shrink-0 [container-type:inline-size]">
      <div
        ref={cardRef}
        className={`relative aspect-[4/5] overflow-hidden rounded-[4cqw] ${drawn ? "opacity-0" : ""}`}
        style={{ backgroundColor: member.tint }}
      >
        {drawn ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={member.photo.src} alt={member.photo.alt} className="absolute inset-0 size-full object-cover" loading="lazy" />
        ) : (
          <TintedPhoto member={member} alt={member.photo.alt} className="absolute" style={cardCropStyle(member)} />
        )}
        {children}
      </div>
      <div ref={nameRef} className={drawn ? "opacity-0" : ""}>
        <h3
          className="m-0 mt-[5.4cqw] font-[family-name:var(--font-team)] font-normal uppercase leading-[0.86] text-hp-ink text-balance"
          style={{ fontSize: fit ? `${fit.size}cqw` : "11cqw", letterSpacing: `${NAME_TRACKING}em` }}
        >
          {lines
            ? lines.map((l, k) => (
                <span key={k} className="block whitespace-nowrap">
                  {l}
                  {k < lines.length - 1 ? " " : ""}
                </span>
              ))
            : member.name}
        </h3>
        <p className="m-0 mt-[2.4cqw] font-sans text-[clamp(13px,3.4cqw,16px)] leading-[1.3] text-hp-muted">{member.role}</p>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------ static (phones, reduced motion) */

function TeamStatic({ fit, animateMarquee }: { fit: NameFit | null; animateMarquee: boolean }) {
  return (
    <div className="page-measure pt-14 pb-[128px] max-desktop:pb-24 max-tablet:pt-10 max-tablet:pb-[72px]">
      {/* 8x's row: two 453px cards at most, 9% gap, centred; on phones one card per row, centred. */}
      <ul className="m-0 flex list-none flex-wrap justify-center gap-(--gap) p-0 [--cw:min(453px,calc((100%-41px)/2))] [--gap:calc(var(--cw)*0.09)] max-tablet:flex-col max-tablet:items-center max-tablet:[--cw:min(420px,100%)] max-tablet:[--gap:40px]">
        {team.map((m, i) => (
          <Slot key={m.name} member={m} index={i} fit={fit}>
            <SmallMarquee member={m} animate={animateMarquee} />
          </Slot>
        ))}
      </ul>
    </div>
  );
}

/** Phone version of the marquee: a small band along the bottom of the card, looping while on screen. */
function SmallMarquee({ member, animate }: { member: TeamMember; animate: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const run = useRef<HTMLDivElement>(null);
  const on = useOnScreen(box);
  useEffect(() => {
    const el = run.current;
    if (!el || !animate || !on) return;
    const a = el.animate([{ transform: "translateX(0)" }, { transform: "translateX(-50%)" }], {
      duration: 14000,
      iterations: Infinity,
      easing: "linear",
    });
    return () => a.cancel();
  }, [animate, on]);
  return (
    <div
      ref={box}
      aria-hidden="true"
      className="absolute inset-x-0 bottom-0 hidden overflow-hidden pt-10 pb-4 [background:linear-gradient(to_top,rgb(0_0_0/0.35),transparent)] max-tablet:block"
    >
      <div ref={run} className="flex w-max gap-[0.3em] text-[44px]">
        <MarqueeText member={member} />
        <MarqueeText member={member} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ pinned scroll sequence */

type Geo = {
  W: number;
  H: number;
  radius: number;
  intro: Rect;
  introCard: Rect;
  slots: Rect[];
  cards: Rect[];
  fulls: Rect[];
  text: number[];
};

function TeamPinned({ fit }: { fit: NameFit | null }) {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cardEls = useRef<(HTMLDivElement | null)[]>([]);
  const layerEls = useRef<(HTMLDivElement | null)[]>([]);
  const figureEls = useRef<(HTMLDivElement | null)[]>([]);
  const marqueeBoxEls = useRef<(HTMLDivElement | null)[]>([]);
  const marqueeEls = useRef<(HTMLDivElement | null)[]>([]);
  const nameEls = useRef<(HTMLDivElement | null)[]>([]);
  const introName = useRef<HTMLDivElement>(null);
  const introRole = useRef<HTMLParagraphElement>(null);
  const introLines = useRef<(HTMLSpanElement | null)[]>([]);
  const geo = useRef<Geo | null>(null);
  const on = useOnScreen(track);
  const n = team.length;
  const tl = useMemo(() => timeline(n), [n]);
  const first = team[0]!;
  const firstWords = first.name.split(/\s+/);

  // From the moment the track's top enters the viewport (s = -1) to the end of the pin (s = total).
  const { scrollYProgress } = useScroll({ target: track, offset: ["start end", "end end"] });

  const apply = useCallback(
    (p: number) => {
      const g = geo.current;
      if (!g) return;
      const s = p * (tl.total + 1) - 1;
      const full: Rect = { x: 0, y: 0, w: g.W, h: g.H };
      const lastStart = n > 1 ? tl.blobEnd(1) : tl.shrinkStart;
      for (let i = 0; i < n; i++) {
        const layer = layerEls.current[i];
        const figure = figureEls.current[i];
        const marquee = marqueeEls.current[i];
        if (!layer || !figure || !marquee) continue;
        // e: 0 = card, 1 = full screen. blob: reveal progress of this layer (i >= 1).
        let e = 0;
        let blob: number | null = null;
        let hidden = false;
        const last = i === n - 1;
        const shrinking = 1 - easeInOut(clamp01((s - tl.shrinkStart) / tl.shrink));
        // The first card starts in 8x's opening position, later cards (and the end) in the row.
        let from = g.slots[i]!;
        let fromImg = g.cards[i]!;
        if (i === 0) {
          const grown = easeInOut(clamp01((s - tl.growStart) / tl.grow));
          if (s < lastStart) {
            from = g.intro;
            fromImg = g.introCard;
            e = grown;
          } else e = last ? shrinking : 0;
        } else if (s < tl.blobStart(i)) {
          hidden = true;
        } else if (s < tl.blobEnd(i)) {
          e = 1;
          blob = clamp01((s - tl.blobStart(i)) / tl.blob);
        } else if (last) {
          e = shrinking;
        } else {
          e = s < tl.blobEnd(i + 1) ? 1 : 0;
        }

        layer.style.visibility = hidden ? "hidden" : "visible";
        if (hidden) continue;
        const win = lerpRect(from, full, e);
        const r = lerp(g.radius, 0, e);
        if (blob !== null) {
          const reach = Math.hypot(g.W, g.H) * 0.62;
          layer.style.clipPath = blobPolygon(g.W / 2, g.H * 0.48, easeInOut(blob) * reach, blob * 5);
        } else {
          layer.style.clipPath = `inset(${win.y}px ${g.W - win.x - win.w}px ${g.H - win.y - win.h}px ${win.x}px round ${r}px)`;
        }
        const img = lerpRect(fromImg, g.fulls[i]!, e);
        figure.style.transform = `translate3d(${img.x}px, ${img.y}px, 0) scale(${img.w / g.fulls[i]!.w})`;

        // Marquee: linear with scroll (about 2.5 px per px, like 8x) from when this person starts
        // to take the screen until the next one has.
        const a = i === 0 ? tl.growStart : tl.blobStart(i);
        const b = last ? tl.shrinkStart + tl.shrink * 0.5 : tl.blobEnd(i + 1);
        const run = clamp01((s - a) / (b - a));
        const x = lerp(g.W * 0.55, -(g.text[i]! - g.W * 0.32), run);
        marquee.style.transform = `translate3d(${x}px, 0, 0)`;
        const box = marqueeBoxEls.current[i];
        if (box) box.style.opacity = String(blob !== null ? 1 : clamp01((e - 0.45) / 0.4));
      }

      // Opening name: each word rises into place as the stage arrives, then slides off as the card grows.
      const out = clamp01((s - tl.growStart) / (tl.grow * 0.45));
      introLines.current.forEach((el, k) => {
        if (!el) return;
        const t = easeOut(clamp01((s + 0.55 - k * 0.08) / 0.45));
        el.style.transform = `translate3d(0, ${(1 - t) * 105}%, 0)`;
      });
      const nameBox = introName.current;
      if (nameBox) {
        nameBox.style.opacity = String(1 - out);
        nameBox.style.translate = `${out * 48}px 0`;
      }
      const role = introRole.current;
      if (role) {
        role.style.opacity = String((1 - out) * easeOut(clamp01((s + 0.2) / 0.3)));
        role.style.translate = `${out * 48}px 0`;
      }

      // Names rise under the cards once the row has settled (8x's rise curve, staggered).
      for (let i = 0; i < n; i++) {
        const el = nameEls.current[i];
        if (!el) continue;
        const t = easeOut(clamp01((s - tl.namesStart - i * 0.08) / tl.names));
        el.style.opacity = String(t);
        el.style.transform = `translate3d(0, ${(1 - t) * 28}px, 0)`;
      }
    },
    [n, tl],
  );

  const measure = useCallback(() => {
    const st = stage.current;
    if (!st) return;
    const box = st.getBoundingClientRect();
    const W = st.clientWidth;
    const H = st.clientHeight;
    const slots = team.map((_, i) => {
      const r = cardEls.current[i]?.getBoundingClientRect();
      return r ? { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height } : { x: 0, y: 0, w: 0, h: 0 };
    });
    const full: Rect = { x: 0, y: 0, w: W, h: H };
    const fulls = team.map((m) => coverRect(full, m, 1, 0.4));
    const cards = team.map((m, i) => coverRect(slots[i]!, m, m.cardZoom, 0.42));
    const intro = introRect(W, H, NAV_H);
    const introCard = coverRect(intro, first, first.cardZoom, 0.42);
    team.forEach((m, i) => {
      const f = fulls[i]!;
      const fig = figureEls.current[i];
      if (fig) {
        fig.style.width = `${f.w}px`;
        fig.style.height = `${f.h}px`;
      }
      // Marquee near face height (8x: centred at 47% of the screen); hidden in a soft vertical
      // band where the person stands, so it reads as passing behind them.
      const mb = marqueeBoxEls.current[i];
      if (mb) {
        const cx = f.x + (m.focus[0] / 100) * f.w;
        const cy = Math.min(Math.max(f.y + (m.focus[1] / 100) * f.h, H * 0.38), H * 0.5);
        const half = f.h * 0.15;
        const soft = f.h * 0.07;
        mb.style.top = `${cy - mb.offsetHeight * 0.5}px`;
        const mask = `linear-gradient(90deg, #000 ${cx - half - soft}px, transparent ${cx - half}px, transparent ${cx + half}px, #000 ${cx + half + soft}px)`;
        mb.style.maskImage = mask;
        mb.style.setProperty("-webkit-mask-image", mask);
      }
    });
    // Opening name, one word per line from 73% across the card, as wide as the screen allows.
    const nameBox = introName.current;
    if (nameBox) {
      const left = intro.x + intro.w * 0.73;
      const maxW = Math.min(W * 0.884, W - 24) - left;
      const { size } = fitWords(first.name, maxW, (H * 0.13) / capRatio());
      nameBox.style.left = `${left}px`;
      nameBox.style.top = `${intro.y + intro.h * 0.106}px`;
      nameBox.style.fontSize = `${size}px`;
      const role = introRole.current;
      if (role) {
        role.style.left = `${intro.x + intro.w + 10}px`;
        role.style.top = `${Math.max(intro.y + intro.h * 0.594, intro.y + intro.h * 0.106 + nameBox.offsetHeight + 16)}px`;
      }
    }
    const text = team.map((_, i) => marqueeEls.current[i]?.scrollWidth ?? W);
    const radius = Number.parseFloat(getComputedStyle(cardEls.current[0] ?? st).borderTopLeftRadius) || 16;
    geo.current = { W, H, radius, intro, introCard, slots, cards, fulls, text };
    apply(scrollYProgress.get());
  }, [apply, first, scrollYProgress]);

  useLayoutEffect(() => {
    measure();
    const st = stage.current;
    if (!st) return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(st);
    document.fonts?.ready.then(() => measure());
    return () => ro.disconnect();
  }, [measure, fit]);

  useEffect(() => {
    if (on) apply(scrollYProgress.get());
  }, [on, apply, scrollYProgress]);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (on) apply(p);
  });

  return (
    <div ref={track} className="relative" style={{ height: `${(tl.total + 1) * 100}vh` }}>
      <div
        ref={stage}
        className="sticky top-0 h-screen overflow-hidden"
        style={
          {
            // 8x: card 60% of the viewport tall (4:5), gap 9% of a card; smaller when the row or
            // the names would not fit.
            "--cw": `min(48vh, calc((100vh - ${NAV_H + 48}px) / 1.66), calc(${ROW} / 2.09))`,
            "--gap": "calc(var(--cw) * 0.09)",
          } as CSSProperties
        }
      >
        <div className="absolute inset-0 flex items-center justify-center" style={{ paddingTop: NAV_H }}>
          <ul className="m-0 flex list-none gap-(--gap) p-0">
            {team.map((m, i) => (
              <Slot
                key={m.name}
                member={m}
                index={i}
                fit={fit}
                drawn
                cardRef={(el) => {
                  cardEls.current[i] = el;
                }}
                nameRef={(el) => {
                  nameEls.current[i] = el;
                }}
              />
            ))}
          </ul>
        </div>

        {/* 8x's opening frame: the first name, one word per line, over the card's right edge. */}
        {n > 1 ? (
          <>
            <div
              ref={introName}
              aria-hidden="true"
              className="pointer-events-none absolute z-10 font-[family-name:var(--font-team)] font-normal uppercase leading-[0.86] text-hp-ink"
              style={{ letterSpacing: `${NAME_TRACKING}em` }}
            >
              {firstWords.map((w, k) => (
                <span key={k} className="block overflow-hidden pb-[0.04em]">
                  <span
                    ref={(el) => {
                      introLines.current[k] = el;
                    }}
                    className="block whitespace-nowrap"
                  >
                    {w}
                  </span>
                </span>
              ))}
            </div>
            <p ref={introRole} aria-hidden="true" className="pointer-events-none absolute z-10 m-0 text-[clamp(14px,2.1vh,22px)] leading-[1.2] text-hp-muted">
              {first.role}
            </p>
          </>
        ) : null}

        {/* One full screen layer per person, later people on top. */}
        {team.map((m, i) => (
          <div
            key={m.name}
            ref={(el) => {
              layerEls.current[i] = el;
            }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ zIndex: i + 1, visibility: i === 0 ? "visible" : "hidden" }}
          >
            <div
              ref={(el) => {
                figureEls.current[i] = el;
              }}
              className="absolute top-0 left-0 origin-top-left will-change-transform"
            >
              <TintedPhoto member={m} className="absolute inset-0" />
            </div>
            <div
              ref={(el) => {
                marqueeBoxEls.current[i] = el;
              }}
              className="absolute inset-x-0 top-1/3 opacity-0"
            >
              <div
                ref={(el) => {
                  marqueeEls.current[i] = el;
                }}
                className="w-max will-change-transform"
              >
                <MarqueeText member={m} className="text-[24vh]" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
