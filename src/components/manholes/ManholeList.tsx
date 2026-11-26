import { CircleDot, Upload } from "lucide-react";
import { useState } from "react";
import type { Manhole } from "@/models/Manhole";
import type { ProjectScope } from "@/models/ResourceScope";
import { useQuery } from "@/hooks/useQuery";
import { ManholeService } from "@/services/ManholeService";
import { useEntityEditor } from "../forms/useEntityEditor";
import { ManholeForm } from "./ManholeForm";
import { EditActions, ListPanel, RowLink } from "../lists";
import { StatusBadge } from "../shared";
import { Button } from "../ui/primitives";
import { ManholeImportDialog } from "./ManholeImportDialog";
import { statuses } from "@/models/InspectionStatus";

export const manholeDeletion = "This permanently deletes the manhole and its inspection records.";

export function ManholeList({ scope, projectPath }: { scope: ProjectScope; projectPath: string }) {
  const [importTrigger, setImportTrigger] = useState<HTMLElement | null>(null);
  const base = `${projectPath}/manholes`;
  const query = useQuery(base, signal => ManholeService.list(scope, signal));
  const editor = useEntityEditor<Manhole>({
    form: props => <ManholeForm {...props} scope={scope} />,
    remove: row => ManholeService.delete(scope, row.id),
    deleteTitle: () => "Delete manhole?", deleteDescription: manholeDeletion, onSaved: query.reload,
  });
  return <>
    <ListPanel key={base} title="Manholes" icon={CircleDot} query={query} pageSize={20}
      search={{ placeholder: "Number, status, or imported properties",
        getText: row => [row.number, statuses[row.inspectionStatusType], ...Object.entries(row.properties ?? {}).flat()].join(" ") }}
      headerActions={<Button type="button" variant="outline" onClick={event => setImportTrigger(event.currentTarget)}><Upload aria-hidden />Import manholes</Button>}
      add={{ label: "Add manhole", click: trigger => editor.edit(trigger) }}
      columns={[
        { name: "Manhole number", cell: row => <RowLink href={`${base}/${row.id}`}>{row.number}</RowLink> },
        { name: "Status", cell: row => <StatusBadge value={row.inspectionStatusType} /> },
      ]}
      actions={row => <EditActions label={`manhole ${row.number}`}
        edit={trigger => editor.edit(trigger, row)} remove={trigger => editor.remove(trigger, row)} />}
    />
    {editor.modal}
    {importTrigger && <ManholeImportDialog scope={scope} trigger={importTrigger} onClose={() => setImportTrigger(null)} onImported={query.reload} />}
  </>;
}
