import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../ui/primitives";

export function ClientPagination({ label, page, pageSize, total, onPageChange }: {
  label: string; page: number; pageSize: number; total: number; onPageChange: (page: number) => void;
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  return <nav aria-label={`${label} pagination`} className="flex flex-wrap items-center justify-between gap-3 border-t p-4 sm:px-5">
    <span className="text-sm text-muted-foreground" aria-live="polite">
      {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
    </span>
    <div className="flex items-center gap-2 sm:gap-3">
      <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        <ChevronLeft aria-hidden />Previous
      </Button>
      <span className="whitespace-nowrap text-sm">Page {page} of {pageCount}</span>
      <Button type="button" variant="outline" size="sm" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
        Next<ChevronRight aria-hidden />
      </Button>
    </div>
  </nav>;
}
