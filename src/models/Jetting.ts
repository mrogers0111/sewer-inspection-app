import type { HistoryEntry } from "./HistoryEntry";
export type Jetting = HistoryEntry & { segmentId: string; numberOfTimesJetted: number; lengthJetted: string };
