import { useState } from "react";
import type { Project } from "@/models/Project";
import type { ProjectScope } from "@/models/ResourceScope";
import { Button, Card } from "../ui/primitives";
import { clearDescription, ClearProjectAssetsDialog, type ClearAssetKind } from "./ClearProjectAssetsDialog";

export function ProjectSettings({ project, scope }: { project: Project; scope: ProjectScope }) {
  const [action, setAction] = useState<{ kind: ClearAssetKind; trigger: HTMLElement }>();
  const [message, setMessage] = useState("");
  return <div className="grid gap-5">
    <h2 className="text-xl font-semibold">Project settings</h2>
    {message && <p role="status" className="rounded-md border bg-accent p-3 text-sm">{message}</p>}
    {(["segments", "manholes"] as const).map(kind => <Card key={kind} className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
      <div className="max-w-xl">
        <h3 className="font-semibold">{kind === "segments" ? "Segments" : "Manholes"}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{clearDescription[kind]}</p>
      </div>
      <Button type="button" variant="destructive" onClick={event => { setMessage(""); setAction({ kind, trigger: event.currentTarget }); }}>
        {kind === "segments" ? "Clear Segments" : "Clear Manholes"}
      </Button>
    </Card>)}
    {action && <ClearProjectAssetsDialog kind={action.kind} project={project} scope={scope} trigger={action.trigger}
      onClose={() => setAction(undefined)} onCleared={result => setMessage(`Cleared ${result.clearedCount} ${action.kind} and their associated history.`)} />}
  </div>;
}
