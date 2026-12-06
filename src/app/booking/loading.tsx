import { Skeleton } from "@astryxdesign/core/Skeleton";
import BrandHeader from "@/components/BrandHeader";

// Same frame as booking-flow: court aside, then the sheet with the day strip and time rows.
export default function BookingLoading() {
  return (
    <div className="shop-page booking-page">
      <BrandHeader />
      <main className="booking" aria-busy="true" aria-label="Loading open times">
        <aside className="court-aside">
          <Skeleton width={96} height={20} radius="rounded" />
          <Skeleton width="70%" height={56} index={1} />
        </aside>
        <div className="sheet-wrap">
          <div className="sheet">
            <fieldset className="step">
              <Skeleton width={140} height={28} />
              <div className="days">
                {Array.from({ length: 7 }, (_, i) => (
                  <Skeleton key={i} width={72} height={88} radius={4} index={i} />
                ))}
              </div>
            </fieldset>
            <fieldset className="step">
              <Skeleton width={160} height={28} />
              <ul className="slots">
                {Array.from({ length: 4 }, (_, i) => (
                  <li key={i}>
                    <Skeleton width="100%" height={64} radius={4} index={i} />
                  </li>
                ))}
              </ul>
            </fieldset>
          </div>
        </div>
      </main>
    </div>
  );
}
