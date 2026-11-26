import { useId, useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import { CoordinatesEditor } from "./CoordinatesEditor";
import { ErrorMessage } from "../shared";
import { Button, Input, Modal, Select, Textarea } from "../ui/primitives";

export type FormField = {
  key: string; label: string; required?: boolean; max?: number;
  type?: "date" | "decimal" | "notes" | "coordinates" | "location";
  options?: readonly string[]; placeholder?: string;
};

export type EntityFormProps<T> = {
  initial?: T; trigger: HTMLElement | null; onSaved: () => void; onClose: () => void; inline?: boolean;
};

export const text = (form: FormData, key: string) => String(form.get(key) ?? "");
export const numeric = (form: FormData, key: string) => Number(form.get(key));

function localNow() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 19);
}

export function EntityForm({ title, fields, initial, trigger, onSaved, onClose, save, inline = false }: {
  title: string; fields: FormField[]; initial?: Record<string, unknown>;
  trigger: HTMLElement | null; onSaved: () => void; onClose: () => void;
  save: (form: FormData) => Promise<unknown>;
  inline?: boolean;
}) {
  const prefix = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(undefined);
    try {
      await save(form);
      onSaved();
      onClose();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause : new ApiError(0, "Unable to complete this action."));
      setBusy(false);
    }
  }

  const form = <form aria-label={title} onSubmit={submit} className="mt-5 grid gap-4">
      {error && <ErrorMessage message={error.message} />}
      {fields.map(field => {
        const id = prefix + field.key;
        const errorMessage = error?.fields[field.key];
        const current = initial?.[field.key];
        if (field.type === "coordinates" || field.type === "location") return <CoordinatesEditor key={field.key}
          id={id} name={field.key} label={field.label} initial={(current as number[][] | undefined) ?? []}
          single={field.type === "location"} disabled={busy} error={errorMessage} />;
        const value = String(current ?? (field.options ? 0 : field.type === "date" && field.required ? localNow() : ""));
        const props = {
          id, name: field.key, defaultValue: value, disabled: busy, required: field.required,
          "aria-invalid": !!errorMessage, "aria-describedby": errorMessage ? id + "-error" : undefined,
        };
        return <div key={field.key} className="grid gap-1.5">
          <label htmlFor={id} className="text-sm font-semibold">{field.label}{field.required && <span aria-hidden> *</span>}</label>
          {field.options ? <Select {...props}>{field.options.map((label, index) => <option key={label} value={index}>{label}</option>)}</Select>
            : field.type === "notes" ? <Textarea {...props} placeholder={field.placeholder} />
            : <Input {...props} type={field.type === "date" ? "datetime-local" : "text"}
                step={field.type === "date" ? 1 : undefined} inputMode={field.type === "decimal" ? "decimal" : undefined}
                maxLength={field.max} placeholder={field.placeholder} />}
          {errorMessage && <span id={id + "-error"} className="text-sm text-destructive">{errorMessage}</span>}
        </div>;
      })}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
      </div>
    </form>;
  return inline ? form : <Modal title={title} description="Fields marked with an asterisk are required." onClose={onClose} busy={busy} trigger={trigger}>
    {form}
  </Modal>;
}
