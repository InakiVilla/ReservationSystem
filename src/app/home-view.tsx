"use client";

import BrandHeader from "@/components/BrandHeader";
import HeroCourt from "@/components/motion/HeroCourt";
import CourtWall from "@/components/shop/CourtWall";
import SiteFooter from "@/components/shop/SiteFooter";
import type { CardSummary } from "@/lib/facility-summary";

export default function HomeView({ cards, isOffline, todayLabel }: { cards: CardSummary[]; isOffline: boolean; todayLabel: string }) {
  const openToday = cards.reduce((n, c) => n + (c.href ? c.openToday : 0), 0);
  return (
    <div className="home-page">
      <BrandHeader />
      <main>
        <HeroCourt openToday={openToday} />

        <section id="courts" className="courts" aria-labelledby="courts-title">
          <div className="wrap">
            <div className="section-head">
              <h2 id="courts-title" className="display">Pick a court</h2>
              <p>
                {isOffline
                  ? "Online booking is down right now. Check back soon, or ask facility staff to book."
                  : `Today is ${todayLabel}. Weekday blocks run 7 PM to 11 PM; weekends 9 AM to 11 PM.`}
              </p>
            </div>
            <CourtWall cards={cards} />
          </div>
        </section>

        <section className="hours" aria-labelledby="hours-title">
          <div className="wrap">
          <div className="section-head">
            <h2 id="hours-title" className="display">When courts are open</h2>
            <p>Every request is checked by campus staff before it becomes a pass.</p>
          </div>
          <div className="hours__grid">
          <div className="hours__table">
          <table>
            <thead>
              <tr><th scope="col">Days</th><th scope="col">Hours</th><th scope="col">Blocks</th></tr>
            </thead>
            <tbody>
              <tr><th scope="row">Monday to Friday</th><td>7:00 PM to 11:00 PM</td><td>2 blocks of 2 hours</td></tr>
              <tr><th scope="row">Saturday and Sunday</th><td>9:00 AM to 11:00 PM</td><td>2-hour blocks all day</td></tr>
              <tr><th scope="row">Football field</th><td>Not online yet</td><td>Ask facility staff</td></tr>
            </tbody>
          </table>
          </div>
          <div className="notes">
            <div><h3>Staff approve every request</h3><p>You send a request for a block. Campus staff approve it, usually the same day.</p></div>
            <div><h3>Pay at the facility desk</h3><p>If your court has a fee, pay within 48 hours of your request, and before your block. Staff approve after they see the payment.</p></div>
            <div><h3>Your pass gets you in</h3><p>Once approved, your booking becomes a pass with a QR code. Staff scan it at the door.</p></div>
          </div>
          </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
