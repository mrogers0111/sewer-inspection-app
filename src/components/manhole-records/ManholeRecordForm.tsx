import type { ManholeRecord, CreateManholeRecordInput } from "@/models/ManholeRecord";
import type { ManholeScope } from "@/models/ResourceScope";
import { ManholeRecordService } from "@/services/ManholeRecordService";
import { EntityForm, text, numeric, type EntityFormProps, type FormField } from "../forms/EntityForm";
import { statusField, notesField, dateTimeField } from "../forms/fields";

const fields: FormField[] = [
  dateTimeField, statusField, notesField,
];

export function readManholeRecordForm(form: FormData): CreateManholeRecordInput {
  return { dateTime: text(form, "dateTime"), inspectionStatusType: numeric(form, "inspectionStatusType"), notes: text(form, "notes") };
}

export function ManholeRecordForm({ scope, initial, ...props }: EntityFormProps<ManholeRecord> & { scope: ManholeScope }) {
  async function save(form: FormData) {
    const data = readManholeRecordForm(form);
    return initial ? ManholeRecordService.update(scope, initial.id, data) : ManholeRecordService.create(scope, data);
  }
  return <EntityForm {...props} initial={initial} title={initial ? "Edit inspection" : "Add inspection"} fields={fields} save={save} />;
}
