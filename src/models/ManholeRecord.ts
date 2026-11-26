import type { HistoryEntry } from "./HistoryEntry";
export type ManholeRecord = HistoryEntry & { manholeId: string; inspectionStatusType: number };
export type CreateManholeRecordInput = Omit<ManholeRecord, "id" | "userId" | "manholeId">;
export type UpdateManholeRecordInput = Partial<CreateManholeRecordInput>;
