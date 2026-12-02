// Small brand pieces used by the tax demo: the MilePay wordmark and the lock key that stands in
// for cal.com's agent key (it represents the server's tax function).
import type { CSSProperties } from "react";

/** MilePay wordmark drawn as a mask, so it takes the text colour in both themes. */
export function Wordmark({ height = 18 }: { height?: number }) {
  return (
    <span
      aria-hidden="true"
      className="block bg-hp-ink [mask:url(/milepay/logo.svg)_left_center/contain_no-repeat]"
      style={{ height, width: (height * 98.9) / 22 }}
    />
  );
}

/** The lock tile on a raised key; shows its name in a tooltip on hover. */
export function LockKey({ size, name = "Tax function" }: { size: number; name?: string }) {
  return (
    <span
      aria-label={name}
      className="relative inline-grid size-(--size) flex-none place-items-center rounded-[calc(var(--size)*12/56)] bg-hp-raised text-hp-ink shadow-hp-raised transition-[box-shadow,background-color] duration-150 ease-out after:pointer-events-none after:absolute after:top-[calc(100%+8px)] after:left-1/2 after:z-2 after:-translate-x-1/2 after:-translate-y-1 after:rounded-md after:bg-hp-ink after:px-[7px] after:py-1 after:text-[11px] after:leading-none after:font-medium after:whitespace-nowrap after:text-hp-on-ink after:opacity-0 after:transition-[opacity,transform] after:duration-100 after:ease-in after:content-[attr(data-name)] hover:after:translate-y-0 hover:after:opacity-100 hover:after:duration-[160ms] hover:after:ease-out"
      data-name={name}
      role="img"
      style={{ "--size": `${size}px` } as CSSProperties}
    >
      <svg aria-hidden="true" className="size-[calc(var(--size)*0.56)]" fill="currentColor" viewBox="0 0 22 24">
        <path
          clipRule="evenodd"
          d="M6 9V6.6a5 5 0 0 1 10 0V9h.6A2.4 2.4 0 0 1 19 11.4v8.2A2.4 2.4 0 0 1 16.6 22H5.4A2.4 2.4 0 0 1 3 19.6v-8.2A2.4 2.4 0 0 1 5.4 9H6Zm2.6 0h4.8V6.6a2.4 2.4 0 0 0-4.8 0V9Zm2.4 4.2a1.6 1.6 0 0 0-.9 2.92V18a.9.9 0 0 0 1.8 0v-1.88A1.6 1.6 0 0 0 11 13.2Z"
          fillRule="evenodd"
        />
      </svg>
    </span>
  );
}
