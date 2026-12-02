// Class strings shared by the app primitives. The button, card, plate and segmented-tab strings
// are exact copies of the homepage's (src/components/sections/*: Enterprise, CalAi, Agents), so
// the app and the homepage stay one design system. Edit here, not in each component.

/** cal.com's button base (Enterprise/index.tsx BUTTON_BASE). */
export const BUTTON_BASE =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap border outline-none before:pointer-events-none before:absolute before:inset-0 pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 data-loading:select-none data-loading:text-transparent [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0";

/** Sizes. `md` is cal.com's (Enterprise BUTTON_SIZE); `sm` and `lg` follow the same recipe. */
export const BUTTON_SIZE = {
  sm: "rounded-[10px] pt-px font-medium before:rounded-[9px] transition-[background-color,box-shadow] duration-150 ease-out active:duration-100 h-8 gap-1.5 px-3 text-[13px] leading-5",
  md: "rounded-[12px] pt-px font-medium before:rounded-[11px] transition-[background-color,box-shadow] duration-150 ease-out active:duration-100 h-9 gap-1.5 px-3.5 text-sm leading-[21px] sm:h-9 sm:px-3.5 sm:text-sm sm:leading-[21px]",
  lg: "rounded-[12px] pt-px font-medium before:rounded-[11px] transition-[background-color,box-shadow] duration-150 ease-out active:duration-100 h-10 gap-2 px-[calc(--spacing(4)-1px)] text-[15px] leading-[22px]",
  icon: "rounded-[10px] font-medium before:rounded-[9px] transition-[background-color,box-shadow] duration-150 ease-out active:duration-100 size-9 p-0",
} as const;

/** Tones (CalAi BUTTON_TONE.dark / .gray; ghost = the nav's hover tint). */
export const BUTTON_TONE = {
  dark: "not-disabled:inset-shadow-[0_1px_--theme(--color-white/16%)] border-primary bg-primary text-primary-foreground shadow-primary/24 shadow-xs hover:bg-primary/90 data-pressed:bg-primary/90 *:data-[slot=button-loading-indicator]:text-primary-foreground [:active,[data-pressed]]:inset-shadow-[0_1px_--theme(--color-black/8%)] [:disabled,:active,[data-pressed]]:shadow-none",
  gray: "border-input bg-popover not-dark:bg-clip-padding text-foreground shadow-xs/5 not-disabled:not-active:not-data-pressed:before:shadow-[0_1px_--theme(--color-black/4%)] hover:bg-accent/50 data-pressed:bg-accent/50 *:data-[slot=button-loading-indicator]:text-foreground dark:bg-input/32 dark:data-pressed:bg-input/64 dark:hover:bg-input/64 dark:not-disabled:before:shadow-[0_-1px_--theme(--color-white/2%)] dark:not-disabled:not-active:not-data-pressed:before:shadow-[0_-1px_--theme(--color-white/6%)] [:disabled,:active,[data-pressed]]:shadow-none",
  /** The signed-in app's primary (unfair.so's blue, kit/tokens U_BTN_BLUE). */
  blue: "border-transparent bg-(--u-blue) text-white hover:bg-(--u-blue-hover) *:data-[slot=button-loading-indicator]:text-white [&_svg:not([class*='opacity-'])]:opacity-100",
  ghost: "border-transparent bg-transparent text-hp-ink hover:bg-foreground/4 data-pressed:bg-foreground/6 dark:text-foreground",
  danger:
    "border-input bg-popover not-dark:bg-clip-padding text-destructive-foreground shadow-xs/5 hover:bg-destructive/8 dark:bg-input/32 dark:hover:bg-destructive/16 [:disabled,:active,[data-pressed]]:shadow-none",
} as const;

/** A raised card (Agents `card`, Product demos): white on the page, hairline + soft shadow. */
export const CARD = "rounded-[18px] bg-hp-raised text-hp-ink shadow-hp-raised";
/** The big grey plate that holds demos (CalAi / Agents / Enterprise). */
export const PLATE = "rounded-[28px] bg-hp-plate shadow-hp-plate max-tablet:rounded-[22px]";
/** A flat inset card (CalAi windows CARD). */
export const INSET = "min-w-0 rounded-[12px] bg-hp-plate shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]";

/** cal.com's segmented control (CalAiTabs). */
export const SEGMENTED = "flex w-fit max-w-full gap-1 overflow-x-auto rounded-[14px] bg-hp-tint/[0.05] p-1";
export const SEGMENTED_TAB =
  "relative h-9 shrink-0 rounded-[10px] px-4 font-medium text-[14px] max-tablet:px-2.5 max-tablet:text-[13px] transition-colors duration-100 ease-out focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none";
export const SEGMENTED_ON = "bg-hp-surface text-hp-ink shadow-hp-raised";
export const SEGMENTED_OFF = "text-hp-subtle hover:text-hp-ink";

/** Text field, matched to the gray button (same border, fill, radius family and focus ring). */
export const INPUT =
  "w-full min-w-0 rounded-[10px] border border-input bg-popover not-dark:bg-clip-padding px-3 text-[14px] text-hp-ink shadow-xs/5 outline-none transition-[border-color,box-shadow] duration-150 ease-out placeholder:text-hp-muted focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-64 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:bg-input/32";

/** Popup surfaces (Nav DemoMenu card / Logo context menu). */
export const POPUP =
  "relative flex origin-(--transform-origin) rounded-xl border bg-popover not-dark:bg-clip-padding text-popover-foreground shadow-lg/5 outline-none transition-[opacity,scale] duration-150 ease-out data-ending-style:scale-98 data-ending-style:opacity-0 data-starting-style:scale-98 data-starting-style:opacity-0 before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-xl)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] dark:before:shadow-[0_-1px_--theme(--color-white/6%)] motion-reduce:transition-none";
export const MENU_ITEM =
  "flex min-h-8 cursor-default select-none items-center gap-2 rounded-md px-2 py-1 text-sm text-foreground no-underline outline-none data-disabled:pointer-events-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-64 [&>svg]:pointer-events-none [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:opacity-80";

/** Small grey label above a value (KPI titles, table heads). */
export const LABEL = "text-[13px] leading-5 text-hp-muted";

/** Focus ring for custom clickable things (links, rows). */
export const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background";

/**
 * The app's colour language (LoopAI's colour, in MilePay's theme): one hue per kind of money or
 * state, used for KPI icon tiles, chart dots, legend swatches and status icons. `text` passes
 * WCAG AA on the raised and plate surfaces in light (700 shades) and dark (300/400 shades);
 * `dot` is for graphics only (3:1 against the card).
 */
export const TONE = {
  /** Released / paid out. */
  released: { text: "text-success-foreground", dot: "bg-emerald-600 dark:bg-emerald-400", tile: "bg-emerald-600/12 text-success-foreground dark:bg-emerald-400/14" },
  /** Locked in escrow / funded. */
  escrow: { text: "text-info-foreground", dot: "bg-blue-500 dark:bg-blue-400", tile: "bg-blue-500/12 text-info-foreground dark:bg-blue-400/16" },
  /** Tax. */
  tax: { text: "text-warning-foreground", dot: "bg-amber-500", tile: "bg-amber-500/14 text-warning-foreground dark:bg-amber-400/14" },
  /** Needs a decision (submitted work, reviews): MilePay's accent. */
  review: { text: "text-hp-accent-ink", dot: "bg-hp-accent", tile: "bg-hp-accent/12 text-hp-accent-ink dark:bg-hp-accent/18" },
  /** People (clients, freelancers). */
  people: { text: "text-violet-700 dark:text-violet-300", dot: "bg-violet-500", tile: "bg-violet-500/12 text-violet-700 dark:bg-violet-400/16 dark:text-violet-300" },
  /** Disputes. */
  danger: { text: "text-destructive-foreground", dot: "bg-red-500", tile: "bg-red-500/12 text-destructive-foreground dark:bg-red-400/16" },
} as const;
export type ToneKey = keyof typeof TONE;
