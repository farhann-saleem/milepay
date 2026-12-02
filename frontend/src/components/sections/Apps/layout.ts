// Geometry of the hub: where each logo tile sits and the curve from it to the MilePay tile.
import { type PlaceSlug, reads, writes } from "./data";

type Point = { x: number; y: number };
export type HubNode = Point & { slug: PlaceSlug; side: "reads" | "writes"; order: number };
type Ports = { port: number; inner: number; reach: number };

export type HubLayout = {
  width: number;
  height: number;
  hub: Point;
  nodes: HubNode[];
  /** SVG path from a node to the hub. */
  path: (node: Point) => string;
  captions: { side: HubNode["side"]; x: number; y: number }[];
};

/** `count` evenly spaced values from `from` to `to` (the middle when there is only one). */
export function spread(count: number, from: number, to: number) {
  return count === 1
    ? [(from + to) / 2]
    : Array.from({ length: count }, (_, i) => from + ((to - from) * i) / (count - 1));
}

/**
 * Curves for apps left and right of the hub: each leaves its tile horizontally, bends toward the
 * hub, and lands on the hub's side at a height proportional to its own (fanned within `reach`).
 */
export function sideways(hub: Point, nodes: Point[], { port, inner, reach }: Ports) {
  const furthest = Math.max(...nodes.map((n) => Math.abs(n.y - hub.y)), 1);
  return ({ x, y }: Point) => {
    const dir = x < hub.x ? -1 : 1;
    const landY = hub.y + (reach * (y - hub.y)) / furthest;
    const portX = hub.x + dir * port;
    const midX = (x + portX) / 2;
    return `M${x},${y} C${midX},${y} ${midX},${landY} ${portX},${landY} L${hub.x + dir * inner},${landY}`;
  };
}

/** Same as `sideways`, rotated: apps above and below the hub. */
export function upright(hub: Point, nodes: Point[], { port, inner, reach }: Ports) {
  const furthest = Math.max(...nodes.map((n) => Math.abs(n.x - hub.x)), 1);
  return ({ x, y }: Point) => {
    const dir = y < hub.y ? -1 : 1;
    const landX = hub.x + (reach * (x - hub.x)) / furthest;
    const portY = hub.y + dir * port;
    const midY = (y + portY) / 2;
    return `M${x},${y} C${x},${midY} ${landX},${midY} ${landX},${portY} L${landX},${hub.y + dir * inner}`;
  };
}

/** Wide layout: where clients come from on the left, freelancers on the right. */
function wideLayout(): HubLayout {
  const hub = { x: 500, y: 222 };
  const nodes: HubNode[] = [
    ...reads.map((slug, i) => ({ slug, x: 150, y: spread(reads.length, 74, 370)[i]!, side: "reads" as const, order: i })),
    ...writes.map((slug, i) => ({ slug, x: 850, y: spread(writes.length, 74, 370)[i]!, side: "writes" as const, order: i })),
  ];
  return {
    width: 1000,
    height: 420,
    hub,
    nodes,
    path: sideways(hub, nodes, { port: 66, inner: 30, reach: 16 }),
    captions: [
      { side: "reads", x: 150, y: 26 },
      { side: "writes", x: 850, y: 26 },
    ],
  };
}

/** Narrow layout: clients' places above, freelancers' below. */
function tallLayout(): HubLayout {
  const hub = { x: 180, y: 250 };
  const nodes: HubNode[] = [
    ...reads.map((slug, i) => ({ slug, x: spread(reads.length, 36, 324)[i]!, y: 92, side: "reads" as const, order: i })),
    ...writes.map((slug, i) => ({ slug, x: spread(writes.length, 30, 330)[i]!, y: 408, side: "writes" as const, order: i })),
  ];
  return {
    width: 360,
    height: 480,
    hub,
    nodes,
    path: upright(hub, nodes, { port: 56, inner: 24, reach: 10 }),
    captions: [
      { side: "reads", x: 180, y: 34 },
      { side: "writes", x: 180, y: 466 },
    ],
  };
}

/** Both layouts are rendered; a container query shows the one that fits (820px breakpoint). */
export const hubLayouts = [
  { layout: wideLayout(), className: "@max-[820px]:hidden", tile: "size-12", hub: "size-24 rounded-[22px]" },
  { layout: tallLayout(), className: "max-w-[420px] @min-[820px]:hidden", tile: "size-10", hub: "size-20 rounded-[18px]" },
] as const;
