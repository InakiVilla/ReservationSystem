import { ballPhotos } from "@/lib/facility-art";

/**
 * The resting place for the page-wide balls (see BallLayer). The static row of photos is what
 * shows without JavaScript or with reduced motion; the live layer hides it.
 */
export default function BallDock({ id = "ball-dock" }: { id?: string }) {
  return (
    <div id={id} className="ball-dock" role="group" aria-label="Sports balls">
      {ballPhotos.map((ball) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={ball.group} className="ball-dock__static" src={ball.src} alt={ball.label} width={88} height={88} />
      ))}
    </div>
  );
}
