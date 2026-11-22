const BUTTON =
  "px-5 py-2.5 text-sm font-bold text-gray-700 bg-white border-2 border-gray-200 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 hover:border-gray-300 transition-all";

/** Previous / Next for a list split into pages. Renders nothing when there is one page. */
export default function Pager({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (page: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-200">
      <button onClick={() => onPage(Math.max(1, page - 1))} disabled={page === 1} className={BUTTON}>
        ← Previous
      </button>
      <span className="font-mono-space text-sm text-gray-500 font-bold">Page {page} of {totalPages}</span>
      <button onClick={() => onPage(Math.min(totalPages, page + 1))} disabled={page === totalPages} className={BUTTON}>
        Next →
      </button>
    </div>
  );
}
