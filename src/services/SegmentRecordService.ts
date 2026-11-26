import type { SegmentRecord, CreateSegmentRecordInput, UpdateSegmentRecordInput } from "../models/SegmentRecord";
import type { SegmentScope } from "../models/ResourceScope";
import { api } from "../lib/api";

const collectionPath = (scope: SegmentScope) => `/organizations/${encodeURIComponent(scope.organizationId)}/projects/${scope.projectId}/segments/${scope.segmentId}/records`;

export const SegmentRecordService = {
  list(scope: SegmentScope, signal?: AbortSignal): Promise<SegmentRecord[]> {
    return api(collectionPath(scope), { signal });
  },

  get(scope: SegmentScope, id: string, signal?: AbortSignal): Promise<SegmentRecord> {
    return api(`${collectionPath(scope)}/${id}`, { signal });
  },

  create(scope: SegmentScope, data: CreateSegmentRecordInput, signal?: AbortSignal): Promise<SegmentRecord> {
    return api(collectionPath(scope), { method: "POST", data, signal });
  },

  update(scope: SegmentScope, id: string, data: UpdateSegmentRecordInput, signal?: AbortSignal): Promise<SegmentRecord> {
    return api(`${collectionPath(scope)}/${id}`, { method: "PATCH", data, signal });
  },

  delete(scope: SegmentScope, id: string, signal?: AbortSignal): Promise<void> {
    return api(`${collectionPath(scope)}/${id}`, { method: "DELETE", signal });
  },
};
