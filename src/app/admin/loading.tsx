import { Skeleton } from "@astryxdesign/core/Skeleton";
import BrandHeader from "@/components/BrandHeader";

// Same frame as admin-desk: rail, stat tiles, then request rows.
export default function AdminLoading() {
  return (
    <div className="app-shell admin-shell">
      <BrandHeader />
      <main className="admin-page" aria-busy="true" aria-label="Loading the desk">
        <aside className="admin-rail">
          <h1>Facility desk</h1>
          <nav className="admin-nav">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} width="100%" height={40} radius="rounded" index={i} />
            ))}
          </nav>
        </aside>
        <section className="admin-content">
          <header className="admin-content__header">
            <h2>Reservation desk</h2>
          </header>
          <div className="stat-row">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} width="100%" height={104} radius={4} index={i} />
            ))}
          </div>
          <section className="request-table-wrap">
            <div className="request-table">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} width="100%" height={56} index={i} />
              ))}
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}
