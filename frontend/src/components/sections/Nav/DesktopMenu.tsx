"use client";

// Desktop mega-menu (lg and up), built on Base UI's NavigationMenu like cal.com's:
// - opens on hover after 50ms, closes 50ms after the pointer leaves (Base UI defaults),
//   opens on click, Escape closes, arrow keys move between triggers;
// - one shared popup anchored under the nav bar resizes (0.2s, cubic-bezier(.22,1,.36,1))
//   to each menu's content, and the content cross-fades with a 2px blur (`.nav-content`);
// - a highlight pill slides under the hovered / focused / open trigger (`.nav-highlight`).
import { NavigationMenu } from "@base-ui/react/navigation-menu";
import { useRef, type CSSProperties, type FocusEvent, type PointerEvent } from "react";
import { preload } from "react-dom";
import {
  featuredResource,
  filmSrc,
  industries,
  industryPhotos,
  menus,
  plainLinks,
  productItems,
  productPhotos,
  resourceItems,
  securityItems,
  type MenuValue,
} from "./data";
import { ChevronDownIcon } from "./icons";
import { LinksPanel, ProductPanel, UseCasesPanel } from "./panels";
import { NAV_ITEM } from "./parts";

const NAV_CONTENT = "nav-content h-full w-max";

/** Warm the browser cache with a menu's photos when its trigger is hovered or focused. */
const preloadPhotos = (photos: string[]) => {
  for (const photo of photos) preload(filmSrc(photo), { as: "image" });
};
const unique = (photos: string[]) => [...new Set(photos)];
const menuPhotos: Record<MenuValue, string[]> = {
  product: unique(Object.values(productPhotos).map((p) => p.photo)),
  who: unique(Object.values(industryPhotos).map((p) => p.photo)),
  security: [],
  resources: [featuredResource.photo],
};

function MenuPanel({ value }: { value: MenuValue }) {
  switch (value) {
    case "product":
      return <ProductPanel items={productItems} />;
    case "who":
      return <UseCasesPanel industries={industries} />;
    case "security":
      return <LinksPanel items={securityItems} menu="security" />;
    case "resources":
      return <LinksPanel items={resourceItems} menu="resources" />;
  }
}

/**
 * The hover pill under the triggers. It follows the hovered target; when the pointer leaves
 * the list it returns to the open menu's trigger (or hides). Keyboard focus moves it only for
 * :focus-visible. The first time it appears it fades in place instead of sliding from 0.
 */
function useHighlightPill() {
  const list = useRef<HTMLUListElement>(null);
  const pill = useRef<HTMLLIElement>(null);
  const openValue = useRef<string | null>(null);
  const hovered = useRef<Element | null>(null);

  const openTrigger = () =>
    openValue.current ? list.current?.querySelector(`[data-nav-value="${openValue.current}"]`) : null;

  const moveTo = (target: Element | null | undefined) => {
    const el = pill.current;
    if (!el) return;
    if (!(target instanceof HTMLElement)) {
      el.dataset.visible = "false";
      return;
    }
    const appearing = el.dataset.visible !== "true";
    // Jump into place without sliding when it was hidden, then restore the transition.
    if (appearing) el.style.transitionProperty = "opacity";
    el.style.transform = `translateX(${target.offsetLeft}px)`;
    el.style.width = `${target.offsetWidth}px`;
    if (appearing) {
      el.getBoundingClientRect();
      el.style.transitionProperty = "";
    }
    el.dataset.visible = "true";
  };

  const targetOf = (node: EventTarget | null) => (node instanceof Element ? node.closest("[data-nav-target]") : null);

  return {
    list,
    pill,
    onValueChange(value: unknown) {
      openValue.current = typeof value === "string" ? value : null;
      if (hovered.current) moveTo(hovered.current);
      else if (!list.current?.matches(":focus-within")) moveTo(openTrigger());
    },
    listProps: {
      onPointerOver(event: PointerEvent<HTMLUListElement>) {
        const target = targetOf(event.target);
        if (!target) return;
        hovered.current = target;
        moveTo(target);
      },
      onPointerLeave(event: PointerEvent<HTMLUListElement>) {
        const box = list.current?.getBoundingClientRect();
        // Ignore synthetic leaves while the pointer is still inside the list's box.
        if (
          box &&
          event.clientX > box.left &&
          event.clientX < box.right &&
          event.clientY > box.top &&
          event.clientY < box.bottom
        )
          return;
        hovered.current = null;
        moveTo(openTrigger());
      },
      onFocus(event: FocusEvent<HTMLUListElement>) {
        const target = targetOf(event.target);
        if (target?.matches(":focus-visible")) moveTo(target);
      },
      onBlur(event: FocusEvent<HTMLUListElement>) {
        if (!list.current?.contains(event.relatedTarget)) moveTo(openTrigger());
      },
    },
  };
}

export function DesktopMenu() {
  const highlight = useHighlightPill();
  return (
    <NavigationMenu.Root className="hidden lg:block" data-nav-menu onValueChange={highlight.onValueChange}>
      <NavigationMenu.List
        ref={highlight.list}
        className="relative isolate m-0 flex list-none items-center gap-0.5 p-0 xl:gap-1"
        {...highlight.listProps}
      >
        <li
          ref={highlight.pill}
          aria-hidden="true"
          className="nav-highlight -z-10 pointer-events-none absolute inset-y-0 left-0 rounded-lg bg-foreground/5"
          data-nav-highlight
        />
        {menus.map((menu) => (
          <NavigationMenu.Item key={menu.value} value={menu.value}>
            <NavigationMenu.Trigger
              className={NAV_ITEM}
              data-nav-target
              data-nav-value={menu.value}
              onFocus={() => preloadPhotos(menuPhotos[menu.value])}
              onPointerEnter={() => preloadPhotos(menuPhotos[menu.value])}
            >
              {menu.label}
              <NavigationMenu.Icon className="transition-transform duration-150 ease-out data-popup-open:rotate-180">
                <ChevronDownIcon className="size-3 opacity-50" />
              </NavigationMenu.Icon>
            </NavigationMenu.Trigger>
            <NavigationMenu.Content className={NAV_CONTENT}>
              <MenuPanel value={menu.value} />
            </NavigationMenu.Content>
          </NavigationMenu.Item>
        ))}
        {plainLinks.map((link) => (
          <NavigationMenu.Item key={link.label}>
            <NavigationMenu.Link closeOnClick className={NAV_ITEM} data-nav-target render={<a href={link.href} />}>
              {link.label}
            </NavigationMenu.Link>
          </NavigationMenu.Item>
        ))}
      </NavigationMenu.List>
      <NavigationMenu.Portal>
        <NavigationMenu.Positioner
          align="start"
          // Anchored to the whole nav bar so every menu opens at its left edge.
          anchor={() => highlight.list.current?.closest("[data-nav-bar]") ?? null}
          className="z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) before:absolute before:content-[''] data-[side=bottom]:before:top-[-22px] data-[side=bottom]:before:right-0 data-[side=bottom]:before:left-0 data-[side=bottom]:before:h-[22px]"
          collisionAvoidance={{ side: "none" }}
          collisionPadding={{ bottom: 5, left: 20, right: 20, top: 5 }}
          positionMethod="fixed"
          sideOffset={8}
          style={{ "--duration": "0.2s", "--easing": "cubic-bezier(0.22, 1, 0.36, 1)" } as CSSProperties}
        >
          <NavigationMenu.Popup className="relative h-(--popup-height) w-(--popup-width) origin-(--transform-origin) rounded-2xl border border-border bg-popover text-popover-foreground outline-none transition-[opacity,transform,width,height,scale] duration-(--duration) ease-(--easing) data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-ending-style:duration-100 data-starting-style:scale-[0.98] data-starting-style:opacity-0 shadow-black/10 shadow-xl">
            <NavigationMenu.Viewport className="relative h-full w-full overflow-hidden rounded-2xl" />
          </NavigationMenu.Popup>
        </NavigationMenu.Positioner>
      </NavigationMenu.Portal>
    </NavigationMenu.Root>
  );
}
