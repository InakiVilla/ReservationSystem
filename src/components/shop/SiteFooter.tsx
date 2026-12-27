import Link from "next/link";

const COURTS = [
  { name: "Basketball", href: "/booking?facility=basketball" },
  { name: "Volleyball", href: "/booking?facility=volleyball" },
  { name: "Pickleball", href: "/booking?facility=pickleball" },
  { name: "Football (ask staff)", href: null },
] as const;

/** Off-white, all in the seal's blue: one big way in, two columns, and the name across the whole screen. */
export default function SiteFooter() {
  return (
    <footer className="shop-footer">
      <div className="foot-main">
        <div className="foot-lead">
          <Link href="/#courts" className="foot-cta display">Find a court</Link>
          <p>Sports facility booking for students and staff of the University of Southern Philippines Foundation, Cebu.</p>
        </div>
        <nav className="foot-col" aria-labelledby="foot-courts">
          <h2 id="foot-courts">Courts</h2>
          <ul>
            {COURTS.map((c) => (
              <li key={c.name}>{c.href ? <Link href={c.href}>{c.name}</Link> : c.name}</li>
            ))}
          </ul>
        </nav>
        <nav className="foot-col" aria-labelledby="foot-you">
          <h2 id="foot-you">Bookings</h2>
          <ul>
            <li><Link href="/passes">My bookings</Link></li>
            <li><Link href="/account">Account</Link></li>
            <li><Link href="/login">Sign in</Link></li>
            <li><Link href="/#hours-title">Opening hours</Link></li>
          </ul>
        </nav>
      </div>
      <div className="foot-legal">
        <p>© {new Date().getFullYear()} University of Southern Philippines Foundation</p>
        <p>Bookings are confirmed only after staff approval.</p>
        <Link href="/credits">Photo credits</Link>
      </div>
      {/* The outer span stays put and takes the hover; only the letter inside it moves, so it can't flicker. */}
      <p className="foot-name" aria-hidden="true">
        {["USP", "Reservations"].map((word) => (
          <span key={word} className="foot-name__word">
            {Array.from(word, (letter, i) => (
              <span key={i} className="foot-name__letter"><i>{letter}</i></span>
            ))}
          </span>
        ))}
      </p>
    </footer>
  );
}
