import { useId, useRef, useState, type FormEvent } from "react";
import type { GeoJsonFeature, GeoJsonImportInput, GeoJsonImportKind, GeoJsonImportResult } from "@/models/GeoJsonImport";
import { ApiError } from "@/lib/api";
import { identifierPreview, importPropertyNames, matchesImportExclusions, maxImportFileSize, readGeoJson, validateImportGeometry } from "@/lib/geojson";
import { ImportExclusions, type ExclusionDraft } from "./ImportExclusions";
import { ImportErrors } from "./ImportErrors";
import { ErrorMessage } from "../shared";
import { Button, Input, Modal, Select } from "../ui/primitives";

export function GeoJsonImportDialog({ kind, trigger, onClose, onImported, importFeatures }: {
  kind: GeoJsonImportKind; trigger: HTMLElement | null; onClose: () => void; onImported: () => void;
  importFeatures: (input: GeoJsonImportInput) => Promise<GeoJsonImportResult>;
}) {
  const prefix = useId();
  const revision = useRef(0);
  const [features, setFeatures] = useState<GeoJsonFeature[]>([]);
  const [fileName, setFileName] = useState("");
  const [identifierProperty, setIdentifierProperty] = useState("");
  const [lengthProperty, setLengthProperty] = useState("");
  const [upstreamManholeProperty, setUpstreamManholeProperty] = useState("");
  const [downstreamManholeProperty, setDownstreamManholeProperty] = useState("");
  const [propertyNames, setPropertyNames] = useState<string[]>([]);
  const [rules, setRules] = useState<ExclusionDraft[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError>();
  const [result, setResult] = useState<GeoJsonImportResult>();
  const names = importPropertyNames(features);
  const identifier = kind === "segments" ? "Segment.Number" : "Manhole.Number";
  const incompleteRules = rules.some(rule => !rule.propertyName || rule.value === undefined);
  const exclusions = rules.flatMap(rule => rule.propertyName && rule.value !== undefined ? [{ propertyName: rule.propertyName, value: rule.value }] : []);
  const eligible = features.filter(feature => !matchesImportExclusions(feature, exclusions));
  const excludedCount = features.length - eligible.length;

  async function readFile(file?: File) {
    const current = ++revision.current;
    setFeatures([]); setIdentifierProperty(""); setPropertyNames([]); setError(undefined); setFileName(file?.name ?? "");
    setRules([]);
    setLengthProperty("");
    setUpstreamManholeProperty(""); setDownstreamManholeProperty("");
    if (!file) return;
    setLoading(true);
    try {
      if (file.size > maxImportFileSize) throw new Error("Choose a file smaller than 10 MB.");
      const rows = readGeoJson(await file.text());
      if (current !== revision.current) return;
      setFeatures(rows);
      setIdentifierProperty(importPropertyNames(rows).find(name => name.toUpperCase() === "OBJECTID") ?? "");
    } catch (cause) {
      if (current === revision.current) setError(new ApiError(400, cause instanceof Error ? cause.message : "Could not read this file."));
    } finally { if (current === revision.current) setLoading(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !features.length || incompleteRules) return;
    setBusy(true); setError(undefined);
    try {
      validateImportGeometry(features, kind, exclusions);
      const summary = await importFeatures({ features, identifierProperty, propertyNames, exclusions,
        ...(kind === "segments" && lengthProperty ? { lengthProperty } : {}),
        ...(kind === "segments" && upstreamManholeProperty ? { upstreamManholeProperty } : {}),
        ...(kind === "segments" && downstreamManholeProperty ? { downstreamManholeProperty } : {}) });
      setResult(summary);
      onImported();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause : new ApiError(400, cause instanceof Error ? cause.message : "Could not import the file."));
      if (cause instanceof ApiError && cause.status === 503) onImported();
    } finally { setBusy(false); }
  }

  return <Modal title={`Import ${kind}`} description={`Choose a GeoJSON file, optionally map ${identifier}, and select the attributes to keep.`}
    trigger={trigger} onClose={onClose} busy={busy || loading}>
    {result ? <div className="mt-5 grid gap-4">
      <p role="status">Imported {result.importedCount} of {result.totalCount} {kind}. Excluded {result.excludedCount} by filter. Skipped {result.skippedCount} duplicate numbers.</p>
      <Button type="button" onClick={onClose}>Done</Button>
    </div> : <form onSubmit={submit} className="mt-5 grid gap-4">
      {error && <>
        <ErrorMessage message={error.message} />
        <ImportErrors fields={error.fields} features={features} />
      </>}
      <div className="grid gap-1.5">
        <label htmlFor={prefix + "file"} className="text-sm font-semibold">JSON / GeoJSON file</label>
        <Input id={prefix + "file"} type="file" accept=".json,.geojson,application/json,application/geo+json" disabled={busy || loading}
          onChange={event => void readFile(event.target.files?.[0])} />
        <p className="text-xs text-muted-foreground">Up to 10 MB and 10,000 features. Duplicate non-empty numbers are skipped. Blank numbers are imported as separate records.</p>
      </div>
      {loading && <p role="status" className="text-sm">Reading file…</p>}
      {!!features.length && <>
        <p className="break-words text-sm text-muted-foreground">{fileName}: {features.length} features</p>
        <ImportExclusions features={features} rules={rules} onChange={setRules} disabled={busy} />
        <p role="status" className="text-sm">{excludedCount} excluded; {eligible.length} remaining for import.</p>
        <div className="grid gap-1.5">
          <label htmlFor={prefix + "identifier"} className="text-sm font-semibold">Property to use as {identifier} (optional)</label>
          <Select id={prefix + "identifier"} value={identifierProperty} disabled={busy}
            onChange={event => setIdentifierProperty(event.target.value)}>
            <option value="">Not mapped (leave Number blank)</option>
            {names.map(name => <option key={name} value={name}>{name}</option>)}
          </Select>
        </div>
        <p className="text-xs text-muted-foreground">Missing, null, or empty numbers stay blank and can be filled in later on the form. Reimporting records without numbers adds them again.</p>
        {kind === "segments" && <div className="grid gap-1.5">
          <label htmlFor={prefix + "length"} className="text-sm font-semibold">Property to use as Segment.Length (optional)</label>
          <Select id={prefix + "length"} value={lengthProperty} disabled={busy} onChange={event => setLengthProperty(event.target.value)}>
            <option value="">Not mapped (0.00)</option>
            {names.map(name => <option key={name} value={name}>{name}</option>)}
          </Select>
          <p className="text-xs text-muted-foreground">Numeric values are rounded to two decimal places. When mapped, each included feature must have a non-negative numeric value.</p>
        </div>}
        {kind === "segments" && <>
          <div className="grid gap-1.5">
            <label htmlFor={prefix + "upstream"} className="text-sm font-semibold">Property to use as UpstreamManhole (optional)</label>
            <Select id={prefix + "upstream"} value={upstreamManholeProperty} disabled={busy} onChange={event => setUpstreamManholeProperty(event.target.value)}>
              <option value="">Not mapped</option>
              {names.map(name => <option key={name} value={name}>{name}</option>)}
            </Select>
          </div>
          <div className="grid gap-1.5">
            <label htmlFor={prefix + "downstream"} className="text-sm font-semibold">Property to use as DownstreamManhole (optional)</label>
            <Select id={prefix + "downstream"} value={downstreamManholeProperty} disabled={busy} onChange={event => setDownstreamManholeProperty(event.target.value)}>
              <option value="">Not mapped</option>
              {names.map(name => <option key={name} value={name}>{name}</option>)}
            </Select>
          </div>
          <p className="text-xs text-muted-foreground">Manhole numbers can be text or numeric values. Unmapped, missing, or null values stay blank. No matching manhole record is required.</p>
        </>}
        <fieldset disabled={busy} className="grid gap-2">
          <legend className="mb-2 text-sm font-semibold">Properties to keep ({propertyNames.length} selected)</legend>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => setPropertyNames(names)}>Select all</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setPropertyNames([])}>Clear</Button>
          </div>
          <div className="grid max-h-44 gap-2 overflow-auto rounded-md border p-3">
            {names.map(name => <label key={name} className="flex items-start gap-2 break-all text-sm">
              <input type="checkbox" className="mt-1" checked={propertyNames.includes(name)} onChange={event =>
                setPropertyNames(previous => event.target.checked ? [...previous, name] : previous.filter(value => value !== name))} />
              {name}
            </label>)}
          </div>
          <p className="text-xs text-muted-foreground">Only checked attributes are stored in Properties. Values are saved as text; missing attributes are omitted.</p>
        </fieldset>
        {identifierProperty && <div className="rounded-md bg-muted p-3 text-sm">
          <p className="font-semibold">Identifier preview (first {Math.min(eligible.length, 5)} remaining)</p>
          <ol className="mt-1 list-decimal pl-5">{eligible.slice(0, 5).map((feature, index) => <li key={index} className="break-words">{identifierPreview(feature, identifierProperty)}</li>)}</ol>
        </div>}
        <p className="text-xs text-muted-foreground">{kind === "manholes"
          ? "Point coordinates[0] → Lattitude; coordinates[1] → Longitude. Imported manholes start unattempted with no inspection date."
          : "LineString coordinates are preserved, including altitude. The selected identifier becomes Segment.Number."}</p>
      </>}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" disabled={busy || loading} onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={busy || loading || !features.length || incompleteRules}>{busy ? "Importing…" : `Import ${features.length ? eligible.length : ""} ${kind}`}</Button>
      </div>
    </form>}
  </Modal>;
}
