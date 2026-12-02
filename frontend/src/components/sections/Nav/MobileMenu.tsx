"use client";

// Mobile menu (below lg): the hamburger opens a full-width sheet from the right (Base UI
// Dialog, 200ms slide + fade over a blurred backdrop). Inside, each menu is a drill-down
// level: levels slide 16px in from the side you are moving towards with a 2px blur
// (0.18s, cubic-bezier(.22,1,.36,1)) while the old level fades out in 0.1s. Back restores the
// scroll position and focus; Escape goes back one level before it closes the sheet.
import { Dialog } from "@base-ui/react/dialog";
import { ScrollArea } from "@base-ui/react/scroll-area";
import { AnimatePresence, MotionConfig, motion, type Variants } from "motion/react";
import { useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import {
  demoAccounts,
  demoLinks,
  escrowLock,
  featuredResource,
  groupLabels,
  industries,
  industryPhotos,
  menus,
  offSiteLabels,
  onSite,
  plainLinks,
  productItems,
  productPhotos,
  resourceItems,
  securityItems,
  update,
  type Industry,
  type LinkMenu,
  type MenuValue,
  type NavItem,
} from "./data";
import { ArrowRightIcon, ArrowUpRightIcon, ChevronLeftIcon, ChevronRightIcon, MenuIcon, XIcon } from "./icons";
import { CARD_LINK, COLUMN_HEADING, FilmImage } from "./parts";
import { CompanionNavPicture } from "./pictures";
import { PostCover } from "./PostCover";
import { useStory } from "./useStory";

type Level = { menu: MenuValue } | { menu: "industry"; key: string };
const levelId = (level: Level) => ("key" in level ? `industry:${level.key}` : level.menu);

const ROW =
  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left no-underline outline-none transition-colors duration-150 hover:bg-foreground/4 focus-visible:ring-2 focus-visible:ring-foreground/40";
const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-foreground/40";

const ICON_BUTTON =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border font-medium text-base outline-none transition-shadow before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-lg)-1px)] pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 data-loading:select-none data-loading:text-transparent sm:text-sm [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0 size-9 sm:size-8 border-transparent text-foreground hover:bg-accent data-pressed:bg-accent *:data-[slot=button-loading-indicator]:text-foreground";
const LARGE_BUTTON_BASE =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap border outline-none before:pointer-events-none before:absolute before:inset-0 pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 data-loading:select-none data-loading:text-transparent [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0";
const LARGE_BUTTON_SIZE =
  "[:disabled,:active,[data-pressed]]:shadow-none rounded-[12px] pt-px font-medium before:rounded-[11px] transition-[background-color,box-shadow] duration-150 ease-out active:duration-100 h-10 gap-1.5 px-4 text-[15px] leading-[21px] sm:h-10 sm:px-4 sm:text-[15px] sm:leading-[21px] w-full";
const LARGE_PRIMARY = `${LARGE_BUTTON_BASE} not-disabled:inset-shadow-[0_1px_--theme(--color-white/16%)] border-primary bg-primary text-primary-foreground shadow-primary/24 shadow-xs hover:bg-primary/90 data-pressed:bg-primary/90 *:data-[slot=button-loading-indicator]:text-primary-foreground [:active,[data-pressed]]:inset-shadow-[0_1px_--theme(--color-black/8%)] ${LARGE_BUTTON_SIZE}`;
const LARGE_OUTLINE = `${LARGE_BUTTON_BASE} border-input bg-popover not-dark:bg-clip-padding text-foreground shadow-xs/5 not-disabled:not-active:not-data-pressed:before:shadow-[0_1px_--theme(--color-black/4%)] hover:bg-accent/50 data-pressed:bg-accent/50 *:data-[slot=button-loading-indicator]:text-foreground dark:bg-input/32 dark:data-pressed:bg-input/64 dark:hover:bg-input/64 dark:not-disabled:before:shadow-[0_-1px_--theme(--color-white/2%)] dark:not-disabled:not-active:not-data-pressed:before:shadow-[0_-1px_--theme(--color-white/6%)] ${LARGE_BUTTON_SIZE}`;

/** Bottom buttons of the sheet (the `data-when` ones show by sign-in state). */
const FOOTER_LINKS = [
  { label: "Open App", href: demoLinks.dashboard, primary: true, when: "signed-in", id: "nav-link-button-go-to-app" },
  { label: "Sign in", href: demoLinks.signIn, primary: false, when: "signed-out", id: "nav-link-button-sign-in" },
  { label: "Get started", href: demoLinks.getStarted, primary: true, when: "signed-out", id: "nav-link-button-get-started" },
];

// Slide direction is +1 going deeper, -1 going back.
const levelVariants: Variants = {
  enter: (direction: number) => ({ x: 16 * direction, opacity: 0, filter: "blur(2px)" }),
  center: { x: 0, opacity: 1, filter: "blur(0px)", transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, transition: { duration: 0.1, ease: "easeOut" } },
};

/** Title + description used by every row of the sheet. */
function RowText({
  title,
  description,
  offSite = false,
}: {
  title: string;
  description: string;
  offSite?: boolean;
}) {
  return (
    <span className="min-w-0">
      <span className="flex items-center gap-1.5 font-medium text-foreground text-sm leading-5">
        <span className="truncate">{title}</span>
        {offSite && <ArrowUpRightIcon className="size-3.5 shrink-0 text-muted-foreground" data-off-site-mark="true" />}
      </span>
      <span className="mt-0.5 line-clamp-2 block text-pretty text-[13px] text-muted-foreground leading-5">
        {description}
      </span>
    </span>
  );
}

/** A link that closes the sheet when followed. */
function SheetLink({
  href,
  className,
  onNavigate,
  children,
}: {
  href: string;
  className?: string;
  onNavigate: () => void;
  children: ReactNode;
}) {
  return (
    <a className={className} href={href} onClick={onNavigate}>
      {children}
    </a>
  );
}

/** Product level: escrow lock card, product photo grid and the demo link. */
function ProductLevel({ onNavigate }: { onNavigate: () => void }) {
  return (
    <>
      <div className="mb-6 px-3">
        <SheetLink className={CARD_LINK} href={escrowLock.href} onNavigate={onNavigate}>
          <CompanionNavPicture size="sheet" />
          <span className="mt-2.5 block">
            <RowText description={escrowLock.description} title={escrowLock.title} />
          </span>
        </SheetLink>
      </div>
      <ul className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-5 px-3 py-0">
        {productItems.map((item) => {
          const photo = productPhotos[item.key];
          return (
            <li key={item.key}>
              <SheetLink className={CARD_LINK} href={item.href} onNavigate={onNavigate}>
                <span className="ev-photo relative block aspect-[16/9] overflow-hidden rounded-lg" data-photo="true">
                  {photo && <FilmImage className="object-cover" loading="eager" photo={photo} />}
                </span>
                <span className="mt-2.5 flex flex-wrap items-center gap-1.5 font-medium text-foreground text-sm leading-5">
                  {item.title}
                </span>
                <span className="mt-0.5 line-clamp-2 block text-pretty text-[13px] text-muted-foreground leading-[1.4]">
                  {item.description}
                </span>
              </SheetLink>
            </li>
          );
        })}
      </ul>
      <SheetLink
        className={cn("mx-3 mt-6 flex items-center gap-3 border-border border-t pt-4 pb-1 text-sm no-underline", FOCUS_RING)}
        href={update.href}
        onNavigate={onNavigate}
      >
        <span className="font-medium text-foreground">{update.label}</span>
        <span className="min-w-0 truncate text-muted-foreground">{update.text}</span>
        <ArrowRightIcon className="ml-auto size-4 shrink-0 opacity-50" />
      </SheetLink>
    </>
  );
}

/** One audience group: its overview row (with photo) and its audiences. */
function IndustryLevel({ industry, onNavigate }: { industry: Industry; onNavigate: () => void }) {
  const photo = industryPhotos[industry.key];
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      <li>
        <SheetLink className={ROW} href={industry.href} onNavigate={onNavigate}>
          {photo && (
            <span className="ev-photo relative block aspect-[3/2] w-24 shrink-0 overflow-hidden rounded-md" data-photo="true">
              <FilmImage className="object-cover" loading="eager" photo={photo} />
            </span>
          )}
          <RowText description={industry.description} title={industry.title} />
        </SheetLink>
      </li>
      {industry.audiences.map((audience) => (
        <li key={audience.key}>
          <SheetLink className={ROW} href={audience.href} onNavigate={onNavigate}>
            <RowText description={audience.description} title={audience.title} />
          </SheetLink>
        </li>
      ))}
    </ul>
  );
}

/** Security / Resources level: grouped rows, "Open in the demo" rows, then the Featured card. */
function LinksLevel({ menu, items, onNavigate }: { menu: LinkMenu; items: NavItem[]; onNavigate: () => void }) {
  const story = useStory();
  const isStory = menu === "security" && story;
  const copy = isStory ? story : featuredResource;

  const grouped = new Map<string, NavItem[]>();
  for (const item of items.filter(onSite)) {
    const key = item.group ?? "";
    grouped.set(key, [...(grouped.get(key) ?? []), item]);
  }
  const sections = [
    ...[...grouped].map(([group, entries]) => ({ group, heading: groupLabels[group], entries })),
    { group: "offSite", heading: offSiteLabels[menu], entries: items.filter((item) => !onSite(item)) },
  ].filter((section) => section.entries.length > 0);

  return (
    <>
      {sections.map((section) => (
        <section
          key={section.group}
          className="mb-6 px-3"
          data-group={section.group}
          data-off-site={section.group === "offSite" || undefined}
        >
          <p className={COLUMN_HEADING}>{section.heading}</p>
          <ul className="m-0 flex list-none flex-col p-0">
            {section.entries.map((item) => (
              <li key={item.key}>
                <SheetLink className={cn(ROW, "-mx-3 w-auto")} href={item.href} onNavigate={onNavigate}>
                  <RowText description={item.description} offSite={!onSite(item)} title={item.title} />
                </SheetLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <div className="px-3 pb-2" data-featured={isStory ? story.cover.type : featuredResource.photo}>
        <p className={COLUMN_HEADING}>Featured</p>
        <SheetLink className={cn(CARD_LINK, "mt-1")} href={copy.href} onNavigate={onNavigate}>
          <span className="ev-photo relative block aspect-[4/3] overflow-hidden rounded-lg" data-photo="true">
            {isStory ? (
              <PostCover cover={story.cover} />
            ) : (
              <FilmImage className="object-cover" loading="eager" photo={featuredResource} />
            )}
          </span>
          <span className="mt-3 block font-medium text-foreground text-sm leading-5">{copy.title}</span>
          <span className="mt-0.5 line-clamp-2 block text-pretty text-[13px] text-muted-foreground leading-[1.4]">
            {copy.description}
          </span>
        </SheetLink>
      </div>
    </>
  );
}

/** The root level: menu drill buttons, Ask MilePay (opens the Ask palette), the plain links and the demo accounts. */
function RootLevel({ onDrill, onNavigate }: { onDrill: (level: Level) => void; onNavigate: () => void }) {
  return (
    <>
      <ul className="m-0 flex list-none flex-col p-0">
        {menus.map((menu) => (
          <li key={menu.value}>
            <button
              className={cn(ROW, "justify-between py-3 font-medium text-base text-foreground")}
              data-drill={menu.value}
              onClick={() => onDrill({ menu: menu.value })}
              type="button"
            >
              {menu.label}
              <ChevronRightIcon className="size-4 opacity-50" />
            </button>
          </li>
        ))}
      </ul>
      <ul className="m-0 mt-2 flex list-none flex-col p-0">
        <li>
          <button
            type="button"
            className={cn(ROW, "py-3 font-medium text-base text-foreground")}
            onClick={() => {
              onNavigate();
              window.dispatchEvent(new CustomEvent("open-command-palette", { detail: { trigger: "mobile" } }));
            }}
          >
            Ask MilePay
          </button>
        </li>
        {plainLinks.map((link) => (
          <li key={link.label}>
            <SheetLink className={cn(ROW, "py-3 font-medium text-base text-foreground")} href={link.href} onNavigate={onNavigate}>
              {link.label}
            </SheetLink>
          </li>
        ))}
      </ul>
      <section className="mt-6 px-3" data-group="demo">
        <p className={COLUMN_HEADING}>Try the demo</p>
        <ul className="m-0 flex list-none flex-col p-0">
          {demoAccounts.map((account) => (
            <li key={account.key}>
              <SheetLink className={cn(ROW, "-mx-3 w-auto")} href={account.href} onNavigate={onNavigate}>
                {/* eslint-disable-next-line @next/next/no-img-element -- small static avatar */}
                <img
                  alt=""
                  aria-hidden="true"
                  className="size-8 shrink-0 rounded-full object-cover"
                  decoding="async"
                  height="32"
                  loading="lazy"
                  src={account.avatar}
                  width="32"
                />
                <RowText description={account.hint} offSite title={`${account.role}: ${account.name}`} />
              </SheetLink>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const [stack, setStack] = useState<Level[]>([]);
  const [direction, setDirection] = useState(1);
  const drilledFrom = useRef<string[]>([]);
  const scrollTops = useRef<number[]>([]);
  const moved = useRef(false);
  const levelsRef = useRef<HTMLDivElement>(null);
  const level = stack.at(-1);
  const id = level ? levelId(level) : "root";

  const scroller = () => levelsRef.current?.closest<HTMLElement>("[data-slot=scroll-area-viewport]") ?? null;

  // Go one level deeper, remembering which button opened it and where the list was scrolled.
  const drill = (next: Level) => {
    drilledFrom.current.push(levelId(next));
    scrollTops.current.push(scroller()?.scrollTop ?? 0);
    moved.current = true;
    setDirection(1);
    setStack((levels) => [...levels, next]);
  };
  const back = () => {
    moved.current = true;
    setDirection(-1);
    setStack((levels) => levels.slice(0, -1));
  };
  const close = () => setOpen(false);

  const industry = level && "key" in level ? industries.find((item) => item.key === level.key) : undefined;
  const heading = level ? ("key" in level ? industry?.title : menus.find((m) => m.value === level.menu)?.label) : undefined;

  // When a level has slid in: going deeper focuses its heading, going back refocuses the button that opened it.
  const onLevelShown = () => {
    if (!moved.current) return;
    moved.current = false;
    if (direction > 0) {
      levelsRef.current?.querySelector<HTMLElement>(`[data-level="${id}"] h2`)?.focus({ preventScroll: true });
      return;
    }
    const from = drilledFrom.current.pop();
    levelsRef.current?.querySelector<HTMLElement>(`[data-drill="${from}"]`)?.focus({ preventScroll: true });
  };
  // As a level starts sliding in: scroll to the top going deeper, or back to where we were.
  const onLevelStart = () => {
    if (moved.current) scroller()?.scrollTo({ top: direction > 0 ? 0 : (scrollTops.current.pop() ?? 0) });
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next, details) => {
        // Escape inside a level goes back instead of closing.
        if (!next && details.reason === "escape-key" && stack.length > 0) {
          details.cancel();
          back();
          return;
        }
        if (next) {
          setStack([]);
          drilledFrom.current = [];
          scrollTops.current = [];
        }
        setOpen(next);
      }}
    >
      <Dialog.Trigger
        aria-label="Open menu"
        className={cn(ICON_BUTTON, "lg:hidden")}
        data-nav-sheet-toggle="true"
        data-slot="sheet-trigger"
      >
        <MenuIcon />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop
          className="fixed inset-0 z-50 bg-black/32 backdrop-blur-sm transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0"
          data-slot="sheet-backdrop"
        />
        <Dialog.Viewport className="fixed inset-0 z-50 flex justify-end" data-slot="sheet-viewport">
          <Dialog.Popup
            className="relative flex max-h-full min-h-0 min-w-0 flex-col bg-popover not-dark:bg-clip-padding text-popover-foreground shadow-lg/5 transition-[opacity,translate] duration-200 ease-in-out will-change-transform before:pointer-events-none before:absolute before:inset-0 before:shadow-[0_1px_--theme(--color-black/4%)] data-ending-style:opacity-0 data-starting-style:opacity-0 max-sm:before:hidden dark:before:shadow-[0_-1px_--theme(--color-white/6%)] col-start-2 border-s data-ending-style:translate-x-8 data-starting-style:translate-x-8 w-full max-w-none"
            data-nav-mobile="true"
            data-slot="sheet-popup"
          >
            <div
              className="flex flex-col gap-2 p-6 in-[[data-slot=sheet-popup]:has([data-slot=sheet-panel])]:pb-3 max-sm:pb-4"
              data-slot="sheet-header"
            >
              <Dialog.Title className="font-heading font-semibold text-xl leading-none" data-slot="sheet-title">
                <img
                  alt="MilePay"
                  loading="lazy"
                  width="81"
                  height="18"
                  decoding="async"
                  data-nimg="1"
                  className="h-[18px] w-auto dark:invert"
                  src="/milepay/logo.svg"
                  style={{ color: "transparent" }}
                />
              </Dialog.Title>
            </div>
            <SheetScrollArea>
              <div
                className="p-6 in-[[data-slot=sheet-popup]:has([data-slot=sheet-header])]:pt-1 in-[[data-slot=sheet-popup]:has([data-slot=sheet-footer]:not(.border-t))]:pb-1 pt-0"
                data-slot="sheet-panel"
              >
                <MotionConfig reducedMotion="user">
                  <div ref={levelsRef} className="relative overflow-hidden">
                    <AnimatePresence custom={direction} initial={false} mode="popLayout">
                      <motion.div
                        key={id}
                        animate="center"
                        custom={direction}
                        data-level={id}
                        exit="exit"
                        initial="enter"
                        onAnimationComplete={(name) => name === "center" && onLevelShown()}
                        onAnimationStart={(name) => name === "center" && onLevelStart()}
                        variants={levelVariants}
                      >
                        {level && (
                          <div className="mb-4 px-3">
                            <button
                              className={cn(
                                "-ml-1.5 flex items-center gap-1 rounded-lg px-1 py-2 text-muted-foreground text-sm",
                                FOCUS_RING,
                              )}
                              data-back
                              onClick={back}
                              type="button"
                            >
                              <ChevronLeftIcon className="size-4" />
                              Back
                            </button>
                            <h2 className="mt-1 text-foreground text-xl outline-none" tabIndex={-1}>
                              {heading}
                            </h2>
                          </div>
                        )}
                        {!level && <RootLevel onDrill={drill} onNavigate={close} />}
                        {level?.menu === "product" && <ProductLevel onNavigate={close} />}
                        {level?.menu === "who" && (
                          <ul className="m-0 flex list-none flex-col p-0">
                            {industries.map((item) => (
                              <li key={item.key}>
                                <button
                                  className={ROW}
                                  data-drill={`industry:${item.key}`}
                                  onClick={() => drill({ menu: "industry", key: item.key })}
                                  type="button"
                                >
                                  <RowText description={item.description} title={item.title} />
                                  <ChevronRightIcon className="ml-auto size-4 shrink-0 opacity-50" />
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                        {industry && <IndustryLevel industry={industry} onNavigate={close} />}
                        {level?.menu === "security" && (
                          <LinksLevel items={securityItems} menu="security" onNavigate={close} />
                        )}
                        {level?.menu === "resources" && (
                          <LinksLevel items={resourceItems} menu="resources" onNavigate={close} />
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </MotionConfig>
              </div>
            </SheetScrollArea>
            <div
              className="flex px-6 sm:flex-row sm:justify-end bg-muted/72 py-4 flex-col gap-2 border-t"
              data-slot="sheet-footer"
            >
              {FOOTER_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={link.href}
                  // Side by side from sm up, sharing the row (w-full + shrink-0 alone overflows it).
                  className={cn(link.primary ? LARGE_PRIMARY : LARGE_OUTLINE, "sm:w-auto sm:flex-1")}
                  data-slot="button"
                  data-when={link.when}
                  data-tracking-id={link.id}
                >
                  {link.label}
                </a>
              ))}
            </div>
            <Dialog.Close aria-label="Close" className={cn(ICON_BUTTON, "absolute end-2 top-2")} data-slot="button">
              <XIcon />
            </Dialog.Close>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const SCROLLBAR =
  "m-1 flex opacity-0 transition-opacity delay-300 data-[orientation=horizontal]:h-1.5 data-[orientation=vertical]:w-1.5 data-[orientation=horizontal]:flex-col data-hovering:opacity-100 data-scrolling:opacity-100 data-hovering:delay-0 data-scrolling:delay-0 data-hovering:duration-100 data-scrolling:duration-100";

/** cal.com's ScrollArea (Base UI) with edge fades and contained overscroll. */
function SheetScrollArea({ children }: { children: ReactNode }) {
  return (
    <ScrollArea.Root className="size-full min-h-0">
      <ScrollArea.Viewport
        className="h-full rounded-[inherit] outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background data-has-overflow-y:overscroll-y-contain data-has-overflow-x:overscroll-x-contain mask-t-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-y-start)))] mask-b-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-y-end)))] mask-l-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-x-start)))] mask-r-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-x-end)))] [--fade-size:1.5rem]"
        data-slot="scroll-area-viewport"
        role="presentation"
      >
        <ScrollArea.Content data-slot="scroll-area-content" style={{ minWidth: 0 }}>
          {children}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      {(["vertical", "horizontal"] as const).map((orientation) => (
        <ScrollArea.Scrollbar key={orientation} className={SCROLLBAR} data-slot="scroll-area-scrollbar" orientation={orientation}>
          <ScrollArea.Thumb className="relative flex-1 rounded-full bg-foreground/20" data-slot="scroll-area-thumb" />
        </ScrollArea.Scrollbar>
      ))}
      <ScrollArea.Corner data-slot="scroll-area-corner" />
    </ScrollArea.Root>
  );
}
