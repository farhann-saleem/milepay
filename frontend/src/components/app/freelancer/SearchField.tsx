"use client";

import { cn } from "@/lib/cn";
import { SearchIcon, XIcon } from "../icons";
import { INPUT } from "../styles";

/** Search input with a leading icon and a clear button. Controlled. */
export function SearchField({ value, onChange, label, placeholder, className }: { value: string; onChange: (v: string) => void; label: string; placeholder?: string; className?: string }) {
  return (
    <span className={cn("relative block min-w-0", className)}>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-hp-muted" />
      <input
        aria-label={label}
        className={cn(INPUT, "h-9 pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden")}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            onChange("");
          }
        }}
        placeholder={placeholder ?? "Search"}
        type="search"
        value={value}
      />
      {value ? (
        <button
          aria-label="Clear search"
          className="absolute top-1/2 right-1.5 grid size-6 -translate-y-1/2 place-items-center rounded-md text-hp-muted transition-colors hover:bg-foreground/5 hover:text-hp-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          onClick={() => onChange("")}
          type="button"
        >
          <XIcon className="size-3.5" />
        </button>
      ) : null}
    </span>
  );
}
