"use client";

import { Button } from "@astryxdesign/core/Button";
import Link from "next/link";
import { useSessionUser } from "@/components/session-provider";

const BALLS = [
  { key: "basketball", src: "/balls/basketball-hero.webp" },
  { key: "pball", src: "/balls/pickleball-ball-hero.webp" },
  { key: "paddle", src: "/balls/paddle-hero.webp" },
  { key: "volleyball", src: "/balls/volleyball-hero.webp" },
] as const;

/**
 * The home poster. Its intro (balls fly in from their corners, the words rise, the header fades in) is CSS
 * in globals.css, not GSAP: on a slow phone the script takes seconds, and the poster stayed blank until then.
 */
export default function HeroCourt({ openToday }: { openToday: number }) {
  const user = useSessionUser();

  return (
    <section className="hero-court" aria-labelledby="hero-heading">
      {BALLS.map((b) => (
        <span key={b.key} className={`hero-court__ball hero-court__ball--${b.key}`} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.src} alt="" />
        </span>
      ))}
      <div className="hero-court__content">
        <h1 id="hero-heading" className="hero-court__title" aria-label="Book Your Court">
          <span className="hero-word"><span>Book</span></span> <span className="hero-word"><span>Your</span></span>
          <br />
          <span className="hero-word"><span>Court</span></span>
        </h1>
        <div className="hero-court__actions">
          {openToday > 0 && (
            <p className="hero-court__count">
              <b>{openToday}</b> {openToday === 1 ? "block" : "blocks"} open today
            </p>
          )}
          <span className="hero-court__buttons">
            <Button variant="primary" size="lg" label="Find a court" href="#courts" />
            {user ? (
              <Button variant="secondary" size="lg" label="See my bookings" href="/passes" as={Link} />
            ) : (
              <Button variant="secondary" size="lg" label="Sign up" href="/signup" as={Link} />
            )}
          </span>
        </div>
      </div>
    </section>
  );
}
