import { Pipette, Upload } from "lucide-react";
import { useState } from "react";
import type { Segment } from "@/models/Segment";
import type { ProjectScope } from "@/models/ResourceScope";
import { useQuery } from "@/hooks/useQuery";
import { SegmentService } from "@/services/SegmentService";
import { useEntityEditor } from "../forms/useEntityEditor";
import { SegmentForm } from "./SegmentForm";
import { EditActions, ListPanel, RowLink } from "../lists";
import { StatusBadge } from "../shared";
import { Button } from "../ui/primitives";
import { SegmentImportDialog } from "./SegmentImportDialog";
import { statuses } from "@/models/InspectionStatus";

export const segmentDeletion = "This permanently deletes the segment, its inspection records, and its jetting history.";

export function SegmentList({ scope, projectPath }: { scope: ProjectScope; projectPath: string }) {
  const [importTrigger, setImportTrigger] = useState<HTMLElement | null>(null);
  const base = `${projectPath}/segments`;
  const query = useQuery(base, signal => SegmentService.list(scope, signal));
  const editor = useEntityEditor<Segment>({
    form: props => <SegmentForm {...props} scope={scope} />,
    remove: row => SegmentService.delete(scope, row.id),
    deleteTitle: () => "Delete segment?", deleteDescription: segmentDeletion, onSaved: query.reload,
  });
  return <>
    <ListPanel key={base} title="Segments" icon={Pipette} query={query} pageSize={20}
      search={{ placeholder: "Number, manholes, status, length, notes, or imported properties",
        getText: row => [row.number, row.upstreamManhole, row.downstreamManhole, statuses[row.inspectionStatusType], row.length, row.notes, ...Object.entries(row.properties ?? {}).flat()].join(" ") }}
      headerActions={<Button type="button" variant="outline" onClick={event => setImportTrigger(event.currentTarget)}><Upload aria-hidden />Import segments</Button>}
      add={{ label: "Add segment", click: trigger => editor.edit(trigger) }}
      columns={[
        { name: "Segment number", cell: row => <RowLink href={`${base}/${row.id}`}>{row.number}</RowLink> },
        { name: "Status", cell: row => <StatusBadge value={row.inspectionStatusType} /> },
        { name: "Length", cell: row => row.length },
        { name: "Upstream manhole", cell: row => row.upstreamManhole || "—" },
        { name: "Downstream manhole", cell: row => row.downstreamManhole || "—" },
        { name: "Coordinates", cell: row => <span className="whitespace-nowrap text-muted-foreground">{row.coordinates.length} {row.coordinates.length === 1 ? "point" : "points"}</span> },
      ]}
      actions={row => <EditActions label={`segment ${row.number}`}
        edit={trigger => editor.edit(trigger, row)} remove={trigger => editor.remove(trigger, row)} />}
    />
    {editor.modal}
    {importTrigger && <SegmentImportDialog scope={scope} trigger={importTrigger} onClose={() => setImportTrigger(null)} onImported={query.reload} />}
  </>;
}
