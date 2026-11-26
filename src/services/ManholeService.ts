import type { Manhole, CreateManholeInput, UpdateManholeInput } from "../models/Manhole";
import type { ProjectScope } from "../models/ResourceScope";
import { api } from "../lib/api";
import type { GeoJsonImportInput, GeoJsonImportResult } from "../models/GeoJsonImport";

const collectionPath = (scope: ProjectScope) => `/organizations/${encodeURIComponent(scope.organizationId)}/projects/${scope.projectId}/manholes`;

export const ManholeService = {
  importGeoJson(scope: ProjectScope, data: GeoJsonImportInput, signal?: AbortSignal): Promise<GeoJsonImportResult> {
    return api(`${collectionPath(scope)}/import`, { method: "POST", data, signal });
  },
  list(scope: ProjectScope, signal?: AbortSignal): Promise<Manhole[]> {
    return api(collectionPath(scope), { signal });
  },

  get(scope: ProjectScope, id: string, signal?: AbortSignal): Promise<Manhole> {
    return api(`${collectionPath(scope)}/${id}`, { signal });
  },

  create(scope: ProjectScope, data: CreateManholeInput, signal?: AbortSignal): Promise<Manhole> {
    return api(collectionPath(scope), { method: "POST", data, signal });
  },

  update(scope: ProjectScope, id: string, data: UpdateManholeInput, signal?: AbortSignal): Promise<Manhole> {
    return api(`${collectionPath(scope)}/${id}`, { method: "PATCH", data, signal });
  },

  delete(scope: ProjectScope, id: string, signal?: AbortSignal): Promise<void> {
    return api(`${collectionPath(scope)}/${id}`, { method: "DELETE", signal });
  },
};
