import type { ReactNode } from "react";

export function Detail({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return <div className={className}>
    <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
    <dd className="mt-1 whitespace-pre-wrap break-words text-sm">{children}</dd>
  </div>;
}
