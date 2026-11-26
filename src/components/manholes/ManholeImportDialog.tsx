import type { ProjectScope } from "@/models/ResourceScope";
import { ManholeService } from "@/services/ManholeService";
import { GeoJsonImportDialog } from "../imports/GeoJsonImportDialog";

export function ManholeImportDialog({ scope, ...props }: {
  scope: ProjectScope; trigger: HTMLElement | null; onClose: () => void; onImported: () => void;
}) {
  return <GeoJsonImportDialog {...props} kind="manholes" importFeatures={input => ManholeService.importGeoJson(scope, input)} />;
}
