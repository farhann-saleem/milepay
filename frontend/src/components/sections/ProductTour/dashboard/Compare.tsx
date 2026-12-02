"use client";

// /preview/dashboard-scenes: the five dashboard versions one under another, each on the same
// desktop and browser window as the homepage tour, each looping on its own while on screen.
import { useCallback, useEffect, useState } from "react";
import { useArrived, useOnScreen, useStill } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { DesktopScreen } from "../DesktopScreen";
import { SafariFrame } from "../SafariFrame";
import { BROWSER_TABS } from "../data";
import { DASH_VERSIONS, DASHBOARD_SCENE, DashboardStage, type DashVersion } from ".";

const HOLD_MS = 1800;
const FADE_MS = 260;

function LoopingVersion({ version }: { version: DashVersion }) {
  const [ref, arrived] = useArrived<HTMLDivElement>("20%");
  const onScreen = useOnScreen(ref);
  const reduced = useStill();
  const [cycle, setCycle] = useState(0);
  const [phase, setPhase] = useState<"play" | "hold" | "fade">("play");
  const info = DASH_VERSIONS[version];

  const onDone = useCallback(() => setPhase((p) => (p === "play" ? "hold" : p)), []);

  // Hold the last frame, fade out, then remount the version to play it again.
  useEffect(() => {
    if (reduced || !onScreen || phase === "play") return;
    const timer = window.setTimeout(
      () => {
        if (phase === "hold") setPhase("fade");
        else {
          setCycle((c) => c + 1);
          setPhase("play");
        }
      },
      phase === "hold" ? HOLD_MS : FADE_MS,
    );
    return () => clearTimeout(timer);
  }, [phase, onScreen, reduced]);

  return (
    <section aria-labelledby={`dash-v${version}`} className="page-measure pb-24 max-tablet:pb-16">
      <div className="mb-6 grid gap-1">
        <h2 className="m-0 font-display text-[32px] leading-[1.2] tracking-[-0.02em] text-hp-ink max-tablet:text-[26px]" id={`dash-v${version}`}>
          Version {version}
          <span className="text-hp-muted"> · {info.name}</span>
          {version === DASHBOARD_SCENE ? <span className="ml-3 align-middle font-sans text-[14px] font-medium text-hp-muted">Default on the homepage</span> : null}
        </h2>
        <p className="m-0 text-[15px] leading-[1.4] text-hp-muted">
          <b className="font-semibold text-hp-ink">{info.who}</b> · {info.what}
        </p>
      </div>
      <DesktopScreen scene="dashboard">
        <div className="relative grid place-items-center px-6 pt-16 pb-20 max-desktop:px-4 max-desktop:py-12 max-tablet:px-3 max-tablet:py-6" ref={ref}>
          <div className={cn("max-tablet:w-full transition-opacity duration-200 ease-out motion-reduce:transition-none", phase === "fade" ? "opacity-0" : "opacity-100")}>
            <SafariFrame tab={{ ...BROWSER_TABS.dashboard, title: info.title }} url={info.url}>
              <DashboardStage active={arrived} key={cycle} onDone={onDone} playing={onScreen} version={version} />
            </SafariFrame>
          </div>
        </div>
      </DesktopScreen>
    </section>
  );
}

export function DashboardCompare() {
  return (
    <div className="pt-8">
      <header className="page-measure pb-12">
        <h1 className="m-0 font-display text-[44px] leading-[1.1] tracking-[-0.03em] text-hp-ink max-tablet:text-[34px]">Dashboard scene, five versions</h1>
        <p className="m-0 mt-3 max-w-[640px] text-[17px] leading-[1.5] text-hp-muted">
          Each one plays in a loop while it is on screen. Pick one by setting DASHBOARD_SCENE, or try it on the homepage with ?dash=1 to ?dash=5.
        </p>
      </header>
      {([1, 2, 3, 4, 5] as const).map((v) => (
        <LoopingVersion key={v} version={v} />
      ))}
    </div>
  );
}
