import type { Manhole, CreateManholeInput } from "@/models/Manhole";
import type { ProjectScope } from "@/models/ResourceScope";
import { ManholeService } from "@/services/ManholeService";
import { EntityForm, text, numeric, type EntityFormProps, type FormField } from "../forms/EntityForm";
import { statusField } from "../forms/fields";
import { coordinateError, parseCoordinates } from "@/lib/coordinates";
import { ApiError } from "@/lib/api";

const fields: FormField[] = [
  { key: "number", label: "Manhole number", max: 100 },
  statusField,
  { key: "location", label: "Manhole location", type: "location" },
];

export function readManholeForm(form: FormData): CreateManholeInput {
  const location = parseCoordinates(text(form, "location"));
  if (!location || location.length > 1 || (location[0] && location[0].length !== 2))
    throw new ApiError(400, "Check the highlighted fields.", { location: coordinateError });
  // Preserve the existing import contract: Lattitude stores longitude, Longitude stores latitude.
  return { number: text(form, "number"), inspectionStatusType: numeric(form, "inspectionStatusType"),
    ...(location[0] ? { lattitude: location[0][0], longitude: location[0][1] } : {}) };
}

export function ManholeForm({ scope, initial, ...props }: EntityFormProps<Manhole> & { scope: ProjectScope }) {
  async function save(form: FormData) {
    const data = readManholeForm(form);
    try {
      return await (initial ? ManholeService.update(scope, initial.id, data) : ManholeService.create(scope, data));
    } catch (error) {
      if (error instanceof ApiError && (error.fields.lattitude || error.fields.longitude)) {
        throw new ApiError(error.status, error.message, { ...error.fields, location: error.fields.lattitude || error.fields.longitude! });
      }
      throw error;
    }
  }
  return <EntityForm {...props} initial={initial ? { ...initial, location: initial.lattitude !== undefined && initial.longitude !== undefined ? [[initial.lattitude, initial.longitude]] : [] } : undefined}
    title={initial ? "Edit manhole" : "Add manhole"} fields={fields} save={save} />;
}
