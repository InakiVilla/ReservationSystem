"use client";

import { SlidePagination } from "@/components/ui/slide-pagination";

/** Page numbers for a list split into pages; the current-page pill slides between them. Nothing for one page. */
export default function Pager({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (page: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="pager">
      <SlidePagination pageCount={totalPages} page={page} onChange={onPage} />
    </div>
  );
}
