import type { Jetting } from "../models/Jetting";
import type { SegmentScope } from "../models/ResourceScope";
import { api } from "../lib/api";

const collectionPath = (scope: SegmentScope) => `/organizations/${encodeURIComponent(scope.organizationId)}/projects/${scope.projectId}/segments/${scope.segmentId}/jettings`;

export const JettingService = {
  list(scope: SegmentScope, signal?: AbortSignal): Promise<Jetting[]> {
    return api(collectionPath(scope), { signal });
  },
};
