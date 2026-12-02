// Small shared pieces of the Customers section.

/** cal.com's gray (outline) Button, size md. Hover/press states are pure CSS. */
export const GRAY_BUTTON =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap border outline-none before:pointer-events-none before:absolute before:inset-0 pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 data-loading:select-none data-loading:text-transparent [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0 border-input bg-popover not-dark:bg-clip-padding text-foreground shadow-xs/5 not-disabled:not-active:not-data-pressed:before:shadow-[0_1px_--theme(--color-black/4%)] hover:bg-accent/50 data-pressed:bg-accent/50 *:data-[slot=button-loading-indicator]:text-foreground dark:bg-input/32 dark:data-pressed:bg-input/64 dark:hover:bg-input/64 dark:not-disabled:before:shadow-[0_-1px_--theme(--color-white/2%)] dark:not-disabled:not-active:not-data-pressed:before:shadow-[0_-1px_--theme(--color-white/6%)] [:disabled,:active,[data-pressed]]:shadow-none rounded-[12px] pt-px font-medium before:rounded-[11px] transition-[background-color,box-shadow] duration-150 ease-out active:duration-100 h-9 gap-1.5 px-3.5 text-sm leading-[21px] sm:h-9 sm:px-3.5 sm:text-sm sm:leading-[21px]";

/** The small right chevron cal.com puts after button labels. */
export function Chevron() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="10"
      style={{ transform: "rotate(0deg)", flexShrink: "0", width: "7px", height: "10px" }}
      viewBox="0 0 7 10"
      width="7"
    >
      <path d="M1.5 9 5.5 5 1.5 1" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}
