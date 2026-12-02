// Site footer: brand column (tagline, help, theme), five link columns, the copyright lines and a
// giant photo-filled "MilePay" wordmark. Layout is cal.com's.
import {
  COPYRIGHT,
  DISCLAIMER,
  LINKS,
  LINK_COLUMNS,
  MISSION,
  TAGLINE,
  type LinkGroup,
} from "./data";
import { FooterRoot } from "./FooterRoot";
import { PrintWordmark } from "./PrintWordmark";
import { ThemeSwitcher } from "./ThemeSwitcher";

export function Footer() {
  return (
    <FooterRoot className="relative mt-12 overflow-hidden bg-hp-text text-sm leading-normal font-normal text-white/60 dark:bg-[#161616] [&_a]:text-inherit [&_a]:no-underline [&_a]:transition-colors [&_a]:duration-150 [&_a:hover]:text-white [&_ul]:m-0 [&_ul]:list-none [&_ul]:p-0">
      {/* Rounded bottom edge of the page above, drawn over the footer's dark background. */}
      <div
        aria-hidden="true"
        className="h-12 rounded-b-[40px] bg-(--page-surface) max-tablet:h-6 max-tablet:rounded-b-3xl"
      />
      <div className="page-measure pt-24 max-tablet:pt-14">
        <div className="grid grid-cols-[1.3fr_repeat(5,1fr)] gap-x-8 gap-y-12 max-desktop:grid-cols-3 max-tablet:grid-cols-2 max-tablet:gap-y-10">
          <BrandColumn />
          {LINK_COLUMNS.map((column) => (
            <div key={column[0]?.title} className="grid content-start gap-10">
              {column.map((group) => (
                <LinkNav key={group.title} group={group} />
              ))}
            </div>
          ))}
        </div>
        <BottomBar />
      </div>
      <Wordmark />
    </FooterRoot>
  );
}

/** First column: wordmark, tagline, mission, help, theme switcher. */
function BrandColumn() {
  return (
    <div className="grid content-start justify-items-start gap-5 max-desktop:col-span-full">
      <a aria-label="MilePay home" className="block" href="/">
        <span
          aria-hidden="true"
          className="block h-[22px] w-[99px] bg-white [mask:url(/milepay/logo.svg)_center/contain_no-repeat]"
        />
      </a>
      <p className="m-0 max-w-[300px] text-pretty leading-[1.5]">
        <span className="block font-medium text-white">{TAGLINE}</span>
        {MISSION}
      </p>
      <div className="grid gap-1.5 leading-[1.5]">
        <p className="m-0 font-medium text-white">Need help?</p>
        <p className="m-0">
          Read the{" "}
          <a className="text-white/85" href={LINKS.faq}>
            FAQ
          </a>{" "}
          or open a{" "}
          <a className="text-white/85" href={LINKS.signIn}>
            demo account
          </a>
        </p>
      </div>
      <ThemeSwitcher />
    </div>
  );
}

/** One titled group of links (e.g. "Product"), optionally with icons or people's photos. */
function LinkNav({ group }: { group: LinkGroup }) {
  return (
    <nav aria-label={group.title}>
      <p className="mt-0 mb-4 font-medium text-white">{group.title}</p>
      <ul className="grid gap-2.5">
        {group.links.map(({ label, href, icon: Icon }) => (
          <li key={label}>
            <a className="inline-flex items-center gap-2 leading-[1.35] [&_svg]:size-4 [&_svg]:shrink-0" href={href}>
              {Icon && <Icon aria-hidden="true" strokeWidth="1.75" />}
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The copyright lines. */
function BottomBar() {
  return (
    <div className="mt-24 border-t border-white/10 pt-8 max-tablet:mt-14">
      <p className="m-0 text-[13px] text-balance text-white/55 [&>span]:block">
        <span>{COPYRIGHT}</span>
        <span>{DISCLAIMER}</span>
      </p>
    </div>
  );
}

/** Giant "MilePay" wordmark cut out of a dithered photo; it bleeds 7.5% past the footer's bottom edge. */
function Wordmark() {
  return (
    <div aria-hidden="true" className="page-measure mt-[72px] overflow-hidden max-tablet:mt-10">
      <div className="relative -mb-[7.5%] aspect-[99/22] w-full [mask:url(/milepay/logo.svg)_center/contain_no-repeat]">
        <PrintWordmark />
      </div>
    </div>
  );
}
