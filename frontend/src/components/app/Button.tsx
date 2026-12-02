import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { BUTTON_BASE, BUTTON_SIZE, BUTTON_TONE } from "./styles";

export type ButtonTone = keyof typeof BUTTON_TONE;
export type ButtonSize = keyof typeof BUTTON_SIZE;

interface Common {
  /** dark (primary), gray (secondary), ghost (toolbar), danger (dispute/destructive). */
  tone?: ButtonTone;
  size?: ButtonSize;
  /** Shows a spinner and blocks clicks. */
  loading?: boolean;
  className?: string;
  children?: ReactNode;
}

type AsButton = Common & Omit<ComponentProps<"button">, "className" | "children"> & { href?: undefined };
type AsLink = Common & Omit<ComponentProps<typeof Link>, "className" | "children"> & { href: string };

/** Class string for a button, for other elements that should look like one. */
export function buttonClass(tone: ButtonTone = "gray", size: ButtonSize = "md", className?: string) {
  return cn(BUTTON_BASE, BUTTON_TONE[tone], BUTTON_SIZE[size], className);
}

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-0 grid place-items-center text-current"
      data-slot="button-loading-indicator"
    >
      <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" />
    </span>
  );
}

/**
 * cal.com button. Renders a <Link> when `href` is given, otherwise a <button type="button">.
 *
 * ```tsx
 * <Button tone="dark" onClick={fund}>Fund milestone</Button>
 * <Button href="/dashboard" tone="gray">Back to dashboard</Button>
 * ```
 */
export function Button(props: AsButton | AsLink) {
  const { tone = "gray", size = "md", loading, className, children } = props;
  const cls = buttonClass(tone, size, className);
  if (props.href !== undefined) {
    const { tone: _t, size: _s, loading: _l, className: _c, children: _ch, ...rest } = props;
    void _t, _s, _l, _c, _ch;
    return (
      <Link className={cls} data-slot="button" {...rest}>
        {children}
      </Link>
    );
  }
  const { tone: _t, size: _s, loading: _l, className: _c, children: _ch, type = "button", disabled, ...rest } = props;
  void _t, _s, _l, _c, _ch;
  return (
    <button
      aria-busy={loading || undefined}
      className={cls}
      data-loading={loading ? "" : undefined}
      data-slot="button"
      disabled={disabled || loading}
      type={type}
      {...rest}
    >
      {children}
      {loading && <Spinner />}
    </button>
  );
}
