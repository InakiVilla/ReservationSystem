import { Skeleton } from "@astryxdesign/core/Skeleton";
import BrandHeader from "@/components/BrandHeader";

// Same frame as pass-view: heading, then the intro beside one pass card.
export default function PassesLoading() {
  return (
    <div className="shop-page bookings-page">
      <BrandHeader />
      <main className="mine wrap" aria-busy="true" aria-label="Loading your bookings">
        <div className="section-head">
          <h1 className="display">My bookings</h1>
        </div>
        <section className="mine-pass">
          <div className="pass-intro">
            <Skeleton width="80%" height={40} />
            <Skeleton width="60%" height={20} index={1} />
          </div>
          <Skeleton width="100%" height={420} radius={4} index={2} />
        </section>
      </main>
    </div>
  );
}
