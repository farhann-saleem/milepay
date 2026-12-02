"use client";

// FAQ accordion on Base UI: one item open at a time; Enter/Space toggle, ↑/↓/Home/End move between
// questions, and closed answers stay findable with the browser's find-in-page (hidden="until-found").
// Animations are CSS: the panel height eases open in 200ms (ease-hp) and shut in 150ms (ease-hp-fly),
// the answer fades and slides up over 500ms, and the chevron turns half a circle over 500ms.
import type { ReactNode } from "react";
import { Accordion } from "@base-ui/react/accordion";

export function FaqList({ children }: { children: ReactNode }) {
  return (
    <Accordion.Root
      className="grid w-full gap-3 text-left **:data-[slot=accordion-panel]:duration-200 **:data-[slot=accordion-panel]:ease-hp **:data-[slot=accordion-panel]:data-ending-style:duration-150 **:data-[slot=accordion-panel]:data-ending-style:ease-hp-fly motion-reduce:**:data-[slot=accordion-panel]:transition-none mt-0 max-w-none"
      data-slot="accordion"
    >
      {children}
    </Accordion.Root>
  );
}

/** Class of a FAQ row (also used by the Ask box so it looks like one more row). */
export const faqRowClass = "rounded-3xl border-0 max-md:rounded-[20px] bg-(--faq-row,var(--color-hp-field))";

export function FaqItem({ question, children }: { question: string; children: ReactNode }) {
  return (
    <Accordion.Item className={`last:border-b-0 group/item ${faqRowClass}`} data-slot="accordion-item" value={question}>
      <Accordion.Header className="flex">
        <Accordion.Trigger
          className="flex flex-1 cursor-pointer justify-between text-left font-medium text-sm outline-none transition-[color,box-shadow] focus-visible:ring-[3px] focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-64 data-panel-open:*:data-[slot=accordion-indicator]:rotate-180 items-center gap-5 rounded-3xl py-5 pr-5 pl-6 text-inherit [font:inherit] max-md:gap-3 max-md:rounded-[20px] max-md:p-4 **:data-[slot=accordion-indicator]:box-content **:data-[slot=accordion-indicator]:size-3.5 **:data-[slot=accordion-indicator]:translate-y-0 **:data-[slot=accordion-indicator]:rounded-full **:data-[slot=accordion-indicator]:p-[11px] **:data-[slot=accordion-indicator]:opacity-100 **:data-[slot=accordion-indicator]:duration-500 **:data-[slot=accordion-indicator]:ease-hp **:data-[slot=accordion-indicator]:bg-(--faq-toggle,var(--color-hp-raised)) **:data-[slot=accordion-indicator]:text-foreground"
          data-slot="accordion-trigger"
        >
          <span className="flex-1 text-balance font-display text-[20px] leading-[1.3] max-md:text-[17px] text-foreground">{question}</span>
          <ChevronDown />
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel
        className="h-(--accordion-panel-height) overflow-hidden text-muted-foreground text-sm transition-[height] duration-200 ease-in-out data-ending-style:h-0 data-starting-style:h-0"
        data-slot="accordion-panel"
        hiddenUntilFound
      >
        <div className="p-0">
          <div className="translate-y-1 text-pretty pr-16 pb-6 pl-6 text-[16px] leading-[1.6] opacity-0 transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-none group-data-open/item:translate-y-0 group-data-open/item:opacity-100 group-data-open/item:duration-500 group-data-open/item:ease-hp max-md:px-4 max-md:pb-4 max-md:text-[15px] [&_p+p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_a]:font-medium [&_a]:no-underline text-foreground/80 [&_a]:text-foreground">
            {children}
          </div>
        </div>
      </Accordion.Panel>
    </Accordion.Item>
  );
}

function ChevronDown() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="lucide lucide-chevron-down pointer-events-none size-4 shrink-0 translate-y-0.5 opacity-80 transition-transform duration-200 ease-in-out"
      aria-hidden="true"
      data-slot="accordion-indicator"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
