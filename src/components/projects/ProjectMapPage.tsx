import { ArrowLeft } from "lucide-react";
import { useQuery } from "@/hooks/useQuery";
import { Link } from "@/lib/navigation";
import type { ProjectScope } from "@/models/ResourceScope";
import { ProjectService } from "@/services/ProjectService";
import { Busy, ErrorMessage } from "../shared";
import { Button } from "../ui/primitives";
import { ProjectMap } from "./ProjectMap";

export function ProjectMapPage({ scope, projectPath }: { scope: ProjectScope; projectPath: string }) {
  const project = useQuery(projectPath, signal => ProjectService.get(scope, scope.projectId, signal));

  return <div className="flex h-full min-h-0 flex-col overflow-hidden">
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b bg-card px-4 py-3">
      <h1 tabIndex={-1} className="min-w-0 break-words text-lg font-semibold">{project.data?.name ?? "Project"} · Project map</h1>
      <Button asChild variant="outline" size="sm"><Link href={`${projectPath}?tab=map`}><ArrowLeft aria-hidden />Exit full screen</Link></Button>
    </header>
    {project.loading && !project.data && <Busy text="Loading project…" />}
    {project.error && <ErrorMessage message={project.error} retry={project.reload} />}
    {project.data && <ProjectMap scope={scope} projectPath={projectPath} fullScreen />}
  </div>;
}
