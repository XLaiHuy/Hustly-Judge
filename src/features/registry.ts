import { featureSlot } from "./feature-slot";
import { JudgeBanner, JudgePanel } from "./judge-engine/components/Slots";
import { Library } from "./judge-engine/components/Library";
import { PreFlight } from "./judge-engine/components/Student";
import { Desk } from "./judge-engine/components/JudgeDesk";
export type Context = { competitionId: string };
export const judge = {
  key: "judge-engine",
  label: "Judge Desk",
  route: "/organizer/judge-desk",
  api: "/api/judge/rounds",
  Banner: JudgeBanner,
  Panel: JudgePanel,
  Tab: Library,
  PreFlight,
  Desk,
};
export const features = [featureSlot, judge];
