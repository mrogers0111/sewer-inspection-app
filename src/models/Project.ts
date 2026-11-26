export type Project = { id: string; organizationId: string; number: string; name: string };
export type CreateProjectInput = Pick<Project, "number" | "name">;
export type UpdateProjectInput = Partial<CreateProjectInput>;
