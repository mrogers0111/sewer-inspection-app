import { Waves } from "lucide-react";
import type { SegmentScope } from "@/models/ResourceScope";
import { useQuery } from "@/hooks/useQuery";
import { JettingService } from "@/services/JettingService";
import { ListPanel } from "../lists";
import { displayDate } from "../shared";
import { Notes } from "../shared/Notes";

export function JettingList({ scope }: { scope: SegmentScope }) {
  const query = useQuery(`jettings:${scope.organizationId}:${scope.projectId}:${scope.segmentId}`, signal => JettingService.list(scope, signal));
  return <ListPanel title="Jetting history" icon={Waves} query={query} columns={[
    { name: "Date and time", cell: row => <time dateTime={row.dateTime} className="whitespace-nowrap font-semibold">{displayDate(row.dateTime)}</time> },
    { name: "Times jetted", cell: row => row.numberOfTimesJetted },
    { name: "Length jetted", cell: row => row.lengthJetted },
    { name: "Notes", cell: row => <Notes value={row.notes} /> },
  ]} />;
}
