"use client";

// Content of each desktop mega-menu (rendered by Base UI only while its menu is open).
import { NavigationMenu } from "@base-ui/react/navigation-menu";
import { useState, type ComponentProps } from "react";
import { cn } from "@/lib/cn";
import {
  escrowLock,
  featuredResource,
  groupLabels,
  howItWorks,
  industryPhotos,
  menuColumns,
  offSiteLabels,
  onSite,
  productPhotos,
  update,
  type Industry,
  type LinkMenu,
  type NavItem,
} from "./data";
import { ArrowRightIcon, ArrowUpRightIcon } from "./icons";
import { CARD_LINK, COLUMN_HEADING, FilmImage, ROW_LINK } from "./parts";
import { CompanionNavPicture, DesktopPicture } from "./pictures";
import { PostCover } from "./PostCover";
import { useStory } from "./useStory";

/** A menu link that closes the menu when clicked. */
function MenuLink({ href, ...props }: Omit<ComponentProps<typeof NavigationMenu.Link>, "render"> & { href: string }) {
  return <NavigationMenu.Link closeOnClick render={<a href={href} />} {...props} />;
}

const CARD_TITLE =
  "flex items-center gap-1.5 font-medium text-foreground/85 text-sm leading-5 transition-colors duration-150 ease-out group-hover:text-foreground";
const CARD_TEXT = "mt-0.5 block text-pretty text-[13px] text-muted-foreground leading-[1.4]";

// ---------------- Product ----------------

/** Product: "How it works" (Mac) and "Escrow lock" (phone) cards, three photo cards, and the demo strip. */
export function ProductPanel({ items }: { items: NavItem[] }) {
  return (
    <div>
      <div className="grid w-0 min-w-full grid-cols-2 gap-8 px-7 pt-7">
        <MenuLink className={cn(CARD_LINK, "min-w-0")} data-desktop data-item={howItWorks.key} href={howItWorks.href}>
          <div className="mb-3 h-[132px] overflow-hidden rounded-lg [&>span]:h-full">
            <DesktopPicture />
          </div>
          <span className="block min-w-0">
            <span className={CARD_TITLE}>{howItWorks.title}</span>
            <span className={CARD_TEXT}>{howItWorks.description}</span>
          </span>
        </MenuLink>
        <MenuLink className={cn(CARD_LINK, "min-w-0")} data-item={escrowLock.key} href={escrowLock.href}>
          <div className="mb-3">
            <CompanionNavPicture size="half" />
          </div>
          <span className={CARD_TITLE}>{escrowLock.title}</span>
          <span className={CARD_TEXT}>{escrowLock.description}</span>
        </MenuLink>
      </div>
      <ul className="m-0 flex list-none gap-8 px-7 pt-6 pb-7">
        {items.map((item) => {
          const photo = productPhotos[item.key];
          return (
            <li key={item.key} className="w-[208px]">
              <MenuLink className={cn(CARD_LINK, "box-content w-full")} data-item={item.key} href={item.href}>
                <div className="ev-photo relative aspect-[16/9] overflow-hidden rounded-lg bg-muted" data-photo>
                  {photo && <FilmImage className="object-cover" photo={photo} />}
                </div>
                <span className={cn("mt-3", CARD_TITLE)}>{item.title}</span>
                <span className="mt-0.5 line-clamp-2 block text-pretty text-[13px] text-muted-foreground leading-[1.4]">
                  {item.description}
                </span>
              </MenuLink>
            </li>
          );
        })}
      </ul>
      <MenuLink
        className="group flex items-center gap-3 border-border border-t px-7 py-3.5 text-sm no-underline outline-none transition-colors duration-150 ease-out hover:bg-foreground/3 focus-visible:bg-foreground/4"
        data-update
        href={update.href}
      >
        <span className="font-medium text-foreground">{update.label}</span>
        <span className="min-w-0 truncate text-muted-foreground">{update.text}</span>
        <span className="ml-auto flex shrink-0 items-center gap-1 text-muted-foreground transition-colors duration-150 group-hover:text-foreground">
          {update.cta}
          <ArrowRightIcon className="size-3.5" />
        </span>
      </MenuLink>
    </div>
  );
}

// ---------------- Who it's for ----------------

/**
 * Who it's for: audience groups on the left; hovering or focusing one swaps the audience list
 * (re-keyed so its `nav-swap` entry animation replays) and cross-fades the tall photo.
 */
export function UseCasesPanel({ industries }: { industries: Industry[] }) {
  const [active, setActive] = useState(0);
  const current = industries[active];
  if (!current) return null;
  return (
    <div className="flex gap-10 p-7">
      <ul className="m-0 flex w-44 list-none flex-col gap-0.5 p-0">
        {industries.map((industry, i) => (
          <li key={industry.key}>
            <MenuLink
              aria-current={i === active ? "true" : undefined}
              className={cn(
                "-mx-3 block truncate rounded-lg px-3 py-2 font-medium text-foreground/70 text-sm leading-5 no-underline outline-none transition-colors duration-150 ease-out hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/40",
                i === active && "bg-foreground/5 text-foreground",
              )}
              data-item={industry.key}
              href={industry.href}
              onFocus={() => setActive(i)}
              onPointerEnter={() => setActive(i)}
            >
              {industry.title}
            </MenuLink>
          </li>
        ))}
      </ul>
      <ul key={current.key} className="nav-swap m-0 flex w-[400px] list-none flex-col p-0" data-audiences={current.key}>
        {current.audiences.map((audience) => (
          <li key={audience.key}>
            <MenuLink className={ROW_LINK} data-audience={audience.key} href={audience.href}>
              <span className="flex items-center gap-1.5 font-medium text-foreground text-sm leading-5">
                <span className="truncate">{audience.title}</span>
              </span>
              <span className="mt-0.5 block truncate text-[13px] text-muted-foreground leading-5">
                {audience.description}
              </span>
            </MenuLink>
          </li>
        ))}
      </ul>
      <div
        aria-hidden="true"
        className="ev-photo relative shrink-0 self-stretch overflow-hidden rounded-lg bg-muted"
        data-industry-photo={current.key}
        data-photo
        style={{ width: 240 }}
      >
        {industries.map((industry) => {
          const photo = industryPhotos[industry.key];
          if (!photo) return null;
          const shown = industry.key === current.key;
          return (
            <FilmImage
              key={industry.key}
              className={cn(
                "object-cover transition-opacity duration-200 ease-out motion-reduce:transition-none",
                shown ? "opacity-100" : "opacity-0",
              )}
              current={shown}
              photo={photo}
            />
          );
        })}
      </div>
    </div>
  );
}

// ---------------- Security / Resources ----------------

/** Group items by their `group`, keeping first-seen order. */
function byGroup(items: NavItem[]) {
  const groups = new Map<string, NavItem[]>();
  for (const item of items) {
    const key = item.group ?? "";
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
}

/** One row: title (with an ↗ mark when it opens the prototype app) and a one-line description. */
function RowLink({ item }: { item: NavItem }) {
  return (
    <MenuLink className={ROW_LINK} data-row={item.key} href={item.href}>
      <span className="flex items-center gap-1 font-medium text-foreground text-sm leading-5">
        <span className="truncate">{item.title}</span>
        {!onSite(item) && (
          <ArrowUpRightIcon className="size-3.5 shrink-0 text-muted-foreground" data-off-site-mark="true" />
        )}
      </span>
      <span className="mt-0.5 block truncate text-[13px] text-muted-foreground leading-5">{item.description}</span>
    </MenuLink>
  );
}

function RowList({ items }: { items: NavItem[] }) {
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {items.map((item) => (
        <li key={item.key}>
          <RowLink item={item} />
        </li>
      ))}
    </ul>
  );
}

/** The "Featured" card: a drawn story cover (Security) or a photo (Resources). */
function FeaturedCard({ menu }: { menu: LinkMenu }) {
  const story = useStory();
  const isStory = menu === "security";
  const copy = isStory && story ? story : featuredResource;
  return (
    <MenuLink
      className={cn(CARD_LINK, isStory && "flex h-full min-h-0 flex-col")}
      data-featured={isStory ? story?.cover.type : featuredResource.photo}
      href={copy.href}
    >
      <div
        className={cn("ev-photo relative overflow-hidden rounded-lg", isStory ? "min-h-0 flex-1" : "aspect-[4/3]")}
        data-photo
      >
        {isStory && story ? (
          <PostCover cover={story.cover} />
        ) : (
          <FilmImage className="object-cover" photo={featuredResource} />
        )}
      </div>
      <span
        className={cn("mt-3 font-medium text-foreground text-sm leading-5", isStory ? "line-clamp-2 h-10 shrink-0" : "block")}
      >
        {copy.title}
      </span>
      <span
        className={cn(
          "mt-0.5 line-clamp-2 text-pretty text-[13px] text-muted-foreground leading-[1.4]",
          isStory ? "h-[2.275rem] shrink-0" : "block",
        )}
      >
        {copy.description}
      </span>
    </MenuLink>
  );
}

/** Security and Resources: grouped link columns, an "Open in the demo" column, and a Featured card. */
export function LinksPanel({ menu, items }: { menu: LinkMenu; items: NavItem[] }) {
  const groups = byGroup(items.filter(onSite));
  const offSite = items.filter((item) => !onSite(item));
  return (
    <div className="flex gap-10 p-7">
      {menuColumns[menu].map((column) => (
        <div key={column.join()} className="flex w-[248px] flex-col gap-6">
          {column.map((group) => (
            <section key={group} data-group={group}>
              <p className={COLUMN_HEADING}>{groupLabels[group]}</p>
              <RowList items={groups.get(group) ?? []} />
            </section>
          ))}
        </div>
      ))}
      {offSite.length > 0 && (
        <section className="w-[248px]" data-group="offSite" data-off-site>
          <p className={COLUMN_HEADING}>{offSiteLabels[menu]}</p>
          <RowList items={offSite} />
        </section>
      )}
      <div className={cn("shrink-0", menu === "security" ? "flex w-[18rem] flex-col" : "w-[232px]")}>
        <p className={COLUMN_HEADING}>Featured</p>
        <div className={cn("pt-2", menu === "security" && "min-h-0 flex-1")}>
          <FeaturedCard menu={menu} />
        </div>
      </div>
    </div>
  );
}
