import type { Project, CreateProjectInput } from "@/models/Project";
import type { OrganizationScope } from "@/models/ResourceScope";
import { ProjectService } from "@/services/ProjectService";
import { EntityForm, text, type EntityFormProps, type FormField } from "../forms/EntityForm";

const fields: FormField[] = [
  { key: "number", label: "Project number", max: 100, required: true },
  { key: "name", label: "Project name", max: 255, required: true },
];

export function readProjectForm(form: FormData): CreateProjectInput {
  return { number: text(form, "number"), name: text(form, "name") };
}

export function ProjectForm({ scope, initial, ...props }: EntityFormProps<Project> & { scope: OrganizationScope }) {
  async function save(form: FormData) {
    const data = readProjectForm(form);
    return initial ? ProjectService.update(scope, initial.id, data) : ProjectService.create(scope, data);
  }
  return <EntityForm {...props} initial={initial} title={initial ? "Edit project" : "New project"} fields={fields} save={save} />;
}
