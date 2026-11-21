import Link from "@/components/motion/TransitionLink";
import BrandHeader from "@/components/BrandHeader";
import BallDock from "@/components/motion/BallDock";
import BallLayer from "@/components/motion/BallLayer";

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
        <BallDock />
        <BallLayer dockId="ball-dock" />
      </main>
    </div>
  );
}
