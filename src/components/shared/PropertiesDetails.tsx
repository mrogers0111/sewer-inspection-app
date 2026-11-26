import { Card } from "../ui/primitives";
import { Detail } from "./Detail";

export function PropertiesDetails({ properties }: { properties?: Record<string, string> }) {
  const entries = Object.entries(properties ?? {});
  if (!entries.length) return null;
  return <Card className="p-4 sm:p-5">
    <h2 className="mb-4 font-semibold">Imported properties</h2>
    <dl className="grid gap-4 sm:grid-cols-2">{entries.map(([key, value]) => <Detail key={key} label={key}>{value}</Detail>)}</dl>
  </Card>;
}
