import type { Segment } from "@/models/Segment";
import type { ProjectScope } from "@/models/ResourceScope";
import { useQuery } from "@/hooks/useQuery";
import { SegmentService } from "@/services/SegmentService";
import { useNavigation } from "@/lib/navigation";
import { formatCoordinates } from "@/lib/coordinates";
import { useEntityEditor } from "../forms/useEntityEditor";
import { SegmentForm } from "./SegmentForm";
import { segmentDeletion } from "./SegmentList";
import { SegmentRecordList } from "../segment-records/SegmentRecordList";
import { JettingList } from "../jettings/JettingList";
import { Detail } from "../shared/Detail";
import { EditActions } from "../lists";
import { BackLink, Busy, ErrorMessage, PageHeading, StatusBadge } from "../shared";
import { Card } from "../ui/primitives";
import { PropertiesDetails } from "../shared/PropertiesDetails";

export function SegmentPage({ path, projectPath, scope, segmentId }: { path: string; projectPath: string; scope: ProjectScope; segmentId: string }) {
  const query = useQuery(path, signal => SegmentService.get(scope, segmentId, signal));
  const { go } = useNavigation();
  const parent = projectPath;
  const editor = useEntityEditor<Segment>({
    form: props => <SegmentForm {...props} scope={scope} />,
    remove: row => SegmentService.delete(scope, row.id),
    deleteTitle: () => "Delete segment?", deleteDescription: segmentDeletion,
    onSaved: query.reload, onDeleted: () => go(parent),
  });
  const row = query.data;
  const recordScope = { ...scope, segmentId };
  return <>
    <BackLink href={parent}>Project segments</BackLink>
    {query.loading && !row && <Card><Busy text="Loading segment…" /></Card>}
    {query.error && <ErrorMessage message={query.error} retry={query.reload} />}
    {row && <>
      <PageHeading title={`Segment ${row.number}`} actions={<>
        <StatusBadge value={row.inspectionStatusType} />
        <EditActions label="segment" edit={trigger => editor.edit(trigger, row)} remove={trigger => editor.remove(trigger, row)} />
      </>} />
      <div className="grid gap-5">
        <Card className="p-4 sm:p-5">
          <h2 className="mb-4 font-semibold">Segment details</h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Detail label="Length">{row.length}</Detail>
            <Detail label="Upstream manhole">{row.upstreamManhole || "—"}</Detail>
            <Detail label="Downstream manhole">{row.downstreamManhole || "—"}</Detail>
            <Detail label="Coordinates" className="sm:col-span-2">{formatCoordinates(row.coordinates) || "—"}</Detail>
            {row.notes && <Detail label="Notes" className="sm:col-span-2">{row.notes}</Detail>}
          </dl>
        </Card>
        <PropertiesDetails properties={row.properties} />
        <SegmentRecordList scope={recordScope} />
        <JettingList scope={recordScope} />
      </div>
    </>}
    {editor.modal}
  </>;
}
