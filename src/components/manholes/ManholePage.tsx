import type { Manhole } from "@/models/Manhole";
import type { ProjectScope } from "@/models/ResourceScope";
import { useQuery } from "@/hooks/useQuery";
import { ManholeService } from "@/services/ManholeService";
import { useNavigation } from "@/lib/navigation";
import { useEntityEditor } from "../forms/useEntityEditor";
import { ManholeForm } from "./ManholeForm";
import { manholeDeletion } from "./ManholeList";
import { ManholeRecordList } from "../manhole-records/ManholeRecordList";
import { Detail } from "../shared/Detail";
import { EditActions } from "../lists";
import { BackLink, Busy, ErrorMessage, PageHeading, StatusBadge } from "../shared";
import { Card } from "../ui/primitives";
import { PropertiesDetails } from "../shared/PropertiesDetails";

export function ManholePage({ path, projectPath, scope, manholeId }: { path: string; projectPath: string; scope: ProjectScope; manholeId: string }) {
  const query = useQuery(path, signal => ManholeService.get(scope, manholeId, signal));
  const { go } = useNavigation();
  const parent = projectPath + "?tab=manholes";
  const editor = useEntityEditor<Manhole>({
    form: props => <ManholeForm {...props} scope={scope} />,
    remove: row => ManholeService.delete(scope, row.id),
    deleteTitle: () => "Delete manhole?", deleteDescription: manholeDeletion,
    onSaved: query.reload, onDeleted: () => go(parent),
  });
  const row = query.data;
  const recordScope = { ...scope, manholeId };
  return <>
    <BackLink href={parent}>Project manholes</BackLink>
    {query.loading && !row && <Card><Busy text="Loading manhole…" /></Card>}
    {query.error && <ErrorMessage message={query.error} retry={query.reload} />}
    {row && <>
      <PageHeading title={`Manhole ${row.number}`} actions={<>
        <StatusBadge value={row.inspectionStatusType} />
        <EditActions label="manhole" edit={trigger => editor.edit(trigger, row)} remove={trigger => editor.remove(trigger, row)} />
      </>} />
      <div className="grid gap-5">
        <Card className="p-4 sm:p-5">
          <h2 className="mb-4 font-semibold">Manhole details</h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Detail label="Latitude">{row.longitude ?? "—"}</Detail>
            <Detail label="Longitude">{row.lattitude ?? "—"}</Detail>
          </dl>
        </Card>
        <PropertiesDetails properties={row.properties} />
        <ManholeRecordList scope={recordScope} />
      </div>
    </>}
    {editor.modal}
  </>;
}
