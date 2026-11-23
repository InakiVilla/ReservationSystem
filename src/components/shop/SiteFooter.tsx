import Link from "next/link";
import seal from "@/assets/web/uspf-seal.png";

const COURTS = [
  { group: "basketball", name: "Basketball", href: "/booking?facility=basketball" },
  { group: "volleyball", name: "Volleyball", href: "/booking?facility=volleyball" },
  { group: "pickleball", name: "Pickleball", href: "/booking?facility=pickleball" },
  { group: "football", name: "Football (ask staff)", href: null },
] as const;

export default function SiteFooter() {
  return (
    <footer className="shop-footer">
      {/* The court colors, in wall order: the same key the site uses everywhere */}
      <div className="foot-key" aria-hidden="true">
        {COURTS.map((c) => (
          <span key={c.group} data-court={c.group} />
        ))}
      </div>
      <div className="wrap foot-main">
        <div className="foot-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={seal.src} alt="" />
          <div>
            <strong className="display">USP Reservations</strong>
            <p>Sports facility booking for students and staff of the University of Southern Philippines Foundation, Cebu.</p>
          </div>
        </div>
        <nav className="foot-col" aria-labelledby="foot-courts">
          <h2 id="foot-courts" className="display">Courts</h2>
          <ul>
            {COURTS.map((c) => (
              <li key={c.group} data-court={c.group}>
                <i aria-hidden="true" />
                {c.href ? <Link href={c.href}>{c.name}</Link> : <span>{c.name}</span>}
              </li>
            ))}
          </ul>
        </nav>
        <nav className="foot-col" aria-labelledby="foot-you">
          <h2 id="foot-you" className="display">Your bookings</h2>
          <ul>
            <li><Link href="/passes">My bookings</Link></li>
            <li><Link href="/account">Account</Link></li>
            <li><Link href="/login">Sign in</Link></li>
          </ul>
        </nav>
        <nav className="foot-col" aria-labelledby="foot-help">
          <h2 id="foot-help" className="display">Help</h2>
          <ul>
            <li><Link href="/#hours-title">Opening hours</Link></li>
            <li><Link href="/credits">Photo credits</Link></li>
          </ul>
        </nav>
      </div>
      <div className="wrap foot-legal">
        <p>© {new Date().getFullYear()} University of Southern Philippines Foundation</p>
        <p>Bookings are confirmed only after staff approval.</p>
      </div>
    </footer>
  );
}
