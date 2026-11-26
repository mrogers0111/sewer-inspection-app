import type { Organization } from "../models/Organization";
import { api } from "../lib/api";

export const OrganizationService = {
  list(signal?: AbortSignal): Promise<Organization[]> {
    return api("/organizations", { signal });
  },
};
