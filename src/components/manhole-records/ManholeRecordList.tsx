import { ClipboardList } from "lucide-react";
import type { ManholeRecord } from "@/models/ManholeRecord";
import type { ManholeScope } from "@/models/ResourceScope";
import { useQuery } from "@/hooks/useQuery";
import { ManholeRecordService } from "@/services/ManholeRecordService";
import { useEntityEditor } from "../forms/useEntityEditor";
import { ManholeRecordForm } from "./ManholeRecordForm";
import { EditActions, ListPanel } from "../lists";
import { displayDate, StatusBadge } from "../shared";
import { Notes } from "../shared/Notes";

export const manholeRecordDeletion = "This permanently deletes the inspection record.";

export function ManholeRecordList({ scope }: { scope: ManholeScope }) {
  const query = useQuery(`manhole-records:${scope.organizationId}:${scope.projectId}:${scope.manholeId}`, signal => ManholeRecordService.list(scope, signal));
  const editor = useEntityEditor<ManholeRecord>({
    form: props => <ManholeRecordForm {...props} scope={scope} />,
    remove: row => ManholeRecordService.delete(scope, row.id),
    deleteTitle: () => "Delete inspection?", deleteDescription: manholeRecordDeletion, onSaved: query.reload,
  });
  return <>
    <ListPanel title="Inspection records" icon={ClipboardList} query={query}
      add={{ label: "Add inspection", click: trigger => editor.edit(trigger) }}
      columns={[
        { name: "Date and time", cell: row => <time dateTime={row.dateTime} className="whitespace-nowrap font-semibold">{displayDate(row.dateTime)}</time> },
        { name: "Status", cell: row => <StatusBadge value={row.inspectionStatusType} /> },
        { name: "Notes", cell: row => <Notes value={row.notes} /> },
      ]}
      actions={row => <EditActions label={`inspection from ${displayDate(row.dateTime)}`}
        edit={trigger => editor.edit(trigger, row)} remove={trigger => editor.remove(trigger, row)} />}
    />
    {editor.modal}
  </>;
}
