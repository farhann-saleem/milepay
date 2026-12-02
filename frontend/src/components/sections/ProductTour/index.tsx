"use client";

// The product tour under the hero: a fake desktop that cycles through four MilePay scenes.
//   1. milestone - the client's milestone page (milepay.app/milestones/m2) in Safari; a cursor
//                  plays the watermarked preview and approves, the PKR 150,000 is released, then
//                  the corner "Ask MilePay" panel answers a question from the FAQ.
//   2. lifecycle - the same milestone's transaction log moving Draft → Funded → Submitted → Approved → Released.
//   3. dashboard - the signed-in app's Overview (unfair.so look), in one of five versions
//                  (dashboard/: DASHBOARD_SCENE, or ?dash=1..5 in the address bar).
//   4. ledger    - the tax-compliance ledger in its own web-app window.
// Each scene plays once it is on screen, holds for SCENE_HOLD_MS after finishing, then the next
// one cross-fades in. Everything pauses off screen / in a hidden tab, and reduced motion shows
// the end state of each scene without cycling. Rewritten from cal.com's Product section.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useArrived, useOnScreen, useStill } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { DASH_VERSIONS, DashboardStage, useDashVersion } from "./dashboard";
import { DeskAgent } from "./DeskAgent";
import { DesktopScreen } from "./DesktopScreen";
import { LedgerScene } from "./LedgerScene";
import { LifecycleScene } from "./LifecycleScene";
import { MilestoneScene } from "./MilestoneScene";
import { SafariFrame } from "./SafariFrame";
import {
  BROWSER_TABS,
  DESK_AGENTS,
  HIDDEN,
  SCENES,
  SCENE_HOLD_MS,
  SCENE_LABELS,
  SHOWN,
  type SceneId,
} from "./data";
import { reached, useAgentRun, useReleasePhase } from "./hooks";

export function ProductTour() {
  const [desktopRef, arrived] = useArrived<HTMLDivElement>("35%");
  const onScreen = useOnScreen(desktopRef);
  const reduced = useStill();
  const [index, setIndex] = useState(0);
  const scene: SceneId = SCENES[index] ?? "milestone";
  /** Which scene has reported that its own animation finished. */
  const [finished, setFinished] = useState<SceneId | null>(null);

  // Scene 1: the cursor approves the milestone, then the corner panel runs.
  const phase = useReleasePhase(arrived && scene === "milestone", onScreen, reduced);
  const released = reached(phase, "released");
  const milestoneAgentTurn = useAgentRun(arrived && scene === "milestone" && released, reduced);

  // Scene 3: the dashboard version picked by DASHBOARD_SCENE or ?dash=.
  const dashVersion = useDashVersion();
  const dash = DASH_VERSIONS[dashVersion];
  const finishDashboard = useCallback(() => setFinished("dashboard"), []);
  const finishLifecycle = useCallback(() => setFinished("lifecycle"), []);

  // Move to the next scene once the current one is done and has been held long enough.
  const done = scene === "milestone" ? released && milestoneAgentTurn === 3 : scene === "ledger" || finished === scene;
  useEffect(() => {
    if (!arrived || !onScreen || reduced || !done) return;
    const timer = window.setTimeout(() => {
      setFinished(null);
      setIndex((i) => (i + 1) % SCENES.length);
    }, SCENE_HOLD_MS[scene]);
    return () => clearTimeout(timer);
  }, [arrived, onScreen, reduced, done, scene]);

  const deskAgentTurn = { milestone: milestoneAgentTurn } as Record<SceneId, number>;
  const deskAgentShown = { milestone: scene === "milestone" && released } as Record<SceneId, boolean>;

  const panels: Record<SceneId, ReactNode> = {
    milestone: <MilestoneScene phase={phase} reduced={reduced} />,
    lifecycle: <LifecycleScene active={scene === "lifecycle" && arrived} onDone={finishLifecycle} />,
    dashboard: (
      <DashboardStage
        active={scene === "dashboard" && arrived}
        key={dashVersion}
        onDone={finishDashboard}
        playing={onScreen}
        version={dashVersion}
      />
    ),
    ledger: <LedgerScene />,
  };

  return (
    <section id="how-it-works"
      aria-label="MilePay product tour"
      className="page-measure section-y group/section pt-0 max-desktop:pt-0 max-tablet:pt-0"
      data-in={arrived || undefined}
    >
      <figure className="m-0" data-product-view={scene}>
        <DesktopScreen scene={scene}>
          <div
            className="relative grid place-items-center px-6 pt-16 pb-20 max-desktop:px-4 max-desktop:py-12 max-tablet:px-3 max-tablet:py-6"
            data-product-desktop="true"
            ref={desktopRef}
          >
            {/* All scenes are stacked in one grid cell; only the current one is visible. */}
            {SCENES.map((id) => (
              <div
                key={id}
                aria-hidden={id !== scene}
                className={cn("[grid-area:1/1] max-tablet:w-full", id === scene ? SHOWN : HIDDEN)}
                data-product-panel={id}
                inert={id !== scene}
              >
                {id === "ledger" ? (
                  panels.ledger
                ) : (
                  <SafariFrame
                    tab={id === "dashboard" ? { ...BROWSER_TABS.dashboard, title: dash.title } : BROWSER_TABS[id]}
                    url={id === "dashboard" ? dash.url : BROWSER_TABS[id].url}
                  >
                    {panels[id]}
                  </SafariFrame>
                )}
              </div>
            ))}
            {DESK_AGENTS.map((agent) => (
              <DeskAgent
                key={agent.scene}
                exchange={agent.exchange}
                name={agent.name}
                scene={agent.scene}
                shown={deskAgentShown[agent.scene]}
                turn={deskAgentTurn[agent.scene]}
              />
            ))}
          </div>
        </DesktopScreen>
        {/* Whose screen this is: every label sits in one grid cell and cross-fades with its scene. */}
        <figcaption className="mt-5 grid justify-items-center text-center text-[15px] leading-[1.4]">
          {SCENES.map((id) => (
            <span key={id} aria-hidden={id !== scene} className={cn("[grid-area:1/1]", id === scene ? SHOWN : HIDDEN)}>
              <b className="font-semibold text-hp-ink">{id === "dashboard" ? dash.who : SCENE_LABELS[id].who}</b>
              <span className="text-hp-muted"> · {id === "dashboard" ? dash.what : SCENE_LABELS[id].what}</span>
            </span>
          ))}
        </figcaption>
      </figure>
    </section>
  );
}
