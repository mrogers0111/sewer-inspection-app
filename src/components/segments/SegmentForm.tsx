import type { Segment, CreateSegmentInput } from "@/models/Segment";
import type { ProjectScope } from "@/models/ResourceScope";
import { SegmentService } from "@/services/SegmentService";
import { EntityForm, text, numeric, type EntityFormProps, type FormField } from "../forms/EntityForm";
import { statusField, notesField } from "../forms/fields";
import { coordinateError, parseCoordinates } from "@/lib/coordinates";
import { ApiError } from "@/lib/api";

const fields: FormField[] = [
  { key: "number", label: "Segment number", max: 100 },
  statusField,
  { key: "length", label: "Length", type: "decimal", placeholder: "0.00" },
  { key: "upstreamManhole", label: "Upstream manhole", max: 100 },
  { key: "downstreamManhole", label: "Downstream manhole", max: 100 },
  { key: "coordinates", label: "Segment coordinates", type: "coordinates" },
  notesField,
];

export function readSegmentForm(form: FormData): CreateSegmentInput {
  const coordinates = parseCoordinates(text(form, "coordinates"));
  if (!coordinates) throw new ApiError(400, "Check the highlighted fields.", { coordinates: coordinateError });
  return { number: text(form, "number"), inspectionStatusType: numeric(form, "inspectionStatusType"), length: text(form, "length").trim() || "0",
    upstreamManhole: text(form, "upstreamManhole").trim(), downstreamManhole: text(form, "downstreamManhole").trim(),
    notes: text(form, "notes"), coordinates };
}

export function SegmentForm({ scope, initial, ...props }: EntityFormProps<Segment> & { scope: ProjectScope }) {
  async function save(form: FormData) {
    const data = readSegmentForm(form);
    return initial ? SegmentService.update(scope, initial.id, data) : SegmentService.create(scope, data);
  }
  return <EntityForm {...props} initial={initial} title={initial ? "Edit segment" : "Add segment"} fields={fields} save={save} />;
}
