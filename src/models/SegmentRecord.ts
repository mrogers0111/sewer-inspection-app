import type { HistoryEntry } from "./HistoryEntry";
export type SegmentRecord = HistoryEntry & { segmentId: string; inspectedLength: string; directionType: number };
export type CreateSegmentRecordInput = Omit<SegmentRecord, "id" | "userId" | "segmentId">;
export type UpdateSegmentRecordInput = Partial<CreateSegmentRecordInput>;
