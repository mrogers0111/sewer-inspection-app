import type { Segment, CreateSegmentInput, UpdateSegmentInput } from "../models/Segment";
import type { ProjectScope } from "../models/ResourceScope";
import { api } from "../lib/api";
import type { GeoJsonImportInput, GeoJsonImportResult } from "../models/GeoJsonImport";

const collectionPath = (scope: ProjectScope) => `/organizations/${encodeURIComponent(scope.organizationId)}/projects/${scope.projectId}/segments`;

export const SegmentService = {
  importGeoJson(scope: ProjectScope, data: GeoJsonImportInput, signal?: AbortSignal): Promise<GeoJsonImportResult> {
    return api(`${collectionPath(scope)}/import`, { method: "POST", data, signal });
  },
  list(scope: ProjectScope, signal?: AbortSignal): Promise<Segment[]> {
    return api(collectionPath(scope), { signal });
  },

  get(scope: ProjectScope, id: string, signal?: AbortSignal): Promise<Segment> {
    return api(`${collectionPath(scope)}/${id}`, { signal });
  },

  create(scope: ProjectScope, data: CreateSegmentInput, signal?: AbortSignal): Promise<Segment> {
    return api(collectionPath(scope), { method: "POST", data, signal });
  },

  update(scope: ProjectScope, id: string, data: UpdateSegmentInput, signal?: AbortSignal): Promise<Segment> {
    return api(`${collectionPath(scope)}/${id}`, { method: "PATCH", data, signal });
  },

  delete(scope: ProjectScope, id: string, signal?: AbortSignal): Promise<void> {
    return api(`${collectionPath(scope)}/${id}`, { method: "DELETE", signal });
  },
};
