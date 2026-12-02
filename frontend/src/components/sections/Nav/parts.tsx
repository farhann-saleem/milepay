// Small building blocks shared by the desktop mega-menus and the mobile menu.
import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { filmSrc, objectPosition, type FilmPhoto } from "./data";

// ---- class strings (exact copies of cal.com's) ----

/** Nav bar text links and mega-menu triggers. */
export const NAV_ITEM =
  "flex h-9 shrink-0 select-none items-center gap-1 whitespace-nowrap rounded-lg px-2.5 font-medium text-[14px] text-hp-ink outline-none focus-visible:ring-2 focus-visible:ring-ring xl:px-3.5 dark:text-foreground";
/** NAV_ITEM with a hover tint, for links that are not mega-menu targets (Sign in, Try the demo). */
export const NAV_ITEM_HOVER = cn(NAV_ITEM, "transition-colors duration-150 ease-out hover:bg-foreground/4");
/** A big card link (photo + title + description) with a rounded hover plate. */
export const CARD_LINK =
  "group -m-2 block rounded-2xl p-2 no-underline outline-none transition-colors duration-100 ease-out hover:bg-foreground/4 focus-visible:bg-foreground/4 focus-visible:ring-2 focus-visible:ring-foreground/40";
/** A text row link (title + one-line description). */
export const ROW_LINK =
  "-mx-3 block rounded-lg px-3 py-2.5 no-underline outline-none transition-colors duration-150 ease-out hover:bg-foreground/4 focus-visible:bg-foreground/4 focus-visible:ring-2 focus-visible:ring-foreground/40";
/** Small grey heading above a column. */
export const COLUMN_HEADING = "m-0 mb-1.5 text-[13px] text-muted-foreground leading-5";

/** A MilePay photo that fills its (relative) parent, like next/image with `fill`. */
export function FilmImage({
  photo,
  className,
  loading = "lazy",
  style,
  current,
}: {
  photo: FilmPhoto;
  className?: string;
  loading?: "lazy" | "eager";
  style?: CSSProperties;
  /** Sets `data-current` (the visible photo in a cross-fading stack). */
  current?: boolean;
}) {
  return (
    <img
      alt=""
      data-current={current || undefined}
      loading={loading}
      decoding="async"
      data-nimg="fill"
      className={className}
      src={filmSrc(photo.photo)}
      style={{
        position: "absolute",
        height: "100%",
        width: "100%",
        inset: "0px",
        objectPosition: objectPosition(photo.focus),
        color: "transparent",
        ...style,
      }}
    />
  );
}
