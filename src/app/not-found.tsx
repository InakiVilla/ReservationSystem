import Link from "@/components/motion/TransitionLink";
import BrandHeader from "@/components/BrandHeader";
import BallPile from "@/components/motion/BallPile";

export default function NotFound() {
  return (
    <div className="app-shell app-shell--cream">
      <BrandHeader />
      <main className="auth-page">
        <div className="page-heading" data-reveal>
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
        <div className="not-found-pile">
          <BallPile />
        </div>
      </main>
    </div>
  );
}
