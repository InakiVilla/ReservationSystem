import { ArrowRight, CalendarDays, CheckCircle2, ChevronRight, MapPin, Sparkles, Users, Zap } from "lucide-react";
import Link from "next/link";
import BrandHeader from "@/components/BrandHeader";
import { facilities, facilityImages } from "@/lib/facilities";

export default function Home() {
  return (
    <div className="app-shell">
      <BrandHeader />
      <main>
        <section className="hero-poster" aria-labelledby="hero-heading">
          <div className="poster-line poster-line--one" /><div className="poster-line poster-line--two" />
          <div className="poster-star poster-star--one">✦</div><div className="poster-star poster-star--two">✦</div>
          <img className="hero-sticker hero-sticker--ball" src={facilityImages.basketball} alt="Basketball court sticker" />
          <img className="hero-sticker hero-sticker--volley" src={facilityImages.volleyball} alt="Volleyball sticker" />
          <img className="hero-sticker hero-sticker--paddle" src={facilityImages.pickleball} alt="Pickleball sticker" />
          <img className="hero-sticker hero-sticker--football" src={facilityImages.football} alt="Football sticker" />
          <div className="hero-poster__content">
            <p className="eyebrow eyebrow--light"><Sparkles size={15} /> USP CAMPUS SPORT, ON YOUR SCHEDULE</p>
            <h1 id="hero-heading">BOOK<br /><em>YOUR</em> COURT.</h1>
            <p className="hero-copy">Pick a space, lock a time, and get back to the game. Facility requests are reviewed by campus staff.</p>
            <div className="hero-actions"><a className="ink-button ink-button--hero" href="#facilities">Find a court <ArrowRight size={18} strokeWidth={3} /></a><Link href="/passes" className="hero-text-link">See my bookings <ChevronRight size={17} strokeWidth={3} /></Link></div>
          </div>
          <p className="hero-serial">USP · EST. 2026<br />CAMPUS PLAYBOOK</p>
        </section>

        <section id="facilities" className="facilities-section">
          <div className="section-intro section-intro--split"><div><p className="eyebrow"><Zap size={15} fill="currentColor" /> PLAY YOUR WAY</p><h2>Choose your<br /><span>home court.</span></h2></div><p>Every booking follows campus operating hours. Weekday courts open from <strong>7:00 PM to 11:00 PM</strong>; weekend times depend on the facility.</p></div>
          <div className="facility-grid">
            {facilities.map((facility, index) => <article className={`facility-card facility-card--${index + 1}`} key={facility.id}>
              <div className="facility-card__media"><img src={facilityImages[facility.id]} alt="" /><span className={facility.id === "football" ? "status-sticker status-sticker--muted" : "status-sticker"}>{facility.availability}</span></div>
              <div className="facility-card__body"><div className="facility-card__heading"><p>{facility.type}</p><h3>{facility.name}</h3></div><p className="facility-detail">{facility.detail}</p><div className="facility-meta"><MapPin size={15} /> {facility.location}</div><div className="facility-card__footer"><strong>{facility.rate}</strong><Link className="circle-arrow" href={`/booking?facility=${facility.id}`} aria-label={`Reserve ${facility.name}`}><ArrowRight size={18} strokeWidth={3} /></Link></div></div>
            </article>)}
          </div>
        </section>

        <section className="rules-strip"><div className="rules-strip__tag">GOOD TO KNOW</div><div><CalendarDays size={22} /><p><strong>Book in blocks.</strong> Weekday reservations use two-hour periods.</p></div><div><Users size={22} /><p><strong>Campus-first.</strong> Student and staff access is verified at check-in.</p></div><div><CheckCircle2 size={22} /><p><strong>Stay updated.</strong> Approved requests may need payment verification.</p></div></section>
      </main>
      <footer className="site-footer"><p><strong>USP RESERVATIONS</strong> · CAMPUS PLAYBOOK</p><p>Frontend demo · August 2026</p></footer>
    </div>
  );
}
