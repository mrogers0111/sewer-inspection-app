export type OrganizationScope = { organizationId: string };
export type ProjectScope = OrganizationScope & { projectId: string };
export type SegmentScope = ProjectScope & { segmentId: string };
export type ManholeScope = ProjectScope & { manholeId: string };
