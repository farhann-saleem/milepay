// One team photo with 8x's colour wash: the background takes the person's tint while a soft
// ellipse around the person keeps their skin and clothes close to natural. Fills its parent.
import type { CSSProperties } from "react";
import type { TeamMember } from "./data";

export function TintedPhoto({ member, alt = "", style, className }: { member: TeamMember; alt?: string; style?: CSSProperties; className?: string }) {
  const [cx, cy, rx, ry] = member.keep;
  const keep = `radial-gradient(${rx}% ${ry}% at ${cx}% ${cy}%, transparent 42%, #000 100%)`;
  const wash: CSSProperties = { backgroundColor: member.tint, maskImage: keep, WebkitMaskImage: keep };
  return (
    <div className={`isolate overflow-hidden ${className ?? ""}`} style={{ backgroundColor: member.tint, ...style }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={member.photo.src}
        width={member.photo.width}
        height={member.photo.height}
        alt={alt}
        loading="lazy"
        decoding="async"
        draggable={false}
        className="absolute inset-0 size-full max-w-none object-cover select-none"
      />
      <div aria-hidden="true" className="absolute inset-0 opacity-95 mix-blend-color" style={wash} />
      <div aria-hidden="true" className="absolute inset-0 opacity-35 mix-blend-multiply" style={wash} />
      <div aria-hidden="true" className="absolute inset-0 opacity-25 mix-blend-screen" style={wash} />
    </div>
  );
}
