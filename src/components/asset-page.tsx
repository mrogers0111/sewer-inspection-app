import type { ProjectScope } from "@/models/ResourceScope";
import { SegmentPage } from "./segments/SegmentPage";
import { ManholePage } from "./manholes/ManholePage";

export function AssetPage({ path, projectPath, kind, scope, assetId }: {
  path: string; projectPath: string; kind: "segments" | "manholes"; scope: ProjectScope; assetId: string;
}) {
  return kind === "segments"
    ? <SegmentPage path={path} projectPath={projectPath} scope={scope} segmentId={assetId} />
    : <ManholePage path={path} projectPath={projectPath} scope={scope} manholeId={assetId} />;
}
