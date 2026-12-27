import { Button } from "@astryxdesign/core/Button";
import BrandHeader from "@/components/BrandHeader";
import SiteFooter from "@/components/shop/SiteFooter";

export const metadata = { title: "Page not found" };

/** Seen from above: a court floor, its sideline, and the ball that rolled over it. */
export default function NotFound() {
  return (
    <div className="shop-page">
      <BrandHeader />
      <main className="lost">
        <span className="lost__ball" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/balls/basketball-hero.webp" alt="" />
        </span>
        <div className="lost__text">
          <h1 className="display">Out of bounds</h1>
          <p>That page doesn&apos;t exist. It may have moved.</p>
          <span className="hero-court__buttons lost__actions">
            <Button variant="primary" size="lg" label="Find a court" href="/#courts" />
            <Button variant="secondary" size="lg" label="My bookings" href="/passes" />
          </span>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
