import type { SegmentRecord, CreateSegmentRecordInput } from "@/models/SegmentRecord";
import type { SegmentScope } from "@/models/ResourceScope";
import { SegmentRecordService } from "@/services/SegmentRecordService";
import { EntityForm, text, numeric, type EntityFormProps, type FormField } from "../forms/EntityForm";
import { notesField, dateTimeField } from "../forms/fields";
import { directions } from "@/models/Direction";

const fields: FormField[] = [
  dateTimeField,
  { key: "inspectedLength", label: "Inspected length", type: "decimal", required: true },
  { key: "directionType", label: "Direction", options: directions },
  notesField,
];

export function readSegmentRecordForm(form: FormData): CreateSegmentRecordInput {
  return { dateTime: text(form, "dateTime"), inspectedLength: text(form, "inspectedLength"), directionType: numeric(form, "directionType"), notes: text(form, "notes") };
}

export function SegmentRecordForm({ scope, initial, ...props }: EntityFormProps<SegmentRecord> & { scope: SegmentScope }) {
  async function save(form: FormData) {
    const data = readSegmentRecordForm(form);
    return initial ? SegmentRecordService.update(scope, initial.id, data) : SegmentRecordService.create(scope, data);
  }
  return <EntityForm {...props} initial={initial} title={initial ? "Edit inspection" : "Add inspection"} fields={fields} save={save} />;
}
