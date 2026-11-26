export function Notes({ value }: { value: string }) {
  return <span className="block min-w-24 max-w-sm whitespace-pre-wrap break-words text-muted-foreground">{value || "—"}</span>;
}
