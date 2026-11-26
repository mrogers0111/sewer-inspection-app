import { useId } from "react";
import type { GeoJsonFeature } from "@/models/GeoJsonImport";
import { importPropertyNames, importPropertyValues } from "@/lib/geojson";
import { Button, Select } from "../ui/primitives";

export type ExclusionDraft = { id: string; propertyName: string; value?: string };

export function ImportExclusions({ features, rules, onChange, disabled }: {
  features: GeoJsonFeature[]; rules: ExclusionDraft[];
  onChange: (rules: ExclusionDraft[]) => void; disabled: boolean;
}) {
  const prefix = useId();
  const names = importPropertyNames(features);
  function update(id: string, patch: Partial<ExclusionDraft>) {
    onChange(rules.map(rule => rule.id === id ? { ...rule, ...patch } : rule));
  }
  return <fieldset disabled={disabled} className="grid gap-3 rounded-md border p-3">
    <legend className="px-1 text-sm font-semibold">Exclude records (optional)</legend>
    <p className="text-xs text-muted-foreground">Records matching any rule are excluded. Matches are exact and case-sensitive. Filter properties do not need to be selected for storage.</p>
    {rules.map((rule, index) => {
      const values = importPropertyValues(features, rule.propertyName);
      const propertyId = `${prefix}-${rule.id}-property`;
      const valueId = `${prefix}-${rule.id}-value`;
      return <div key={rule.id} className="grid gap-2 rounded-md border p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold">Exclusion {index + 1}</span>
          <Button type="button" size="sm" variant="outline" disabled={disabled} aria-label={`Remove exclusion ${index + 1}`}
            onClick={() => onChange(rules.filter(value => value.id !== rule.id))}>Remove</Button>
        </div>
        <label htmlFor={propertyId} className="text-sm">Property</label>
        <Select id={propertyId} value={rule.propertyName} required onChange={event => update(rule.id, { propertyName: event.target.value, value: undefined })}>
          <option value="" disabled>Select a property</option>
          {names.map(name => <option key={name} value={name}>{name}</option>)}
        </Select>
        <label htmlFor={valueId} className="text-sm">Equals</label>
        <Select id={valueId} value={rule.value === undefined ? "" : String(values.indexOf(rule.value))} required
          disabled={disabled || !rule.propertyName || !values.length}
          onChange={event => update(rule.id, { value: event.target.value === "" ? undefined : values[Number(event.target.value)] })}>
          <option value="" disabled>{rule.propertyName && !values.length ? "No scalar values available" : "Select a value"}</option>
          {values.map((value, valueIndex) => <option key={value} value={valueIndex}>{value === "" ? "(empty string)" : value.trim() !== value ? JSON.stringify(value) : value}</option>)}
        </Select>
      </div>;
    })}
    <Button type="button" variant="outline" size="sm" disabled={disabled}
      onClick={() => onChange([...rules, { id: crypto.randomUUID(), propertyName: "" }])}>Add exclusion</Button>
    {!rules.length && <p className="text-xs text-muted-foreground">No exclusion rules. All records are considered for import.</p>}
  </fieldset>;
}
