import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { coordinateError, parseCoordinates } from "@/lib/coordinates";
import { Button, Input, Textarea } from "../ui/primitives";

export function CoordinatesEditor({ id, name, label, initial = [], single = false, disabled, error }: {
  id: string; name: string; label: string; initial?: number[][]; single?: boolean; disabled: boolean; error?: string;
}) {
  const nextId = useRef(initial.length + 1);
  const [points, setPoints] = useState(() => (initial.length ? initial : single ? [["", ""]] : [])
    .map((point, index) => ({ id: index, values: point.map(String) })));
  const [paste, setPaste] = useState("");
  const [pasteError, setPasteError] = useState("");
  const serialized = single && points.every(point => point.values.every(value => !value.trim())) ? ""
    : points.map(({ values }) => values.slice(0, 2).join(", ") + (values[2]?.trim() ? `, ${values[2]}` : "")).join("\n");

  function change(pointId: number, axis: number, value: string) {
    setPoints(current => current.map(point => point.id === pointId
      ? { ...point, values: [point.values[0] ?? "", point.values[1] ?? "", point.values[2] ?? ""].map((old, index) => index === axis ? value : old) }
      : point));
  }
  function move(index: number, offset: number) {
    setPoints(current => {
      const result = [...current];
      [result[index], result[index + offset]] = [result[index + offset]!, result[index]!];
      return result;
    });
  }
  function applyPaste() {
    const parsed = parseCoordinates(paste);
    if (!parsed || (single && (parsed.length !== 1 || parsed[0]!.length !== 2))) {
      setPasteError(single ? "Paste one longitude, latitude pair." : coordinateError);
      return;
    }
    setPoints(parsed.map(point => ({ id: nextId.current++, values: point.map(String) })));
    setPasteError("");
    setPaste("");
  }

  return <fieldset id={id} disabled={disabled} aria-invalid={!!error} aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
    className="grid min-w-0 gap-3 rounded-lg border p-3">
    <legend className="px-1 text-sm font-semibold">{label}</legend>
    <p id={`${id}-hint`} className="text-xs text-muted-foreground">
      Decimal degrees: latitude −90 to 90, longitude −180 to 180.{!single && " Points are connected in the order shown."}
    </p>
    <input type="hidden" name={name} value={serialized} />
    <div className="grid max-h-96 gap-3 overflow-y-auto">
      {points.map((point, index) => <div key={point.id} className="grid gap-2 rounded-md bg-muted/40 p-2">
        {!single && <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold">Point {index + 1}{index === 0 ? " · Start" : index === points.length - 1 ? " · End" : ""}</span>
          <div className="flex gap-1">
            <Button type="button" variant="ghost" size="icon" disabled={disabled || index === 0} aria-label={`Move point ${index + 1} up`} onClick={() => move(index, -1)}><ArrowUp aria-hidden /></Button>
            <Button type="button" variant="ghost" size="icon" disabled={disabled || index === points.length - 1} aria-label={`Move point ${index + 1} down`} onClick={() => move(index, 1)}><ArrowDown aria-hidden /></Button>
            <Button type="button" variant="ghost" size="icon" aria-label={`Remove point ${index + 1}`} onClick={() => setPoints(current => current.filter(row => row.id !== point.id))}><Trash2 aria-hidden /></Button>
          </div>
        </div>}
        <div className="grid grid-cols-2 gap-2">
          {[{ axis: 1, label: "Latitude", max: 90 }, { axis: 0, label: "Longitude", max: 180 }, ...(!single ? [{ axis: 2, label: "Altitude (optional)", max: undefined }] : [])].map(axis =>
            <div key={axis.axis} className={`grid gap-1 ${axis.axis === 2 ? "col-span-2" : ""}`}>
              <label htmlFor={`${id}-${point.id}-${axis.axis}`} className="text-xs font-medium">{axis.label}</label>
              <Input id={`${id}-${point.id}-${axis.axis}`} type="number" step="any" min={axis.max === undefined ? undefined : -axis.max} max={axis.max}
                required={axis.axis !== 2 && (!single || initial.length > 0 || point.values.some(value => value.trim()))}
                value={point.values[axis.axis] ?? ""} onChange={event => change(point.id, axis.axis, event.target.value)} />
            </div>)}
        </div>
      </div>)}
    </div>
    {!single && <>
      {!points.length && <p className="text-sm text-muted-foreground">No points added.</p>}
      {points.length === 1 && <p role="status" className="text-xs text-muted-foreground">Add another point to show this segment on the map.</p>}
      <Button type="button" variant="outline" size="sm" onClick={() => setPoints(current => [...current, { id: nextId.current++, values: ["", ""] }])}>Add point</Button>
    </>}
    <details className="text-sm">
      <summary className="cursor-pointer text-primary">Paste coordinates</summary>
      <div className="mt-2 grid gap-2">
        <label htmlFor={`${id}-paste`} className="text-xs">Longitude, latitude{!single && ", optional altitude; one point per line"}</label>
        <Textarea id={`${id}-paste`} value={paste} onChange={event => setPaste(event.target.value)} placeholder="-87.61, 41.90" aria-describedby={pasteError ? `${id}-paste-error` : undefined} aria-invalid={!!pasteError} />
        {pasteError && <p id={`${id}-paste-error`} role="alert" className="text-xs text-destructive">{pasteError}</p>}
        <Button type="button" variant="outline" size="sm" onClick={applyPaste}>Use pasted coordinates</Button>
      </div>
    </details>
    {error && <span id={`${id}-error`} role="alert" className="text-sm text-destructive">{error}</span>}
  </fieldset>;
}
