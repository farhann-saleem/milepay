// Site footer in 8x.life's style: the page above ends in a torn paper edge, then a short tagline,
// the link columns and the copyright row with the theme switcher, and at the bottom a halftone
// landscape with birds and a giant "MilePay" wordmark (FooterScene).
import { PaperEdge } from "@/components/sections/Transitions";
import { COPYRIGHT, DISCLAIMER, LINK_COLUMNS, TAGLINE, type LinkGroup } from "./data";
import { FooterRoot } from "./FooterRoot";
import { FooterScene } from "./FooterScene";
import { ThemeSwitcher } from "./ThemeSwitcher";

export function Footer() {
  return (
    <FooterRoot className="relative overflow-hidden bg-[#f4f3ef] text-sm leading-normal font-normal text-[#5a5d66] dark:bg-[#0b0c14] dark:text-[#a3a6b3] [&_a]:no-underline [&_ul]:m-0 [&_ul]:list-none [&_ul]:p-0">
      {/* The page above ends here as a torn sheet, its shadow falling on the footer paper. */}
      <PaperEdge seed={21} side="bottom" />
      <div className="page-measure pt-10 max-tablet:pt-6">
        <div className="grid grid-cols-[1.15fr_repeat(5,1fr)] gap-x-6 gap-y-12 max-desktop:grid-cols-3 max-tablet:grid-cols-2 max-tablet:gap-y-10">
          <a
            aria-label="MilePay home"
            className="max-w-[12em] font-display text-[clamp(24px,2.3vw,32px)] leading-[1.15] tracking-[-0.01em] text-[#111] text-balance transition-colors hover:text-[#3a2f8f] max-desktop:col-span-full dark:text-[#f5f5f7] dark:hover:text-[#c9c3ff]"
            href="/"
          >
            {TAGLINE}
          </a>
          {LINK_COLUMNS.map((column) => (
            <div key={column[0]?.title} className="grid content-start gap-10">
              {column.map((group) => (
                <LinkNav key={group.title} group={group} />
              ))}
            </div>
          ))}
        </div>
        <div className="mt-16 flex items-center justify-between gap-6 border-t border-black/10 pt-6 max-tablet:mt-12 max-tablet:flex-col max-tablet:items-start dark:border-white/10">
          <p className="m-0 text-[13px] text-balance [&>span]:block">
            <span>{COPYRIGHT}</span>
            <span>{DISCLAIMER}</span>
          </p>
          <ThemeSwitcher />
        </div>
      </div>
      <FooterScene />
    </FooterRoot>
  );
}

/**
 * One titled group of links. Every row has the same 21px line box, with or without an icon, so
 * rows line up across columns: the 16px icon sits in that line box (2.5px from the top) and never
 * sets the baseline. Phones drop the icons so every label fits on one line.
 */
function LinkNav({ group }: { group: LinkGroup }) {
  return (
    <nav aria-label={group.title}>
      <p className="mt-0 mb-4 leading-[21px]">{group.title}</p>
      <ul className="grid gap-2.5">
        {group.links.map(({ label, href, icon: Icon }) => (
          <li className="flex min-h-[21px]" key={label}>
            <a
              className="inline-flex items-start gap-2 rounded-sm leading-[21px] font-medium text-[#26272b] transition-colors hover:text-[#3a2f8f] focus-visible:outline-2 focus-visible:outline-offset-2 dark:text-[#e9e9ee] dark:hover:text-[#c9c3ff] [&_svg]:mt-[2.5px] [&_svg]:size-4 [&_svg]:shrink-0 max-tablet:[&_svg]:hidden"
              href={href}
            >
              {Icon && <Icon aria-hidden="true" strokeWidth="1.75" />}
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
