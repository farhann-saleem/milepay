"use client";

// The dashboard scene of the product tour, in five versions to choose from. The tour shows
// DASHBOARD_SCENE; `?dash=1..5` in the address bar overrides it (read after mount, so the server
// and the first client render always match). /preview/dashboard-scenes shows all five.
import { useEffect, useState, type ComponentType } from "react";
import { Fit } from "./kit";
import { Scene1 } from "./Scene1";
import { Scene2 } from "./Scene2";
import { Scene3 } from "./Scene3";
import { Scene4 } from "./Scene4";
import { Scene5 } from "./Scene5";
import type { SceneProps } from "./types";

export type { SceneProps } from "./types";

export type DashVersion = 1 | 2 | 3 | 4 | 5;

/** The version the homepage tour plays. */
export const DASHBOARD_SCENE: DashVersion = 5;

export const DASH_VERSIONS: Record<
  DashVersion,
  { Scene: ComponentType<SceneProps>; name: string; who: string; what: string; url: string; title: string }
> = {
  1: {
    Scene: Scene1,
    name: "Freelancer overview",
    who: "Freelancer view",
    what: "new work is funded, the freelancer submits it",
    url: "milepay.app/dashboard",
    title: "Overview | MilePay",
  },
  2: {
    Scene: Scene2,
    name: "Client review",
    who: "Client view",
    what: "the client reviews the work and releases the money",
    url: "milepay.app/dashboard",
    title: "Overview | MilePay",
  },
  3: {
    Scene: Scene3,
    name: "First contract",
    who: "Freelancer view",
    what: "a first contract turns into a dashboard",
    url: "milepay.app/dashboard",
    title: "Overview | MilePay",
  },
  4: {
    Scene: Scene4,
    name: "Both sides",
    who: "Client and freelancer",
    what: "one milestone, two dashboards in step",
    url: "milepay.app/dashboard",
    title: "Overview | MilePay",
  },
  5: {
    Scene: Scene5,
    name: "Payday",
    who: "Freelancer view",
    what: "the client approves, the payment and its tax land",
    url: "milepay.app/dashboard",
    title: "Overview | MilePay",
  },
};

const isVersion = (n: number): n is DashVersion => Number.isInteger(n) && n >= 1 && n <= 5;

/** DASHBOARD_SCENE, or the `?dash=` override once mounted. */
export function useDashVersion(): DashVersion {
  const [version, setVersion] = useState<DashVersion>(DASHBOARD_SCENE);
  useEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get("dash"));
    if (isVersion(n)) setVersion(n);
  }, []);
  return version;
}

/** One version, scaled into the browser window. */
export function DashboardStage({ version, ...props }: SceneProps & { version: DashVersion }) {
  const { Scene } = DASH_VERSIONS[version];
  return (
    <Fit>
      <Scene {...props} />
    </Fit>
  );
}
