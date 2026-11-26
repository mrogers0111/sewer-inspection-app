import { ChevronLeft, ChevronRight, FolderKanban } from "lucide-react";
import type { Organization } from "@/models/Organization";
import type { Project } from "@/models/Project";
import { useQuery } from "@/hooks/useQuery";
import { ProjectService } from "@/services/ProjectService";
import { Link, useNavigation } from "@/lib/navigation";
import { useEntityEditor } from "../forms/useEntityEditor";
import { ProjectForm } from "./ProjectForm";
import { AddButton, DataTable, EditActions, RowLink } from "../lists";
import { Busy, EmptyState, ErrorMessage, PageHeading } from "../shared";
import { Button, Card } from "../ui/primitives";

export const projectDeletion = "This permanently deletes the project, its segments and manholes, their inspection records, and segment jetting history.";

export function ProjectList({ base, org, page }: { base: string; org: Organization; page: number }) {
  const scope = { organizationId: org.id };
  const query = useQuery(`${base}?page=${page}`, signal => ProjectService.list(scope, page, signal));
  const editor = useEntityEditor<Project>({
    form: props => <ProjectForm {...props} scope={scope} onSaved={props.initial ? query.reload : () => page === 1 ? query.reload() : go(base)} />,
    remove: row => ProjectService.delete(scope, row.id),
    deleteTitle: row => `Delete ${row.name}?`, deleteDescription: projectDeletion,
    onSaved: query.reload,
  });
  const { go } = useNavigation();
  const add = (trigger: HTMLElement) => editor.edit(trigger);

  return <>
    <PageHeading title="Projects" detail={org.name} actions={<AddButton label="New project" click={add} />} />
    <Card>
      <div className="flex items-center gap-2 px-4 py-4 sm:px-5">
        <FolderKanban size={18} className="text-primary" aria-hidden />
        <h2 className="font-semibold">Project directory</h2>
      </div>
      {query.error && <div className="p-4 pt-0"><ErrorMessage message={query.error} retry={query.reload} /></div>}
      {query.loading && !query.data && <Busy />}
      {!!query.data?.items.length && <DataTable title="Projects" rows={query.data.items} columns={[
        { name: "Project", cell: (row) => <RowLink href={`${base}/${row.id}`}>{row.name}</RowLink> },
        { name: "Project number", cell: (row) => <span className="whitespace-nowrap text-muted-foreground">{row.number}</span> },
      ]} actions={(row) => <EditActions label={row.name}
        edit={trigger => editor.edit(trigger, row)}
        remove={trigger => editor.remove(trigger, row)} />}
      />}
      {query.data?.items.length === 0 && !query.loading &&
        <EmptyState icon={FolderKanban} title={page > 1 ? "No projects on this page" : "No projects yet"}
          description={page === 1 ? "Create a project to organize segments, manholes, and their inspections." : undefined} />}
      {(page > 1 || query.data?.hasMore) && <nav aria-label="Project pages" className="flex items-center justify-between gap-3 border-t p-4 sm:px-5">
        {page > 1 ? <Button asChild variant="outline" size="sm"><Link href={page === 2 ? base : `${base}?page=${page - 1}`}><ChevronLeft />Previous</Link></Button> : <span />}
        <span className="text-sm text-muted-foreground">Page {page}</span>
        {query.data?.hasMore ? <Button asChild variant="outline" size="sm"><Link href={`${base}?page=${page + 1}`}>Next<ChevronRight /></Link></Button> : <span />}
      </nav>}
    </Card>
    {editor.modal}
  </>;
}

