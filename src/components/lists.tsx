import { ChevronRight, Pencil, Plus, Trash2, type LucideIcon } from "lucide-react";
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { Link } from "@/lib/navigation";
import { Busy, EmptyState, ErrorMessage } from "./shared";
import { Button, Card, Input, Table, TableCell, TableHead } from "./ui/primitives";
import { ClientPagination } from "./shared/ClientPagination";

type Column<T> = { name: string; cell: (row: T) => ReactNode };
type Row = { id: string };
type Query<T> = { data?: T; loading: boolean; error?: string; reload: () => void };

export function DataTable<T extends Row>({ title, columns, rows, actions }: {
  title: string; columns: Column<T>[]; rows: T[]; actions?: (row: T) => ReactNode;
}) {
  return <Table>
    <caption className="sr-only">{title}</caption>
    <thead><tr>
      {columns.map(({ name }) => <TableHead key={name}>{name}</TableHead>)}
      {actions && <TableHead className="w-px text-right">Actions</TableHead>}
    </tr></thead>
    <tbody className="divide-y">
      {rows.map((row) => <tr key={row.id} className="hover:bg-muted/30">
        {columns.map(({ name, cell }) => <TableCell key={name}>{cell(row)}</TableCell>)}
        {actions && <TableCell><div className="flex justify-end gap-1">{actions(row)}</div></TableCell>}
      </tr>)}
    </tbody>
  </Table>;
}

export function ListPanel<T extends Row>({ title, icon, query, columns, actions, add, headerActions, pageSize, search, children }: {
  title: string; icon: LucideIcon; query: Query<T[]>; columns: Column<T>[];
  actions?: (row: T) => ReactNode;
  add?: { label: string; click: (trigger: HTMLElement) => void };
  children?: ReactNode;
  headerActions?: ReactNode;
  pageSize?: number;
  search?: { getText: (row: T) => string; placeholder?: string };
}) {
  const searchId = useId();
  const [searchValue, setSearchValue] = useState("");
  const [requestedPage, setPage] = useState(1);
  const searchIndex = useMemo(() => search && query.data?.map(row => ({ row, text: search.getText(row).toLowerCase() })), [query.data, search?.getText]);
  const term = searchValue.trim().toLowerCase();
  const filtered = search && term ? searchIndex?.filter(item => item.text.includes(term)).map(item => item.row) : query.data;
  const size = Math.max(1, Math.floor(pageSize ?? 1));
  const total = filtered?.length ?? 0;
  const pageCount = pageSize === undefined ? 1 : Math.max(1, Math.ceil(total / size));
  const page = Math.min(requestedPage, pageCount);
  // Deleting the last row on a page must not leave an empty page or later jump back.
  useEffect(() => { setPage(current => Math.min(current, pageCount)); }, [pageCount]);
  const rows = pageSize === undefined ? filtered : filtered?.slice((page - 1) * size, page * size);
  function changeSearch(value: string) { setSearchValue(value); setPage(1); }

  return <Card>
    <div className="flex min-h-[4.5rem] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
      <h2 className="text-base font-semibold">{title}</h2>
      {(add || headerActions) && <div className="flex flex-wrap justify-end gap-2">
        {headerActions}
        {add && <AddButton {...add} variant="outline" />}
      </div>}
    </div>
    {search && <div className="grid gap-1.5 px-4 pb-4 sm:px-5">
      <label htmlFor={searchId} className="text-sm font-semibold">Search {title.toLowerCase()}</label>
      <div className="flex items-center gap-2">
        <Input id={searchId} type="search" value={searchValue} placeholder={search.placeholder}
          onChange={event => changeSearch(event.target.value)} />
        {searchValue && <Button type="button" variant="outline" onClick={() => changeSearch("")}>Clear</Button>}
      </div>
      {query.data && term && <p role="status" className="text-xs text-muted-foreground">{total} of {query.data.length} matching</p>}
    </div>}
    {query.error && <div className="p-4 pt-0"><ErrorMessage message={query.error} retry={query.reload} /></div>}
    {query.loading && !query.data && <Busy />}
    {!!rows?.length && <DataTable title={title} columns={columns} rows={rows} actions={actions} />}
    {query.data && total === 0 && !query.loading && <EmptyState icon={icon}
      title={term && query.data.length > 0 ? `No matching ${title.toLowerCase()}` : `No ${title.toLowerCase()} yet`}
      description={term && query.data.length > 0 ? "Try another search or clear the search field." : undefined} />}
    {children}
    {pageSize !== undefined && total > 0 && <ClientPagination label={title} page={page} pageSize={size} total={total} onPageChange={setPage} />}
  </Card>;
}

export function AddButton({ label, click, variant = "default" }: {
  label: string; click: (trigger: HTMLElement) => void; variant?: "default" | "outline";
}) {
  return <Button type="button" variant={variant} onClick={(event) => click(event.currentTarget)}><Plus aria-hidden />{label}</Button>;
}

export function EditActions({ label, edit, remove }: {
  label: string; edit: (trigger: HTMLElement) => void; remove: (trigger: HTMLElement) => void;
}) {
  return <>
    <Button type="button" variant="ghost" size="icon" aria-label={`Edit ${label}`} title={`Edit ${label}`}
      onClick={(event) => edit(event.currentTarget)}><Pencil aria-hidden /></Button>
    <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${label}`} title={`Delete ${label}`}
      onClick={(event) => remove(event.currentTarget)}><Trash2 aria-hidden /></Button>
  </>;
}

export function RowLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="inline-flex max-w-72 items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline">
    <span className="break-words">{children}</span><ChevronRight size={15} className="shrink-0" aria-hidden />
  </Link>;
}
