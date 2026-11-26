import { useId, useState, type FormEvent } from "react";
import type { Project } from "@/models/Project";
import type { ProjectScope } from "@/models/ResourceScope";
import type { ProjectAssetClearResult } from "@/models/ProjectAssetClear";
import { ProjectService } from "@/services/ProjectService";
import { ApiError } from "@/lib/api";
import { ErrorMessage } from "../shared";
import { Button, Input, Modal } from "../ui/primitives";

export type ClearAssetKind = "segments" | "manholes";
export const clearDescription = {
  segments: "Permanently delete all segments in this project, their inspection records, and jetting history.",
  manholes: "Permanently delete all manholes in this project and their inspection records.",
};

export function ClearProjectAssetsDialog({ kind, project, scope, trigger, onClose, onCleared }: {
  kind: ClearAssetKind; project: Project; scope: ProjectScope; trigger: HTMLElement | null;
  onClose: () => void; onCleared: (result: ProjectAssetClearResult) => void;
}) {
  const id = useId();
  const [projectNumber, setProjectNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError>();
  const label = kind === "segments" ? "Clear Segments" : "Clear Manholes";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError(undefined);
    try {
      const clear = kind === "segments" ? ProjectService.clearSegments : ProjectService.clearManholes;
      // The backend verifies the typed number against the project's current number.
      const result = await clear(scope, scope.projectId, { projectNumber });
      onCleared(result); onClose();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause : new ApiError(0, "Could not clear the project assets."));
      setBusy(false);
    }
  }

  return <Modal title={`${label}?`} description={clearDescription[kind]} trigger={trigger} busy={busy} onClose={onClose}>
    <form onSubmit={submit} className="mt-5 grid gap-4">
      {error && <ErrorMessage message={error.message} />}
      <p className="break-words text-sm">Enter Project Number <strong>{project.number}</strong> to confirm.</p>
      <div className="grid gap-1.5">
        <label htmlFor={id} className="text-sm font-semibold">Project Number</label>
        <Input id={id} name="projectNumber" value={projectNumber} required autoFocus autoComplete="off" spellCheck={false} disabled={busy}
          onChange={event => setProjectNumber(event.target.value)} aria-invalid={!!error?.fields.projectNumber}
          aria-describedby={error?.fields.projectNumber ? id + "-error" : undefined} />
        {error?.fields.projectNumber && <span id={id + "-error"} className="text-sm text-destructive">{error.fields.projectNumber}</span>}
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="destructive" disabled={busy}>{busy ? "Clearing…" : label}</Button>
      </div>
    </form>
  </Modal>;
}
