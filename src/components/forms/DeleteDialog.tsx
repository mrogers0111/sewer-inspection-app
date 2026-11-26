import { useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import { ErrorMessage } from "../shared";
import { Button, Modal } from "../ui/primitives";

export function DeleteDialog({ title, description, trigger, remove, onSaved, onClose }: {
  title: string; description: string; trigger: HTMLElement | null; remove: () => Promise<void>;
  onSaved: () => void; onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError>();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try { await remove(); onSaved(); onClose(); }
    catch (cause) {
      setError(cause instanceof ApiError ? cause : new ApiError(0, "Unable to complete this action."));
      setBusy(false);
    }
  }
  return <Modal title={title} description={description} trigger={trigger} busy={busy} onClose={onClose}>
    <form onSubmit={submit} className="mt-5 grid gap-4">
      {error && <ErrorMessage message={error.message} />}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" autoFocus disabled={busy} onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="destructive" disabled={busy}>{busy ? "Deleting…" : "Delete"}</Button>
      </div>
    </form>
  </Modal>;
}
