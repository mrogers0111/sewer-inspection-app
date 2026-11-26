import type { ProjectScope } from "@/models/ResourceScope";
import { SegmentService } from "@/services/SegmentService";
import { GeoJsonImportDialog } from "../imports/GeoJsonImportDialog";

export function SegmentImportDialog({ scope, ...props }: {
  scope: ProjectScope; trigger: HTMLElement | null; onClose: () => void; onImported: () => void;
}) {
  return <GeoJsonImportDialog {...props} kind="segments" importFeatures={input => SegmentService.importGeoJson(scope, input)} />;
}
