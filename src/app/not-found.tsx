import Link from "next/link";
import BrandHeader from "@/components/BrandHeader";

export default function NotFound() {
  return (
    <div className="app-shell app-shell--cream">
      <BrandHeader />
      <main className="auth-page">
        <div className="page-heading">
          <div>
            <h1>
              Out of
              <br />
              <span>bounds.</span>
            </h1>
          </div>
          <p>That page doesn&apos;t exist. It may have moved.</p>
        </div>
        <Link href="/" className="ink-button">
          Back to courts
        </Link>
      </main>
    </div>
  );
}
