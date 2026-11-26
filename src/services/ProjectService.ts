import type { Project, CreateProjectInput, UpdateProjectInput } from "../models/Project";
import type { OrganizationScope } from "../models/ResourceScope";
import type { ProjectPage } from "../models/ProjectPage";
import { api } from "../lib/api";
import type { ProjectAssetClearInput, ProjectAssetClearResult } from "../models/ProjectAssetClear";

const collectionPath = (scope: OrganizationScope) => `/organizations/${encodeURIComponent(scope.organizationId)}/projects`;

export const ProjectService = {
  clearSegments(scope: OrganizationScope, id: string, data: ProjectAssetClearInput, signal?: AbortSignal): Promise<ProjectAssetClearResult> {
    return api(`${collectionPath(scope)}/${id}/clear-segments`, { method: "POST", data, signal });
  },

  clearManholes(scope: OrganizationScope, id: string, data: ProjectAssetClearInput, signal?: AbortSignal): Promise<ProjectAssetClearResult> {
    return api(`${collectionPath(scope)}/${id}/clear-manholes`, { method: "POST", data, signal });
  },

  list(scope: OrganizationScope, page = 1, signal?: AbortSignal): Promise<ProjectPage> {
    return api(`${collectionPath(scope)}?page=${page}`, { signal });
  },

  get(scope: OrganizationScope, id: string, signal?: AbortSignal): Promise<Project> {
    return api(`${collectionPath(scope)}/${id}`, { signal });
  },

  create(scope: OrganizationScope, data: CreateProjectInput, signal?: AbortSignal): Promise<Project> {
    return api(collectionPath(scope), { method: "POST", data, signal });
  },

  update(scope: OrganizationScope, id: string, data: UpdateProjectInput, signal?: AbortSignal): Promise<Project> {
    return api(`${collectionPath(scope)}/${id}`, { method: "PATCH", data, signal });
  },

  delete(scope: OrganizationScope, id: string, signal?: AbortSignal): Promise<void> {
    return api(`${collectionPath(scope)}/${id}`, { method: "DELETE", signal });
  },
};
