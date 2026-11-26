import { ClipboardList } from "lucide-react";
import type { SegmentRecord } from "@/models/SegmentRecord";
import type { SegmentScope } from "@/models/ResourceScope";
import { useQuery } from "@/hooks/useQuery";
import { SegmentRecordService } from "@/services/SegmentRecordService";
import { directions } from "@/models/Direction";
import { useEntityEditor } from "../forms/useEntityEditor";
import { SegmentRecordForm } from "./SegmentRecordForm";
import { EditActions, ListPanel } from "../lists";
import { displayDate } from "../shared";
import { Notes } from "../shared/Notes";

export const segmentRecordDeletion = "This permanently deletes the inspection record.";

export function SegmentRecordList({ scope }: { scope: SegmentScope }) {
  const query = useQuery(`segment-records:${scope.organizationId}:${scope.projectId}:${scope.segmentId}`, signal => SegmentRecordService.list(scope, signal));
  const editor = useEntityEditor<SegmentRecord>({
    form: props => <SegmentRecordForm {...props} scope={scope} />,
    remove: row => SegmentRecordService.delete(scope, row.id),
    deleteTitle: () => "Delete inspection?", deleteDescription: segmentRecordDeletion, onSaved: query.reload,
  });
  return <>
    <ListPanel title="Inspection records" icon={ClipboardList} query={query}
      add={{ label: "Add inspection", click: trigger => editor.edit(trigger) }}
      columns={[
        { name: "Date and time", cell: row => <time dateTime={row.dateTime} className="whitespace-nowrap font-semibold">{displayDate(row.dateTime)}</time> },
        { name: "Length", cell: row => row.inspectedLength },
        { name: "Direction", cell: row => directions[row.directionType] ?? "—" },
        { name: "Notes", cell: row => <Notes value={row.notes} /> },
      ]}
      actions={row => <EditActions label={`inspection from ${displayDate(row.dateTime)}`}
        edit={trigger => editor.edit(trigger, row)} remove={trigger => editor.remove(trigger, row)} />}
    />
    {editor.modal}
  </>;
}
