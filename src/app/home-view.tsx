"use client";

import { ArrowRight, CalendarDays, CheckCircle2, ChevronRight, MapPin, Users } from "lucide-react";
import Link from "@/components/motion/TransitionLink";
import { motion } from "motion/react";
import BrandHeader from "@/components/BrandHeader";
import HeroHeadline from "@/components/motion/HeroHeadline";
import HeroStickers from "@/components/motion/HeroStickers";
import Image from "next/image";
import BallPile from "@/components/motion/BallPile";
import { facilityArt, groupDetail, groupPhoto } from "@/lib/facility-art";
import { openLabel, type CardSummary } from "@/lib/facility-summary";

const ease: [number, number, number, number] = [0.23, 1, 0.32, 1];

export default function HomeView({ cards }: { cards: CardSummary[] }) {
  return (
    <div className="app-shell">
      <BrandHeader />
      <main>
        <section className="hero-poster" aria-labelledby="hero-heading">
          <HeroStickers
            stickers={[
              { key: "basketball", src: facilityArt.basketball.src, alt: "Basketball court sticker", className: "hero-sticker--ball" },
              { key: "volleyball", src: facilityArt.volleyball.src, alt: "Volleyball court sticker", className: "hero-sticker--volley" },
              { key: "pickleball", src: facilityArt.pickleball.src, alt: "Pickleball court sticker", className: "hero-sticker--paddle" },
              { key: "football", src: facilityArt.football.src, alt: "Football field sticker", className: "hero-sticker--football" },
            ]}
          />
          <div className="hero-poster__content">
            <HeroHeadline id="hero-heading" />
            <p className="hero-copy">Pick a space, lock a time, and get back to the game. Facility requests are reviewed by campus staff.</p>
            <div className="hero-actions"><a className="ink-button ink-button--hero" href="#facilities">Find a court <ArrowRight size={18} strokeWidth={3} /></a><Link href="/passes" className="hero-text-link">See my bookings <ChevronRight size={17} strokeWidth={3} /></Link></div>
          </div>
        </section>

        <section id="facilities" className="facilities-section">
          <div className="section-intro section-intro--split">
            <h2>Choose your<br /><span>home court</span></h2>
            <p>Every booking follows campus operating hours. Weekday courts open from <strong>7:00 PM to 11:00 PM</strong>; weekend times depend on the facility.</p>
          </div>
          <div className="facility-grid">
            {cards.map((card) => (
              <article key={card.group} className="facility-card">
                <div className="facility-card__media">
                  <Image className="facility-card__photo" src={groupPhoto[card.group]} alt="" fill sizes="(max-width: 680px) 100vw, (max-width: 1180px) 50vw, 25vw" />
                  <span className={card.bookable ? "status-sticker" : "status-sticker status-sticker--muted"}>{card.bookable ? openLabel(card.openToday) : "Schedule pending"}</span>
                </div>
                <div className="facility-card__body">
                  <span className="facility-card__type">{groupDetail[card.group].type}</span>
                  <h3>{card.name}</h3>
                  <p className="facility-detail">{groupDetail[card.group].detail}</p>
                  <div className="facility-meta"><MapPin size={16} strokeWidth={1.5} /> {card.location}</div>
                  <div className="facility-card__footer">
                    <strong>{card.rateLabel}</strong>
                    {card.href ? <Link className="ink-button ink-button--small" href={card.href}>Reserve</Link> : <span className="facility-note">Ask facility staff</span>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="rules-strip"><motion.div className="rules-strip__tag" initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, ease }}>Good to know</motion.div><motion.div initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.08, ease }}><CalendarDays size={22} /><p><strong>Book in blocks.</strong> Weekday reservations use two-hour periods.</p></motion.div><motion.div initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.16, ease }}><Users size={22} /><p><strong>Campus-first.</strong> Student and staff access is verified at check-in.</p></motion.div><motion.div initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.24, ease }}><CheckCircle2 size={22} /><p><strong>Stay updated.</strong> Approved requests may need payment verification.</p></motion.div></section>
      </main>
      <footer className="site-footer site-footer--pile"><BallPile /><div className="site-footer__row"><p><strong>USP Reservations</strong> · Campus playbook</p><p>© {new Date().getFullYear()} USP Reservations · <Link href="/credits">Photo credits</Link></p></div></footer>
    </div>
  );
}