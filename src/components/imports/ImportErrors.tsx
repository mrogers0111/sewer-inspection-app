import type { GeoJsonFeature } from "@/models/GeoJsonImport";

export function ImportErrors({ fields, features }: {
  fields: Record<string, string>;
  features: GeoJsonFeature[];
}) {
  if (!Object.keys(fields).length) return null;

  const labels: Record<string, string> = {
    importProgress: "Import progress",
    databaseError: "Database error",
    writeConcern: "Write confirmation",
    additionalErrors: "Additional errors",
  };

  return <ul className="grid max-h-96 gap-3 overflow-auto text-sm">
    {Object.entries(fields).map(([key, message]) => {
      // API indices refer to the original file, including excluded features.
      const match = /^features\[(\d+)\]$/.exec(key);
      const feature = match ? features[Number(match[1])] : undefined;
      return <li key={key} className="min-w-0">
        <p className="break-words text-destructive">{labels[key] && <strong>{labels[key]}: </strong>}{message}</p>
        {feature && <details open className="mt-1 rounded-md border bg-muted p-2">
          <summary className="cursor-pointer font-semibold">Source record (Feature {Number(match![1]) + 1})</summary>
          <pre tabIndex={0} aria-label={`Source record for Feature ${Number(match![1]) + 1}`}
            className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap break-all text-xs">{JSON.stringify(feature, null, 2)}</pre>
        </details>}
      </li>;
    })}
  </ul>;
}
