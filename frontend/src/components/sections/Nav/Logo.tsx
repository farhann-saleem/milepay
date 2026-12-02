"use client";

// The MilePay wordmark in the nav: a photo "develops" inside the logo shape on load (cal.com's
// print effect), and a right-click opens a brand menu (download / copy the wordmark SVG,
// download the app icon, open the demo).
import { ContextMenu } from "@base-ui/react/context-menu";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ClipboardCopyIcon, DownloadIcon, ExternalLinkIcon, ImageIcon } from "./icons";
import { demoLinks } from "./data";
import { develop, passes, show } from "./print";

const LOGO_SRC = "/milepay/logo.svg";
const ICON_SRC = "/milepay/icon.svg";

// The film photo printed inside the logo (hands on a laptop, a cup of coffee), and cal.com's
// timing for it.
const PHOTO = { src: "/milepay/film/dev-hands-laptop.webp", focusY: 0.65 };
const TIMING = { coarsest: 1, finest: 1, stepMs: 150, holdMs: 500, fadeMs: 450 };
const TONE = { levels: 6, contrast: 1.05 };

type Phase = "waiting" | "developing" | "fading" | "done";

/**
 * Logo with a one-off print effect: once the photo decodes it is dithered onto a canvas masked
 * by the logo (one pass per cell size, 150ms apart), held 500ms, then faded out over 450ms.
 * Skipped entirely with reduced motion.
 */
function LogoPrint() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>("waiting");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("done");
      return;
    }
    const { coarsest, finest, stepMs, holdMs, fadeMs } = TIMING;
    const timers: number[] = [];
    let cancelled = false;
    const image = new window.Image();
    image.src = PHOTO.src;
    image.decode().then(
      () => {
        const canvas = canvasRef.current;
        if (cancelled || !canvas || canvas.clientWidth === 0) return setPhase("done");
        const prints = passes(coarsest, finest).map((cell) => develop(image, canvas, cell, { y: PHOTO.focusY }, TONE));
        show(canvas, prints[0]!);
        setPhase("developing");
        prints.forEach((print, i) => timers.push(window.setTimeout(() => show(canvas, print), i * stepMs)));
        const fadeAt = (prints.length - 1) * stepMs + holdMs;
        timers.push(window.setTimeout(() => setPhase("fading"), fadeAt));
        timers.push(window.setTimeout(() => setPhase("done"), fadeAt + fadeMs));
      },
      () => {
        if (!cancelled) setPhase("done");
      },
    );
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <span className="relative block">
      <img
        alt="MilePay"
        width="99"
        height="22"
        decoding="async"
        data-nimg="1"
        className="block h-[22px] w-auto dark:invert"
        style={{ color: "transparent" }}
        src={LOGO_SRC}
      />
      {phase !== "done" && (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 [mask:url(/milepay/logo.svg)_center/contain_no-repeat]",
            phase === "waiting" && "opacity-0",
            phase === "fading" && "opacity-0 transition-opacity duration-(--fade) ease-out",
          )}
          style={{ "--fade": `${TIMING.fadeMs}ms` } as CSSProperties}
        >
          <canvas ref={canvasRef} className="block size-full [image-rendering:pixelated]" />
        </span>
      )}
    </span>
  );
}

const fetchSvg = async (src: string) => (await fetch(src)).text();

/** Save `src` as a file named `fileName`. */
async function downloadSvg(src: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([await fetchSvg(src)], { type: "image/svg+xml" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

const MENU_ITEM =
  "flex min-h-8 cursor-default select-none items-center gap-2 rounded-sm px-2 py-1 text-base text-foreground outline-none data-disabled:pointer-events-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-64 sm:min-h-7 sm:text-sm [&>svg:not([class*='opacity-'])]:opacity-80 [&>svg:not([class*='size-'])]:size-4.5 sm:[&>svg:not([class*='size-'])]:size-4 [&>svg]:pointer-events-none [&>svg]:-mx-0.5 [&>svg]:shrink-0";

/** Right-click menu on the logo with brand shortcuts. */
function LogoContextMenu({ children, fileName = "milepay-logo.svg" }: { children: ReactNode; fileName?: string }) {
  // Download the wordmark SVG.
  const download = () => downloadSvg(LOGO_SRC, fileName);
  // Download the lock app icon.
  const downloadIcon = () => downloadSvg(ICON_SRC, "milepay-icon.svg");
  // Copy the SVG source.
  const copy = async () => {
    await navigator.clipboard.writeText(await fetchSvg(LOGO_SRC));
  };
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger className="inline-flex" data-slot="context-menu-trigger" render={<span />}>
        {children}
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner
          align="center"
          className="z-50"
          data-slot="context-menu-positioner"
          side="bottom"
          sideOffset={4}
        >
          <ContextMenu.Popup
            className="relative flex not-[class*='w-']:min-w-32 origin-(--transform-origin) rounded-lg border bg-popover not-dark:bg-clip-padding text-popover-foreground shadow-lg/5 outline-none before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-lg)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] focus:outline-none dark:before:shadow-[0_-1px_--theme(--color-white/6%)] w-56"
            data-slot="context-menu-popup"
          >
            <div className="max-h-(--available-height) w-full overflow-y-auto p-1">
              <ContextMenu.Item className={MENU_ITEM} data-slot="context-menu-item" onClick={download}>
                <DownloadIcon />
                Download SVG
              </ContextMenu.Item>
              <ContextMenu.Item className={MENU_ITEM} data-slot="context-menu-item" onClick={copy}>
                <ClipboardCopyIcon />
                Copy SVG to clipboard
              </ContextMenu.Item>
              <ContextMenu.Separator className="mx-2 my-1 h-px bg-border" data-slot="context-menu-separator" />
              <ContextMenu.Item className={MENU_ITEM} data-slot="context-menu-item" onClick={downloadIcon}>
                <ImageIcon />
                Download app icon
              </ContextMenu.Item>
              <ContextMenu.LinkItem
                closeOnClick
                className={MENU_ITEM}
                data-slot="context-menu-link-item"
                href={demoLinks.prototype}
              >
                <ExternalLinkIcon />
                Open the demo
              </ContextMenu.LinkItem>
            </div>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}

/** Logo link at the left of the nav bar. */
export function Logo() {
  return (
    <LogoContextMenu>
      <a className="flex shrink-0 items-center" data-tracking-id="nav-link-logo" href="/">
        <LogoPrint />
      </a>
    </LogoContextMenu>
  );
}
