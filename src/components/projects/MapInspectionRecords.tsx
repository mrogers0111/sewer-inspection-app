import { useState } from "react";
import { useQuery } from "@/hooks/useQuery";
import type { ProjectScope } from "@/models/ResourceScope";
import { directions } from "@/models/Direction";
import { ManholeRecordService } from "@/services/ManholeRecordService";
import { SegmentRecordService } from "@/services/SegmentRecordService";
import { ManholeRecordForm } from "../manhole-records/ManholeRecordForm";
import { SegmentRecordForm } from "../segment-records/SegmentRecordForm";
import { Busy, displayDate, ErrorMessage, StatusBadge } from "../shared";
import { Detail } from "../shared/Detail";
import { Button } from "../ui/primitives";
import type { MapSelection } from "./MapAssetPanel";

export function MapInspectionRecords({ selection, scope }: { selection: MapSelection; scope: ProjectScope }) {
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const manholeScope = { ...scope, manholeId: selection.id };
  const segmentScope = { ...scope, segmentId: selection.id };
  const query = useQuery(`map-records:${scope.organizationId}:${scope.projectId}:${selection.kind}:${selection.id}`, async signal =>
    selection.kind === "manholes"
      ? { kind: "manholes" as const, rows: await ManholeRecordService.list(manholeScope, signal) }
      : { kind: "segments" as const, rows: await SegmentRecordService.list(segmentScope, signal) });
  const records = query.data;
  const formProps = { trigger, onSaved: query.reload, onClose: () => setTrigger(null) };

  return <section aria-label="Inspection records" className="mt-5 border-t pt-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-semibold">Inspection records</h3>
      <Button type="button" variant="outline" size="sm" onClick={event => setTrigger(event.currentTarget)}>Add inspection</Button>
    </div>
    {query.loading && <Busy text="Loading inspection records…" />}
    {query.error && <ErrorMessage message={query.error} retry={query.reload} />}
    {records && !records.rows.length && !query.loading && <p className="mt-3 text-sm text-muted-foreground">No inspection records yet.</p>}
    <div className="mt-3 grid gap-2">
      {records?.rows.map(row => <details key={row.id} className="min-w-0 rounded-md border p-3">
        <summary className="cursor-pointer text-sm font-semibold">
          <time dateTime={row.dateTime}>{displayDate(row.dateTime)}</time>
          <span className="ml-2 text-primary">View record</span>
        </summary>
        <dl className="mt-3 grid gap-3 break-words text-sm">
          {"inspectionStatusType" in row
            ? <Detail label="Status"><StatusBadge value={row.inspectionStatusType} /></Detail>
            : <>
              <Detail label="Inspected length">{row.inspectedLength}</Detail>
              <Detail label="Direction">{directions[row.directionType] ?? "—"}</Detail>
            </>}
          <Detail label="Notes"><span className="whitespace-pre-wrap">{row.notes || "—"}</span></Detail>
        </dl>
      </details>)}
    </div>
    {trigger && (selection.kind === "manholes"
      ? <ManholeRecordForm {...formProps} scope={manholeScope} />
      : <SegmentRecordForm {...formProps} scope={segmentScope} />)}
  </section>;
}
