import { useState } from "react";
import { useQuery } from "@/hooks/useQuery";
import type { MapSelection } from "@/hooks/ProjectMapState";
import type { ProjectScope } from "@/models/ResourceScope";
import { ManholeService } from "@/services/ManholeService";
import { SegmentService } from "@/services/SegmentService";
import { formatCoordinates } from "@/lib/coordinates";
import { ManholeForm } from "../manholes/ManholeForm";
import { SegmentForm } from "../segments/SegmentForm";
import { Busy, ErrorMessage, StatusBadge } from "../shared";
import { Detail } from "../shared/Detail";
import { PropertiesDetails } from "../shared/PropertiesDetails";
import { Button } from "../ui/primitives";
import { MapInspectionRecords } from "./MapInspectionRecords";

export type { MapSelection } from "@/hooks/ProjectMapState";

export function MapAssetPanel({ selection, scope, projectPath, onSaved, onClose, fullScreen = false }: {
  selection: MapSelection; scope: ProjectScope; projectPath: string; onSaved: () => void; onClose: () => void; fullScreen?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const path = `${projectPath}/${selection.kind}/${encodeURIComponent(selection.id)}`;
  const query = useQuery(path, async signal => selection.kind === "manholes"
    ? { kind: "manholes" as const, row: await ManholeService.get(scope, selection.id, signal) }
    : { kind: "segments" as const, row: await SegmentService.get(scope, selection.id, signal) });
  const asset = query.data;
  function saved() { query.reload(); onSaved(); }

  return <aside aria-label="Map asset details" className={`min-w-0 border-t p-4 lg:border-l lg:border-t-0 ${fullScreen ? "min-h-0 overflow-y-auto" : "lg:max-h-[60vh] lg:overflow-y-auto"}`}>
    <div className="flex items-start justify-between gap-3">
      <h3 className="break-words text-lg font-semibold" aria-live="polite">
        {selection.kind === "manholes" ? "Manhole" : "Segment"} {asset?.row.number || "details"}
      </h3>
      {!editing && <Button type="button" variant="ghost" size="sm" onClick={onClose}>Close</Button>}
    </div>
    {query.loading && <Busy text="Loading asset details…" />}
    {query.error && <ErrorMessage message={query.error} retry={query.reload} />}
    {asset && <>
      <div className="mt-3"><StatusBadge value={asset.row.inspectionStatusType} /></div>
      {editing ? asset.kind === "manholes"
        ? <ManholeForm inline scope={scope} initial={asset.row} trigger={null} onSaved={saved} onClose={() => setEditing(false)} />
        : <SegmentForm inline scope={scope} initial={asset.row} trigger={null} onSaved={saved} onClose={() => setEditing(false)} />
        : <>
          <div className="my-4 flex flex-wrap items-center gap-3">
            <Button type="button" size="sm" disabled={query.loading || !!query.error} onClick={() => setEditing(true)}>Edit {asset.kind === "manholes" ? "manhole" : "segment"}</Button>
            <a href={path} target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline">Open full details in new tab</a>
          </div>
          <dl className="grid gap-4 break-words text-sm">
            {asset.kind === "manholes" ? <>
              <Detail label="Latitude">{asset.row.longitude ?? "—"}</Detail>
              <Detail label="Longitude">{asset.row.lattitude ?? "—"}</Detail>
            </> : <>
              <Detail label="Length">{asset.row.length}</Detail>
              <Detail label="Upstream manhole">{asset.row.upstreamManhole || "—"}</Detail>
              <Detail label="Downstream manhole">{asset.row.downstreamManhole || "—"}</Detail>
              <Detail label="Coordinates"><span className="whitespace-pre-line">{formatCoordinates(asset.row.coordinates) || "—"}</span></Detail>
              <Detail label="Notes"><span className="whitespace-pre-wrap">{asset.row.notes || "—"}</span></Detail>
            </>}
          </dl>
          <div className="mt-4"><PropertiesDetails properties={asset.row.properties} /></div>
          <MapInspectionRecords selection={selection} scope={scope} />
        </>}
    </>}
  </aside>;
}
