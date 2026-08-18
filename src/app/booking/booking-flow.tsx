"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Clock3, Sparkles } from "lucide-react";
import Link from "next/link";
import BrandHeader from "@/components/BrandHeader";
import { facilities, facilityImages, type FacilityId } from "@/lib/facilities";

const dates = [{ day: "WED", date: "19", month: "AUG", note: "Today" }, { day: "THU", date: "20", month: "AUG", note: "Open" }, { day: "FRI", date: "21", month: "AUG", note: "Open" }, { day: "SAT", date: "22", month: "AUG", note: "Weekend" }, { day: "SUN", date: "23", month: "AUG", note: "Weekend" }];
const timeSlots = [{ id: "seven", time: "7:00–9:00 PM", meta: "2 hours", locked: false }, { id: "nine", time: "9:00–11:00 PM", meta: "2 hours", locked: false }, { id: "full", time: "7:00–11:00 PM", meta: "4 hours · both slots", locked: true }];

export default function BookingFlow({ initialFacilityId }: { initialFacilityId: FacilityId }) {
  const [facilityId, setFacilityId] = useState<FacilityId>(initialFacilityId);
  const [dateIndex, setDateIndex] = useState(1);
  const [slotId, setSlotId] = useState("seven");
  const [submitted, setSubmitted] = useState(false);
  const chosenFacility = facilities.find((facility) => facility.id === facilityId) ?? facilities[0];
  const chosenDate = dates[dateIndex];
  const chosenSlot = timeSlots.find((slot) => slot.id === slotId) ?? timeSlots[0];
  const readyToReview = Boolean(facilityId && chosenDate && chosenSlot && !chosenSlot.locked);

  return <div className="app-shell app-shell--cream"><BrandHeader /><main>
    <section className="booking-page-intro"><Link href="/" className="back-link"><ArrowLeft size={16} /> Back to courts</Link><p className="eyebrow"><Sparkles size={15} /> RESERVATION REQUEST</p><h1>Make your<br /><span>next move.</span></h1><p>Select a court, date, and open time block. Your request stays in this browser until a real reservation system is connected.</p></section>
    <section className="booking-section booking-section--page" aria-labelledby="booking-heading"><aside className="booking-aside"><p className="eyebrow eyebrow--light">MAKE A REQUEST</p><h2 id="booking-heading">Your game<br />starts <em>here.</em></h2><ol className="booking-steps"><li className="booking-steps__item booking-steps__item--active"><span>01</span> Pick a facility</li><li className="booking-steps__item booking-steps__item--active"><span>02</span> Choose a date</li><li className="booking-steps__item booking-steps__item--active"><span>03</span> Select a time</li><li className={readyToReview ? "booking-steps__item booking-steps__item--active booking-steps__item--ready" : "booking-steps__item"}><span>04</span> Send for review</li></ol><p className="aside-note">{readyToReview ? "Your request has every required detail. Send it to the demo review queue when you are ready." : "Pick an available time to activate the final review step."}</p></aside>
      <div className="booking-board">{submitted ? <div className="request-success"><div className="success-mark"><Check size={38} strokeWidth={3.5} /></div><p className="eyebrow">REQUEST IN DEMO QUEUE</p><h3>Nice move. Your court request is ready for review.</h3><p><strong>{chosenFacility.name}</strong> · {chosenDate.day}, {chosenDate.month} {chosenDate.date} · {chosenSlot.time}</p><div className="success-actions"><Link className="ink-button" href="/passes">View demo pass <ArrowRight size={17} /></Link><button className="ghost-button" onClick={() => setSubmitted(false)}>Edit request</button></div><small>This is a frontend demo. No reservation has been sent.</small></div> : <>
        <div className="booking-board__topline"><div><p className="step-number">01</p><h3>Choose a facility</h3></div><span className="booking-tip"><CheckCircle2 size={15} /> Availability shown live in this demo</span></div>
        <div className="facility-choice-row">{facilities.slice(0, 3).map((facility) => <button key={facility.id} onClick={() => { setFacilityId(facility.id); setSubmitted(false); }} className={facilityId === facility.id ? "facility-choice facility-choice--selected" : "facility-choice"}><img src={facilityImages[facility.id]} alt="" /><span>{facility.name.replace(" Court", "")}</span>{facilityId === facility.id && <CheckCircle2 size={18} fill="#F5A93B" />}</button>)}</div>
        <div className="board-divider" /><div className="booking-board__topline"><div><p className="step-number">02</p><h3>Choose a date</h3></div><span className="date-month">AUGUST 2026</span></div><div className="date-row">{dates.map((date, index) => <button key={date.date} className={dateIndex === index ? "date-tile date-tile--selected" : "date-tile"} onClick={() => { setDateIndex(index); setSubmitted(false); }}><span>{date.day}</span><strong>{date.date}</strong><small>{date.note}</small></button>)}</div>
        <div className="board-divider" /><div className="booking-board__topline"><div><p className="step-number">03</p><h3>Choose a time</h3></div><span className="booking-tip"><Clock3 size={15} /> Two-hour blocks</span></div><div className="slot-stack">{timeSlots.map((slot) => <button key={slot.id} disabled={slot.locked} onClick={() => { setSlotId(slot.id); setSubmitted(false); }} className={slot.locked ? "slot-choice slot-choice--locked" : slotId === slot.id ? "slot-choice slot-choice--selected" : "slot-choice"}><span className="slot-radio">{slotId === slot.id && !slot.locked && <Check size={13} strokeWidth={4} />}</span><strong>{slot.time}</strong><small>{slot.locked ? "Unavailable — overlaps a held slot" : slot.meta}</small>{slot.locked ? <span className="slot-status">Held</span> : <span className="slot-status slot-status--open">Open</span>}</button>)}</div>
        <div className={readyToReview ? "request-bar request-bar--ready" : "request-bar"}><div><span>STEP 04 · READY FOR REVIEW</span><strong>{chosenFacility.name} · {chosenDate.day} {chosenDate.date} · {chosenSlot.time}</strong></div><button className="ink-button" disabled={!readyToReview} onClick={() => setSubmitted(true)}>Send request <ArrowRight size={17} strokeWidth={3} /></button></div>
      </>}</div>
    </section>
  </main></div>;
}
