import { statuses } from "@/models/InspectionStatus";
import type { FormField } from "./EntityForm";

export const statusField: FormField = { key: "inspectionStatusType", label: "Inspection status", options: statuses };
export const notesField: FormField = { key: "notes", label: "Notes", type: "notes" };
export const dateTimeField: FormField = { key: "dateTime", label: "Inspection date and time", type: "date", required: true };
