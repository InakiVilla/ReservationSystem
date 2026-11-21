"use client";

import { ArrowRight, CalendarDays, CheckCircle2, ChevronRight, MapPin, Users, Zap } from "lucide-react";
import Link from "@/components/motion/TransitionLink";
import { motion } from "motion/react";
import BrandHeader from "@/components/BrandHeader";
import HeroHeadline from "@/components/motion/HeroHeadline";
import HeroStickers from "@/components/motion/HeroStickers";
import Image from "next/image";
import FacilityFan from "@/components/motion/FacilityFan";
import StickerHeading from "@/components/motion/StickerHeading";
import BallPile from "@/components/motion/BallPile";
import GravityTrail from "@/components/motion/GravityTrail";
import { facilityArt, groupDetail, groupPhoto, trailPhotos } from "@/lib/facility-art";
import { openLabel, type CardSummary } from "@/lib/facility-summary";

const ease: [number, number, number, number] = [0.23, 1, 0.32, 1];

export default function HomeView({ cards }: { cards: CardSummary[] }) {
  return (
    <div className="app-shell">
      <BrandHeader />
      <main>
        <section className="hero-poster" aria-labelledby="hero-heading">
          <div className="poster-line poster-line--three" /><div className="poster-line poster-line--four" />
          <div className="poster-star poster-star--one">✦</div><div className="poster-star poster-star--two">✦</div>
          <div className="court-ring" aria-hidden="true" /><div className="corner-arc" aria-hidden="true" /><div className="halftone" aria-hidden="true" />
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
          <p className="hero-serial">USP · EST. 2026<br />CAMPUS PLAYBOOK</p>
        </section>

        <section id="facilities" className="facilities-section"><GravityTrail images={trailPhotos}>
          <motion.div className="section-intro section-intro--split" initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.6, ease }}><div><p className="eyebrow"><Zap size={15} fill="currentColor" /> PLAY YOUR WAY</p><h2>Choose your<br /><span><StickerHeading stickers={[facilityArt.basketball, facilityArt.volleyball, facilityArt.pickleball, facilityArt.football]}>home court.</StickerHeading></span></h2></div><div className="section-intro__aside"><p>Every booking follows campus operating hours. Weekday courts open from <strong>7:00 PM to 11:00 PM</strong>; weekend times depend on the facility.</p><figure className="intro-photo"><Image src="/photos/pickleball-night.jpg" alt="Pickleball court lit up at night" fill sizes="240px" /></figure></div></motion.div>
          <FacilityFan>
            {cards.map((card, index) => (
              <article key={card.group} className={`facility-card facility-card--${index + 1}`}>
                <div className="facility-card__media">{groupPhoto[card.group] && <Image className="facility-card__photo" src={groupPhoto[card.group]!} alt="" fill sizes="(max-width: 680px) 330px, (max-width: 980px) 340px, 300px" />}<img className="facility-card__art" src={facilityArt[card.group].src} alt="" /><span className={card.bookable ? "status-sticker" : "status-sticker status-sticker--muted"}>{card.bookable ? openLabel(card.openToday) : "Ask facility staff"}</span></div>
                <div className="facility-card__body"><div className="facility-card__heading"><p>{groupDetail[card.group].type}</p><h3>{card.name}</h3></div><p className="facility-detail">{groupDetail[card.group].detail}</p><div className="facility-meta"><MapPin size={15} /> {card.location}</div><div className="facility-card__footer"><strong>{card.rateLabel}</strong>{card.href ? <Link className="circle-arrow" href={card.href} aria-label={`Reserve ${card.name}`}><ArrowRight size={18} strokeWidth={3} /></Link> : <span className="facility-note">Ask facility staff</span>}</div></div>
              </article>
            ))}
          </FacilityFan>
          </GravityTrail>
        </section>

        <section className="rules-strip"><motion.div className="rules-strip__tag" initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, ease }}>GOOD TO KNOW</motion.div><motion.div initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.08, ease }}><CalendarDays size={22} /><p><strong>Book in blocks.</strong> Weekday reservations use two-hour periods.</p></motion.div><motion.div initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.16, ease }}><Users size={22} /><p><strong>Campus-first.</strong> Student and staff access is verified at check-in.</p></motion.div><motion.div initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.24, ease }}><CheckCircle2 size={22} /><p><strong>Stay updated.</strong> Approved requests may need payment verification.</p></motion.div></section>
      </main>
      <footer className="site-footer site-footer--pile"><BallPile /><div className="site-footer__row"><p><strong>USP RESERVATIONS</strong> · CAMPUS PLAYBOOK</p><p>© {new Date().getFullYear()} USP Reservations · <Link href="/credits">Photo credits</Link></p></div></footer>
    </div>
  );
}