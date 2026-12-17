import type { ComponentType } from "react";
import { Banner, Panel, Tab } from "./feature-slot";
export type Context = { competitionId: string };
export interface Feature {
  key: string;
  label: string;
  route: string;
  api: string;
  Banner: ComponentType<Context>;
  Tab: ComponentType<Context>;
  Panel: ComponentType<{ title: string }>;
}
export const features: Feature[] = [
  {
    key: "feature-slot",
    label: "Feature demo",
    route: "/feature-demo",
    api: "/api/feature/health",
    Banner,
    Panel,
    Tab,
  },
];
