import type { ReactNode } from "react";
import { Overline } from "@/components/ui/Overline";
import { Card } from "./Card";

/**
 * Scaffold note for route skeletons: what the next agent should build on this page.
 * Delete it from a page once the page is built.
 */
export function Todo({ items, children }: { items: string[]; children?: ReactNode }) {
  return (
    <Card className="grid gap-3 p-5" variant="inset">
      <Overline>To build</Overline>
      <ul className="m-0 grid list-disc gap-1.5 pl-5 text-[14px] leading-5 text-hp-body">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      {children}
    </Card>
  );
}
