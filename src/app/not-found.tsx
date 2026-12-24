import { Button } from "@astryxdesign/core/Button";
import BrandHeader from "@/components/BrandHeader";
import SiteFooter from "@/components/shop/SiteFooter";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="shop-page form-page">
      <BrandHeader />
      <main className="auth-page">
        <div className="page-heading" data-reveal>
          <div>
            <h1>Out of bounds</h1>
          </div>
          <p>That page doesn&apos;t exist. It may have moved.</p>
        </div>
        <Button variant="primary" size="lg" label="Back to courts" href="/" />
      </main>
      <SiteFooter />
    </div>
  );
}
