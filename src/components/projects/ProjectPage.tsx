import { CircleDot, Map, Pipette, Settings } from "lucide-react";
import { ProjectMap } from "./ProjectMap";
import { ProjectSettings } from "./ProjectSettings";
import type { Project } from "@/models/Project";
import type { ProjectScope } from "@/models/ResourceScope";
import { useQuery } from "@/hooks/useQuery";
import { ProjectService } from "@/services/ProjectService";
import { useNavigation } from "@/lib/navigation";
import { useEntityEditor } from "../forms/useEntityEditor";
import { ProjectForm } from "./ProjectForm";
import { projectDeletion } from "./ProjectList";
import { SegmentList } from "../segments/SegmentList";
import { ManholeList } from "../manholes/ManholeList";
import { EditActions } from "../lists";
import { BackLink, Busy, ErrorMessage, PageHeading } from "../shared";
import { Card, TabsContent, TabsList, TabsRoot, TabsTrigger } from "../ui/primitives";

export function ProjectPage({ base, path, tab, scope }: { base: string; path: string; tab: "segments" | "manholes" | "map" | "settings"; scope: ProjectScope }) {
  const project = useQuery(path, signal => ProjectService.get(scope, scope.projectId, signal));
  const editor = useEntityEditor<Project>({
    form: props => <ProjectForm {...props} scope={scope} />,
    remove: row => ProjectService.delete(scope, row.id),
    deleteTitle: row => `Delete ${row.name}?`, deleteDescription: projectDeletion,
    onSaved: project.reload, onDeleted: () => go(base),
  });
  const { go } = useNavigation();

  return <>
    <BackLink href={base}>Projects</BackLink>
    {project.loading && !project.data && <Card><Busy text="Loading project…" /></Card>}
    {project.error && <ErrorMessage message={project.error} retry={project.reload} />}
    {project.data && <>
      <PageHeading title={project.data.name} detail={`Project ${project.data.number}`} actions={
        <EditActions label={project.data.name}
          edit={trigger => editor.edit(trigger, project.data!)}
          remove={trigger => editor.remove(trigger, project.data!)}
        />
      } />
      <TabsRoot value={tab} onValueChange={(value) => go(value === "segments" ? path : `${path}?tab=${value}`)}>
        <TabsList aria-label="Project tabs" className="mb-5 flex-wrap">
          <TabsTrigger value="segments"><Pipette aria-hidden />Segments</TabsTrigger>
          <TabsTrigger value="manholes"><CircleDot aria-hidden />Manholes</TabsTrigger>
          <TabsTrigger value="map"><Map aria-hidden />Map</TabsTrigger>
          <TabsTrigger value="settings"><Settings aria-hidden />Settings</TabsTrigger>
        </TabsList>
        <TabsContent value="segments">{tab === "segments" && <SegmentList projectPath={path} scope={scope} />}</TabsContent>
        <TabsContent value="manholes">{tab === "manholes" && <ManholeList projectPath={path} scope={scope} />}</TabsContent>
        <TabsContent value="map">{tab === "map" && <ProjectMap projectPath={path} scope={scope} />}</TabsContent>
        <TabsContent value="settings">{tab === "settings" && <ProjectSettings project={project.data} scope={scope} />}</TabsContent>
      </TabsRoot>
    </>}
    {editor.modal}
  </>;
}

