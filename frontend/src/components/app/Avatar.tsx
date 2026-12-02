"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/milepay/format";

type Status = "loading" | "loaded" | "failed";

/**
 * A round avatar: the photo when it exists, initials underneath while it loads or if it's
 * missing / fails (onError, plus a check after hydration for images that failed before React
 * attached its handlers). Decorative by default: the name is usually printed next to it.
 *
 * ```tsx
 * <Avatar name={user.name} src={user.avatar} size={36} />
 * ```
 */
export function Avatar({
  name,
  src,
  size = 32,
  className,
  tone = "plate",
  label,
  ring,
}: {
  name: string;
  src?: string | null;
  /** Pixels. */
  size?: number;
  className?: string;
  /** Initials colours: plate (grey) or ink (dark). */
  tone?: "plate" | "ink";
  /** Accessible name; leave empty when the name is visible next to it. */
  label?: string;
  /** White ring (for overlapping stacks). */
  ring?: boolean;
}) {
  const [status, setStatus] = useState<Status>("loading");
  const img = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setStatus("loading");
    const el = img.current;
    if (el?.complete) setStatus(el.naturalWidth > 0 ? "loaded" : "failed");
  }, [src]);

  return (
    <span
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={cn(
        "relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold select-none",
        tone === "ink" ? "bg-hp-ink text-hp-on-ink" : "bg-hp-well text-hp-ink",
        ring && "ring-2 ring-hp-raised",
        className,
      )}
      role={label ? "img" : undefined}
      style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.36)) }}
    >
      <span className="leading-none tracking-[0.02em]">{initials(name)}</span>
      {src && status !== "failed" ? (
        <img
          alt=""
          className={cn(
            "absolute inset-0 size-full object-cover transition-opacity duration-300 ease-out motion-reduce:transition-none",
            status === "loaded" ? "opacity-100" : "opacity-0",
          )}
          decoding="async"
          draggable={false}
          height={size}
          loading="lazy"
          onError={() => setStatus("failed")}
          onLoad={() => setStatus("loaded")}
          ref={img}
          src={src}
          width={size}
        />
      ) : null}
    </span>
  );
}

/** Overlapping avatars (LoopAI's platform/client stacks). */
export function AvatarStack({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("flex items-center -space-x-2.5", className)}>{children}</span>;
}
