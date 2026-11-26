import { useEffect, useRef, useState } from "react";
import { Maximize2 } from "lucide-react";
import { useQuery } from "@/hooks/useQuery";
import { useProjectMapState } from "@/hooks/ProjectMapState";
import { manholeMapPoint, segmentMapPoints } from "@/lib/mapCoordinates";
import { Link } from "@/lib/navigation";
import type { ProjectScope } from "@/models/ResourceScope";
import { inspectionStatusColor, statuses } from "@/models/InspectionStatus";
import { SegmentService } from "@/services/SegmentService";
import { ManholeService } from "@/services/ManholeService";
import { Busy, ErrorMessage } from "../shared";
import { Button, Card } from "../ui/primitives";
import { MapAssetPanel, type MapSelection } from "./MapAssetPanel";
import type { Path } from "leaflet";
import "leaflet/dist/leaflet.css";

export function ProjectMap({ scope, projectPath, fullScreen = false }: { scope: ProjectScope; projectPath: string; fullScreen?: boolean }) {
  const savedState = useProjectMapState(projectPath);
  const container = useRef<HTMLDivElement>(null);
  const fit = useRef<() => void>(() => {});
  const layers = useRef<{ kind: MapSelection["kind"]; id: string; status: number; layer: Path }[]>([]);
  const [selection, setSelection] = useState<MapSelection | null>(() => savedState.selection);
  function selectAsset(next: MapSelection | null) {
    savedState.selection = next;
    setSelection(next);
  }
  const [mapError, setMapError] = useState("");
  const [tileError, setTileError] = useState(false);
  const query = useQuery(`${projectPath}/map`, async signal => {
    const [segments, manholes] = await Promise.all([SegmentService.list(scope, signal), ManholeService.list(scope, signal)]);
    return { segments, manholes };
  });
  const data = query.data;
  const lines = data?.segments.flatMap(row => {
    const points = segmentMapPoints(row.coordinates);
    return points ? [{ row, points }] : [];
  }) ?? [];
  const circles = data?.manholes.flatMap(row => {
    const point = manholeMapPoint(row);
    return point ? [{ row, point }] : [];
  }) ?? [];
  const skipped = data ? data.segments.length + data.manholes.length - lines.length - circles.length : 0;

  useEffect(() => {
    if (!data || !container.current) return;
    let disposed = false;
    let cleanup = () => {};
    setMapError(""); setTileError(false);
    // Leaflet accesses the DOM; load it only when the map tab is mounted.
    void import("leaflet").then(L => {
      if (disposed || !container.current) return;
      const map = new L.LeafletMap(container.current, { renderer: new L.Canvas() }).setView(savedState.view?.center ?? [0, 0], savedState.view?.zoom ?? 2);
      function rememberView() {
        const center = map.getCenter();
        savedState.view = { center: [center.lat, center.lng], zoom: map.getZoom() };
      }
      map.on("moveend", rememberView);
      cleanup = () => {
        rememberView();
        fit.current = () => {}; layers.current = []; map.remove();
      };
      new L.TileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).on("tileerror", () => { if (!disposed) setTileError(true); }).addTo(map);
      const bounds = new L.LatLngBounds([]);
      function popup(kind: "segments" | "manholes", id: string, number: string) {
        const link = document.createElement("a");
        link.textContent = `${kind === "segments" ? "Segment" : "Manhole"} ${number || "(number not assigned)"} — Open details`;
        link.href = `${projectPath}/${kind}/${encodeURIComponent(id)}`;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        return link;
      }
      for (const { row, points } of lines) {
        const layer = new L.Polyline(points, { color: inspectionStatusColor(row.inspectionStatusType), weight: 4 })
          .bindPopup(popup("segments", row.id, row.number))
          .on("click", () => selectAsset({ kind: "segments", id: row.id })).addTo(map);
        layers.current.push({ kind: "segments", id: row.id, status: row.inspectionStatusType, layer });
        for (const point of points) bounds.extend(point);
      }
      for (const { row, point } of circles) {
        const color = inspectionStatusColor(row.inspectionStatusType);
        const layer = new L.CircleMarker(point, { radius: 6, color, weight: 2, fillColor: color, fillOpacity: 0.85 })
          .bindPopup(popup("manholes", row.id, row.number))
          .on("click", () => selectAsset({ kind: "manholes", id: row.id })).addTo(map);
        layers.current.push({ kind: "manholes", id: row.id, status: row.inspectionStatusType, layer });
        bounds.extend(point);
      }
      // Leaflet 2 resizes (and clears) Canvas after its moveend redraw. Register
      // after the layers so resizing finishes before we redraw the asset canvas.
      // Leaflet's own ResizeObserver handles changes to the map container.
      map.on("resize", () => map.fire("moveend"));
      fit.current = () => { if (bounds.isValid()) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 18 }); };
      highlightSelection();
      if (!savedState.view) fit.current();
    }).catch(() => {
      cleanup();
      if (!disposed) setMapError("Could not display the map. Reload the map to try again.");
    });
    return () => { disposed = true; cleanup(); };
  }, [data, projectPath, savedState]);

  // Apply selection after asynchronous Leaflet setup as well as after each click.
  const selectionRef = useRef(selection);
  selectionRef.current = selection;
  function highlightSelection() {
    for (const { kind, id, status, layer } of layers.current) {
      const selected = selectionRef.current?.kind === kind && selectionRef.current.id === id;
      layer.setStyle({ color: inspectionStatusColor(status), fillColor: inspectionStatusColor(status),
        weight: selected ? 6 : kind === "segments" ? 4 : 2 });
      if (selected) layer.bringToFront();
    }
  }
  useEffect(highlightSelection, [selection]);

  return <Card className={fullScreen ? "flex min-h-0 flex-1 flex-col overflow-hidden rounded-none border-0 shadow-none" : "overflow-hidden"}>
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b p-4">
      <div>
        <h2 className="font-semibold">Project map</h2>
        <p className="mt-1 flex flex-wrap gap-4 text-sm text-muted-foreground">
          <span><span aria-hidden className="mr-2 inline-block h-1 w-5 bg-current align-middle" />{lines.length} segments</span>
          <span><span aria-hidden className="mr-2 inline-block size-3 rounded-full border-2 border-current bg-current align-middle" />{circles.length} manholes</span>
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {!fullScreen && <Button asChild variant="outline" size="sm"><Link href={`${projectPath}/map`}><Maximize2 aria-hidden />Full screen</Link></Button>}
        <Button type="button" variant="outline" size="sm" disabled={!lines.length && !circles.length} onClick={() => fit.current()}>Fit to assets</Button>
        <Button type="button" variant="outline" size="sm" disabled={query.loading} onClick={query.reload}>Reload map</Button>
      </div>
    </div>
    <ul aria-label="Inspection status colors" className="flex shrink-0 flex-wrap gap-x-5 gap-y-2 border-b px-4 py-3 text-sm">
      {statuses.map((status, index) => <li key={status} className="flex items-center gap-2">
        <span aria-hidden className="inline-block size-3 rounded-full" style={{ backgroundColor: inspectionStatusColor(index) }} />
        {status}
      </li>)}
    </ul>
    {query.loading && <Busy text="Loading map assets…" />}
    {query.error && <ErrorMessage message={query.error} retry={query.reload} />}
    {mapError && <ErrorMessage message={mapError} retry={query.reload} />}
    {tileError && <p role="status" className="px-4 py-2 text-sm">Background map tiles could not load. Project assets are still shown. Check your connection and reload the map.</p>}
    {!!skipped && <p role="status" className="px-4 py-2 text-sm">{skipped} record(s) have missing or invalid coordinates and cannot be shown.</p>}
    {data && !lines.length && !circles.length && <p className="px-4 py-3 text-sm text-muted-foreground">No assets with valid coordinates to display. Import segments or manholes to see them on the map.</p>}
    <p className="shrink-0 border-t px-4 py-2 text-sm text-muted-foreground">Click a segment or manhole on the map to view and edit its details. The selected asset has a thicker outline.</p>
    <div className={`grid ${fullScreen ? `min-h-0 flex-1 overflow-hidden ${selection ? "grid-rows-[minmax(8rem,1fr)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]" : "grid-rows-[minmax(0,1fr)]"}` : ""} ${selection ? "lg:grid-cols-[minmax(0,1fr)_24rem]" : ""}`}>
      <div ref={container} role="region" aria-label="Project segments and manholes map" className={`relative isolate z-0 w-full bg-muted ${fullScreen ? "h-full min-h-0" : "h-[60vh] min-h-80"}`} />
      {selection && <MapAssetPanel key={`${projectPath}/${selection.kind}/${selection.id}`} selection={selection}
        scope={scope} projectPath={projectPath} fullScreen={fullScreen} onSaved={query.reload} onClose={() => selectAsset(null)} />}
    </div>
  </Card>;
}
