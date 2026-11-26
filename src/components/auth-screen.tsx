import { LockKeyhole } from "lucide-react";
import { useState } from "react";
import type { User } from "@/models/User";
import { Brand } from "./shared";
import { UserLoginForm } from "./users/UserLoginForm";
import { UserRegisterForm } from "./users/UserRegisterForm";

export function AuthScreen({ expired, onLogin }: { expired: boolean; onLogin: (user: User) => void }) {
  const [registering, setRegistering] = useState(false);
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  function busyChanged(value: boolean) { setBusy(value); if (value) setNotice(""); }

  return <main className="grid min-h-dvh lg:grid-cols-[minmax(23rem,0.85fr)_1fr]">
    <aside className="auth-aside relative isolate flex min-h-28 flex-col justify-between overflow-hidden bg-[#12352c] px-6 py-6 text-white sm:px-10 lg:min-h-dvh lg:px-14 lg:py-12">
      <Brand />
      <div className="auth-pattern pointer-events-none absolute inset-0 -z-10 hidden lg:block" aria-hidden />
      <div className="hidden lg:block">
        <p className="max-w-md text-4xl font-semibold leading-[1.1] tracking-tight xl:text-5xl">Sewer inspection workspace</p>
        <p className="mt-4 max-w-sm text-base leading-relaxed text-[#c2d9cf]">Manage projects and track segment and manhole inspections.</p>
      </div>
    </aside>
    <div className="grid place-items-center px-6 py-10 sm:px-12">
      <div className="w-full max-w-[25rem]">
        <div className="mb-6 grid size-12 place-items-center rounded-xl border bg-card text-primary shadow-xs"><LockKeyhole size={21} aria-hidden /></div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{registering ? "Create an account" : "Sign in"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{registering ? "Create your account and a new organization." : "Sign in to your inspection workspace."}</p>
        {expired && !registering && !notice && <p role="status" className="mt-5 rounded-md border bg-accent p-3 text-sm">Your session expired. Sign in to return to your workspace.</p>}
        {notice && <p role="status" className="mt-5 rounded-md border bg-accent p-3 text-sm">{notice}</p>}
        {registering ? <UserRegisterForm email={email} onEmailChange={setEmail} onBusyChange={busyChanged}
          onRegistered={() => { setRegistering(false); setNotice("Account created. Sign in to open your workspace."); }} />
          : <UserLoginForm email={email} onEmailChange={setEmail} onBusyChange={busyChanged} onLogin={onLogin} />}
        <p className="mt-5 text-center text-sm text-muted-foreground">
          {registering ? "Already have an account? " : "Need an account? "}
          <button type="button" className="font-semibold text-primary underline-offset-4 hover:underline" disabled={busy}
            onClick={() => { setRegistering(!registering); setNotice(""); }}>
            {registering ? "Sign in" : "Register"}
          </button>
        </p>
      </div>
    </div>
  </main>;
}
