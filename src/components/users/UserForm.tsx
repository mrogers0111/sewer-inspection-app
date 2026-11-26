import { ArrowRight } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import { ErrorMessage } from "../shared";
import { Button, Input } from "../ui/primitives";

export type UserFormProps = {
  email: string; onEmailChange: (email: string) => void; onBusyChange: (busy: boolean) => void;
};

export function UserForm({ email, onEmailChange, onBusyChange, registering = false, save }: UserFormProps & {
  registering?: boolean; save: (form: FormData) => Promise<void>;
}) {
  const prefix = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError>();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    onBusyChange(true);
    setError(undefined);
    try { await save(form); }
    catch (cause) { setError(cause instanceof ApiError ? cause : new ApiError(0, "Unable to complete this action.")); }
    finally { setBusy(false); onBusyChange(false); }
  }
  const fields = [
    { name: "email", label: "Email", type: "email", autoComplete: "username" },
    { name: "password", label: "Password", type: "password", autoComplete: registering ? "new-password" : "current-password" },
    ...(registering ? [{ name: "confirmPassword", label: "Confirm password", type: "password", autoComplete: "new-password" }] : []),
  ];
  return <form className="mt-6 grid gap-4" onSubmit={submit}>
    {error && <ErrorMessage message={error.message} />}
    {fields.map(field => {
      const id = prefix + field.name;
      const message = error?.fields[field.name];
      return <div key={field.name} className="grid gap-1.5">
        <label htmlFor={id} className="text-sm font-semibold">{field.label}</label>
        <Input id={id} name={field.name} type={field.type} autoComplete={field.autoComplete} disabled={busy}
          value={field.name === "email" ? email : undefined}
          onChange={field.name === "email" ? event => onEmailChange(event.target.value) : undefined}
          minLength={field.name === "password" && registering ? 8 : undefined}
          required aria-invalid={!!message} aria-describedby={message ? id + "-error" : undefined} />
        {message && <span id={id + "-error"} className="text-sm text-destructive">{message}</span>}
      </div>;
    })}
    <Button type="submit" className="mt-1 h-11 w-full" disabled={busy}>{busy ? "Please wait…" : registering ? "Create account" : "Sign in"}<ArrowRight aria-hidden /></Button>
  </form>;
}
