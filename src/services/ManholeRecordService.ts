import type { ManholeRecord, CreateManholeRecordInput, UpdateManholeRecordInput } from "../models/ManholeRecord";
import type { ManholeScope } from "../models/ResourceScope";
import { api } from "../lib/api";

const collectionPath = (scope: ManholeScope) => `/organizations/${encodeURIComponent(scope.organizationId)}/projects/${scope.projectId}/manholes/${scope.manholeId}/records`;

export const ManholeRecordService = {
  list(scope: ManholeScope, signal?: AbortSignal): Promise<ManholeRecord[]> {
    return api(collectionPath(scope), { signal });
  },

  get(scope: ManholeScope, id: string, signal?: AbortSignal): Promise<ManholeRecord> {
    return api(`${collectionPath(scope)}/${id}`, { signal });
  },

  create(scope: ManholeScope, data: CreateManholeRecordInput, signal?: AbortSignal): Promise<ManholeRecord> {
    return api(collectionPath(scope), { method: "POST", data, signal });
  },

  update(scope: ManholeScope, id: string, data: UpdateManholeRecordInput, signal?: AbortSignal): Promise<ManholeRecord> {
    return api(`${collectionPath(scope)}/${id}`, { method: "PATCH", data, signal });
  },

  delete(scope: ManholeScope, id: string, signal?: AbortSignal): Promise<void> {
    return api(`${collectionPath(scope)}/${id}`, { method: "DELETE", signal });
  },
};
