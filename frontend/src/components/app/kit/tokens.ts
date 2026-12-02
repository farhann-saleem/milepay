// Class strings for the signed-in app's unfair.so look (docs/unfair-pattern.md). Colours come
// from the --u-* tokens in src/app/(app)/app-shell.css, so light and dark share one structure.

/** White card, radius 16, 1px hairline, no shadow. */
export const U_CARD = "rounded-[16px] border border-(--u-line) bg-(--u-card) text-(--u-ink)";
/** The grey panel inside a card that holds a preview. */
export const U_PLATE = "bg-(--u-plate)";

/** Page title: display font, 32px, weight 400, line height 1.2, -0.03em. */
export const U_TITLE = "m-0 font-display text-[32px] leading-[1.2] font-normal tracking-[-0.03em] text-(--u-ink) max-tablet:text-[28px]";
/** Display title inside a first-time hero (same size as the page title). */
export const U_HERO_TITLE = "m-0 font-display text-[32px] leading-[1.2] font-normal tracking-[-0.03em] text-(--u-ink) max-tablet:text-[26px]";
/** Card title (how-it-works rows, dark card): 18px / 600 / -0.01em. */
export const U_CARD_TITLE = "m-0 text-[18px] leading-6 font-semibold tracking-[-0.01em] text-(--u-ink)";
/** Small section title (tables, lists): 15px / 600. */
export const U_SECTION_TITLE = "m-0 text-[15px] leading-5 font-semibold text-(--u-ink)";
/** Muted text. */
export const U_MUTED = "text-(--u-muted)";
/** 11px uppercase group label ("RECENT · 4", table heads). */
export const U_EYEBROW = "text-[11px] leading-4 font-medium tracking-[0.06em] uppercase text-(--u-muted)";

/** Focus ring for anything clickable. */
export const U_FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-(--u-blue-ink) focus-visible:ring-offset-2 focus-visible:ring-offset-(--u-card)";

const BTN =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap font-medium no-underline transition-[background-color,color,transform] duration-150 ease-hp active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100 [&_svg]:size-4 [&_svg]:shrink-0 " +
  U_FOCUS;

/** Primary: unfair's blue, radius 10, 40px tall, 20px side padding, 14px / 500. */
export const U_BTN_BLUE = `${BTN} h-10 rounded-[10px] px-5 text-[14px] leading-5 bg-(--u-blue) text-white hover:bg-(--u-blue-hover)`;
/** Secondary: white with a 1px hairline. */
export const U_BTN_WHITE = `${BTN} h-10 rounded-[10px] border border-(--u-line) px-5 text-[14px] leading-5 bg-(--u-card) text-(--u-ink) hover:bg-(--u-plate)`;
/** Dark row action ("Review", "Fund"), 30px tall. */
export const U_BTN_ROW = `${BTN} h-[30px] rounded-[8px] px-3 text-[13px] leading-4 bg-(--u-row-btn) text-(--u-row-btn-ink) hover:bg-(--u-row-btn-hover)`;
/** Quiet row action (no next step for you): hairline. */
export const U_BTN_ROW_QUIET = `${BTN} h-[30px] rounded-[8px] border border-(--u-line) px-3 text-[13px] leading-4 bg-(--u-card) text-(--u-ink) hover:bg-(--u-plate)`;
/** The white button on the dark card. */
export const U_BTN_ON_DARK = `${BTN} h-10 rounded-[10px] px-5 text-[14px] leading-5 bg-white text-[#111] hover:bg-[#e9e9e9]`;
/** Small text link in blue ("Write ›"). */
export const U_LINK_BLUE = `inline-flex items-center gap-0.5 rounded-[6px] text-[13px] leading-5 font-semibold text-(--u-blue-ink) no-underline hover:underline ${U_FOCUS}`;

/** Reveal on mount: fade + 8px rise on ease-hp. None with reduced motion. */
export const U_REVEAL = "animate-in fade-in-0 slide-in-from-bottom-2 duration-500 ease-hp fill-mode-both motion-reduce:animate-none";
