// Closing call to action: big headline, two sign-up buttons (client / freelancer) and a
// demo-account link. Like cal.com's original this is a server component with no
// client code; its only interactions are the CSS hover/focus/active states in the class strings.
import { cn } from "@/lib/cn";
import { closing } from "./data";

/** cal.com's big closing button (filled). */
const BUTTON =
  "inline-flex items-center justify-center gap-4 rounded-[20px] px-9 py-5 font-display text-[32px] leading-none tracking-[-0.01em] whitespace-nowrap no-underline transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-foreground focus-visible:outline-offset-4 active:duration-100 motion-reduce:transition-none max-md:rounded-[16px] max-md:px-7 max-md:py-4 max-md:text-[26px]";
const VARIANT = {
  primary:
    "bg-foreground text-background hover:bg-[color-mix(in_srgb,var(--color-foreground)_88%,var(--color-background))] active:bg-[color-mix(in_srgb,var(--color-foreground)_80%,var(--color-background))]",
  // Same size and shape, drawn as an outline so the two choices read as a pair.
  secondary:
    "bg-transparent text-foreground shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--color-foreground)_22%,transparent)] hover:bg-[color-mix(in_srgb,var(--color-foreground)_6%,transparent)] active:bg-[color-mix(in_srgb,var(--color-foreground)_10%,transparent)]",
};

export function GetStarted() {
  return (
    <section className="page-measure" data-align-exempt="true" id="get-started">
      <div className="flex flex-col items-center py-24 text-center md:py-32">
        <h2 className="m-0 max-w-4xl text-balance font-display text-[44px] leading-[0.95] md:text-[80px]">
          {closing.title}
        </h2>
        <div className="relative flex w-full flex-col items-center">
          <p className="mt-6 mb-0 max-w-2xl text-balance text-lg text-muted-foreground leading-[1.45]">
            {closing.body}
          </p>
          <div className="mt-12 flex w-full max-w-[340px] flex-col items-stretch gap-3 sm:w-auto sm:max-w-none sm:flex-row sm:justify-center sm:gap-4">
            {closing.buttons.map((button) => (
              <a
                key={button.label}
                className={cn(BUTTON, VARIANT[button.variant])}
                data-tracking-id={button.trackingId}
                href={button.href}
              >
                {button.label}
              </a>
            ))}
          </div>
          <p className="m-0 mt-5 text-[15px] text-muted-foreground leading-[1.4]">
            {closing.secondary.lead}{" "}
            <a
              href={closing.secondary.href}
              className="tap-32 font-medium text-[15px] text-foreground leading-[1.4] no-underline transition-colors duration-100 ease-out focus-visible:rounded focus-visible:outline-2 focus-visible:outline-foreground focus-visible:outline-offset-2"
              data-tracking-id={closing.secondary.trackingId}
            >
              {closing.secondary.label}
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
