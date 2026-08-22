"use client";

import { useState, useEffect } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Clock3, Sparkles } from "lucide-react";
import Link from "next/link";
import BrandHeader from "@/components/BrandHeader";
import { facilities, facilityImages, type FacilityId } from "@/lib/facilities";
import { useUser } from "@/components/user-provider";

// --- 1. DATE GENERATOR ---
const generateDates = (numDays: number) => {
  const result = [];
  const today = new Date();
  
  for (let i = 0; i < numDays; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    
    const day = d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
    const month = d.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
    const year = d.getFullYear();
    const date = d.getDate().toString();
    
    let note = "Open";
    if (i === 0) note = "Today";
    else if (d.getDay() === 0 || d.getDay() === 6) note = "Weekend";

    result.push({ day, date, month, year, note });
  }
  return result;
};

const fallbackDates = [
  { day: "FRI", date: "21", month: "AUG", year: 2026, note: "Today" },
  { day: "SAT", date: "22", month: "AUG", year: 2026, note: "Weekend" },
  { day: "SUN", date: "23", month: "AUG", year: 2026, note: "Weekend" },
  { day: "MON", date: "24", month: "AUG", year: 2026, note: "Open" },
  { day: "TUE", date: "25", month: "AUG", year: 2026, note: "Open" },
];

// --- 2. HARDCODED SLOTS ---
const weekdaySlots = [
  { id: "wd-7", time: "7:00–9:00 PM", meta: "2 hours", locked: false },
  { id: "wd-9", time: "9:00–11:00 PM", meta: "2 hours", locked: false },
  { id: "wd-full", time: "7:00–11:00 PM", meta: "4 hours", locked: true } 
];

const weekendSlots = [
  { id: "we-9am", time: "9:00–11:00 AM", meta: "2 hours", locked: false },
  { id: "we-11am", time: "11:00 AM–1:00 PM", meta: "2 hours", locked: false },
  { id: "we-1pm", time: "1:00–3:00 PM", meta: "2 hours", locked: true }, 
  { id: "we-3pm", time: "3:00–5:00 PM", meta: "2 hours", locked: false },
  { id: "we-5pm", time: "5:00–7:00 PM", meta: "2 hours", locked: false },
  { id: "we-7pm", time: "7:00–9:00 PM", meta: "2 hours", locked: true }, 
  { id: "we-9pm", time: "9:00–11:00 PM", meta: "2 hours", locked: false },
];

// --- 3. MAIN COMPONENT ---
export default function BookingFlow({ initialFacilityId }: { initialFacilityId: FacilityId }) {
  const [dates, setDates] = useState(fallbackDates); 

  useEffect(() => {
    setDates(generateDates(15));
  }, []);

  const [facilityId, setFacilityId] = useState<FacilityId>(initialFacilityId);
  const [subCourtId, setSubCourtId] = useState<string>("court-1"); 
  const [dateIndex, setDateIndex] = useState(0);
  
  // NEW: Dictionary to store selections across multiple courts
  // Looks like: { "court-1": ["wd-7"], "court-2": ["wd-7", "wd-9"] }
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [submitted, setSubmitted] = useState(false);
  
  // Helper variables for selections
  const currentSlotIds = selections[subCourtId] || []; // Slots for the currently viewed court
  const totalSlotsCount = Object.values(selections).flat().length; // Total across all courts

  // Pricing Math
  const { role, discount } = useUser();
  const basePrice = 1000.00 * totalSlotsCount; 
  const discountAmount = basePrice * discount;
  const finalPrice = basePrice - discountAmount;

  // Formatting display names
  const chosenFacility = facilities.find((facility) => facility.id === facilityId) ?? facilities[0];
  const chosenDate = dates[dateIndex];
  const isWeekend = chosenDate.day === "SAT" || chosenDate.day === "SUN";
  const activeSlots = isWeekend ? weekendSlots : weekdaySlots;
  
  // Generate a clean summary of everything booked for the success screen
  const bookedSummary = Object.entries(selections)
    .filter(([_, slots]) => slots.length > 0)
    .map(([court, slots]) => {
      const courtLabel = facilityId === "pickleball" ? `Court ${court.split("-")[1]}` : chosenFacility.name;
      const timeLabels = activeSlots.filter(s => slots.includes(s.id)).map(s => s.time).join(", ");
      return `${courtLabel}: ${timeLabels}`;
    });
  
  const readyToReview = Boolean(facilityId && chosenDate && totalSlotsCount > 0);

  // Toggle function now explicitly targets the subCourtId in our dictionary
  const toggleSlot = (id: string) => {
    setSelections((prev) => {
      const courtSlots = prev[subCourtId] || [];
      return {
        ...prev,
        [subCourtId]: courtSlots.includes(id) 
          ? courtSlots.filter((slotId) => slotId !== id) 
          : [...courtSlots, id]
      };
    });
    setSubmitted(false);
  };

  return (
    <div className="app-shell app-shell--cream">
      <BrandHeader />
      <main>
        <section className="booking-page-intro">
          <Link href="/" className="back-link"><ArrowLeft size={16} /> Back to courts</Link>
          <p className="eyebrow"><Sparkles size={15} /> RESERVATION REQUEST</p>
          <h1>Make your<br /><span>next move.</span></h1>
          <p>Select a court, date, and open time block. Your request stays in this browser until a real reservation system is connected.</p>
        </section>
        
        <section className="booking-section booking-section--page" aria-labelledby="booking-heading">
          <aside className="booking-aside">
            <p className="eyebrow eyebrow--light">MAKE A REQUEST</p>
            <h2 id="booking-heading">Your game<br />starts <em>here.</em></h2>
            <ol className="booking-steps">
              <li className="booking-steps__item booking-steps__item--active"><span>01</span> Pick a facility</li>
              <li className="booking-steps__item booking-steps__item--active"><span>02</span> Choose a date</li>
              <li className="booking-steps__item booking-steps__item--active"><span>03</span> Select a time</li>
              <li className={readyToReview ? "booking-steps__item booking-steps__item--active booking-steps__item--ready" : "booking-steps__item"}><span>04</span> Send for review</li>
            </ol>
            <p className="aside-note">{readyToReview ? "Your request has every required detail. Send it to the demo review queue when you are ready." : "Pick available times to activate the final review step."}</p>
          </aside>
          
          <div className="booking-board">
            {submitted ? (
              <div className="request-success">
                <div className="success-mark"><Check size={38} strokeWidth={3.5} /></div>
                <p className="eyebrow">REQUEST IN DEMO QUEUE</p>
                <h3>Nice move. Your court request is ready for review.</h3>
                
                {/* THE ORDER SUMMARY CARD RENDERED ON SUCCESS */}
                <div className="w-full max-w-md mx-auto my-6 p-5 bg-white border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-left">
                  <h3 className="font-jakarta font-bold text-lg mb-1">Order Summary</h3>
                  
                  {/* Booking Details Breakdown */}
                  <div className="mb-4 pb-4 border-b-2 border-dashed border-gray-300">
                    <p className="font-mono-space text-sm font-bold text-gray-900 mb-3">
                      {chosenDate.day}, {chosenDate.month} {chosenDate.date}, {chosenDate.year}
                    </p>
                    
                    <div className="flex flex-col gap-3">
                      {Object.entries(selections)
                        .filter(([_, slots]) => slots.length > 0)
                        .map(([court, slots], idx) => {
                          const courtNum = court.split("-")[1];
                          const courtLabel = facilityId === "pickleball" ? `Pickleball Court ${courtNum}` : chosenFacility.name;
                          const timeLabels = activeSlots.filter(s => slots.includes(s.id)).map(s => s.time).join(", ");
                          const courtSubtotal = slots.length * 1000.00;

                          return (
                            <div key={court} className={idx > 0 ? "pt-3 border-t border-dashed border-gray-200" : ""}>
                              <div className="flex justify-between items-start gap-2">
                                <div>
                                  <p className="font-jakarta font-bold text-sm text-gray-900">{courtLabel}</p>
                                  <p className="font-jakarta text-xs text-gray-600">{timeLabels} ({slots.length * 2} hrs)</p>
                                </div>
                                <span className="font-mono-space text-sm font-bold text-gray-900 shrink-0">
                                  ₱{courtSubtotal.toFixed(2)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  {/* Financials */}
                  <div className="flex justify-between items-center mb-2 font-mono-space text-sm">
                    <span>Subtotal ({totalSlotsCount * 2} hours)</span>
                    <span>₱{basePrice.toFixed(2)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between items-center mb-2 font-mono-space text-sm text-green-600 font-bold">
                      <span>Discount ({role === "admin" ? "System Override" : role === "board" ? "Board Member" : "Staff Perk"})</span>
                      <span>-₱{discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center mt-4 pt-4 border-t-2 border-dashed border-gray-300 font-jakarta font-bold text-xl">
                    <span>Total Paid</span>
                    <span>₱{finalPrice.toFixed(2)}</span>
                  </div>
                </div>

                <div className="success-actions">
                  <Link className="ink-button" href="/passes">View demo pass <ArrowRight size={17} /></Link>
                  <button className="ghost-button" onClick={() => setSubmitted(false)}>Edit request</button>
                </div>
                <small>This is a frontend demo. No reservation has been sent.</small>
              </div>
            ) : (
              <>
                <div className="booking-board__topline">
                  <div><p className="step-number">01</p><h3>Choose a facility</h3></div>
                  <span className="booking-tip"><CheckCircle2 size={15} /> Availability shown live in this demo</span>
                </div>
                <div className="facility-choice-row">
                  {facilities.slice(0, 3).map((facility) => (
                    <button 
                      key={facility.id} 
                      onClick={() => { 
                        setFacilityId(facility.id);
                        setSubCourtId("court-1"); 
                        setSubmitted(false);
                        setSelections({}); // Wipe cart if they switch sports
                      }} 
                      className={facilityId === facility.id ? "facility-choice facility-choice--selected" : "facility-choice"}
                    >
                      <img src={facilityImages[facility.id]} alt="" />
                      <span>{facility.name.replace(" Court", "")}</span>
                      {facilityId === facility.id && <CheckCircle2 size={18} fill="#F5A93B" />}
                    </button>
                  ))}
                </div>

                {facilityId === "pickleball" && (
                  <div className="mt-4 mb-2 animate-in fade-in slide-in-from-top-2 duration-300">
                    <p className="font-jakarta text-sm font-bold text-gray-700 mb-2">Select specific court:</p>
                    <div className="flex gap-3">
                      {["court-1", "court-2", "court-3"].map((court) => {
                        const countOnThisCourt = (selections[court] || []).length;
                        
                        return (
                          <button
                            key={court}
                            onClick={() => {
                              setSubCourtId(court);
                              setSubmitted(false);
                              // We NO LONGER wipe selections here!
                            }}
                            className={`px-4 py-2 rounded-lg border-2 border-black font-mono-space text-sm font-bold transition-all ${
                              subCourtId === court
                                ? "bg-amber-400 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] translate-y-[-2px]"
                                : countOnThisCourt > 0 
                                  ? "bg-amber-100 hover:bg-amber-200" // Highlight subtly if it has items in cart
                                  : "bg-white hover:bg-gray-50"
                            }`}
                          >
                            Court {court.split("-")[1]} 
                            {/* The cart notification badge */}
                            {countOnThisCourt > 0 && <span className="ml-1 text-xs opacity-70">({countOnThisCourt})</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                
                <div className="board-divider" />
                
                <div className="booking-board__topline">
                  <div><p className="step-number">02</p><h3>Choose a date</h3></div>
                  <span className="date-month">{chosenDate.month} {chosenDate.year}</span>
                </div>
                <div className="date-row p-2">
                  {dates.map((date, index) => (
                    <button 
                      key={index} 
                      className={
                        dateIndex === index 
                          ? "date-tile date-tile--selected relative z-10" 
                          : "date-tile relative z-0"
                      } 
                      onClick={() => { 
                        setDateIndex(index); 
                        setSubmitted(false); 
                        setSelections({}); // Wipe cart if they switch days
                      }}
                    >
                      <span>{date.day}</span><strong>{date.date}</strong><small>{date.note}</small>
                    </button>
                  ))}
                </div>
                
                <div className="board-divider" />
                
                <div className="booking-board__topline">
                  <div><p className="step-number">03</p><h3>Choose a time</h3></div>
                  <span className="booking-tip"><Clock3 size={15} /> Two-hour blocks</span>
                </div>
                <div className="slot-stack">
                  {activeSlots.map((slot) => {
                    const isSelected = currentSlotIds.includes(slot.id);
                    
                    return (
                      <button 
                        key={slot.id} 
                        disabled={slot.locked} 
                        onClick={() => toggleSlot(slot.id)} 
                        className={slot.locked ? "slot-choice slot-choice--locked" : isSelected ? "slot-choice slot-choice--selected" : "slot-choice"}
                      >
                        <span className="slot-radio">
                          {isSelected && !slot.locked && <Check size={13} strokeWidth={4} />}
                        </span>
                        <strong>{slot.time}</strong>
                        <small>{slot.locked ? "Unavailable — overlaps a held slot" : slot.meta}</small>
                        {slot.locked ? <span className="slot-status">Held</span> : <span className="slot-status slot-status--open">Open</span>}
                      </button>
                    )
                  })}
                </div>

                {/* 3. THE ORDER SUMMARY UI */}
                {readyToReview && (
                  <div className="mt-8 mb-6 p-5 bg-white border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                    <h3 className="font-jakarta font-bold text-lg mb-4">Order Summary</h3>
                    
                    {/* NEW: Booking Details Breakdown with individual court totals */}
                    <div className="mb-5 pb-5 border-b-2 border-dashed border-gray-300">
                      <p className="font-mono-space text-sm font-bold text-gray-900 mb-3">
                        {chosenDate.day}, {chosenDate.month} {chosenDate.date}, {chosenDate.year}
                      </p>
                      
                      <div className="flex flex-col gap-3">
                        {Object.entries(selections)
                          .filter(([_, slots]) => slots.length > 0)
                          .map(([court, slots], idx) => {
                            const courtLabel = facilityId === "pickleball" ? `Pickleball Court ${court.split("-")[1]}` : chosenFacility.name;
                            const timeLabels = activeSlots.filter(s => slots.includes(s.id)).map(s => s.time).join(", ");
                            const courtSubtotal = slots.length * 1000.00;

                            return (
                              <div key={court} className={idx > 0 ? "pt-3 border-t border-dashed border-gray-200" : ""}>
                                <div className="flex justify-between items-start gap-2">
                                  <div>
                                    <p className="font-jakarta font-bold text-sm text-gray-900">{courtLabel}</p>
                                    <p className="font-jakarta text-xs text-gray-600">{timeLabels} ({slots.length * 2} hrs)</p>
                                  </div>
                                  <span className="font-mono-space text-sm font-bold text-gray-900 shrink-0">
                                    ₱{courtSubtotal.toFixed(2)}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>

                    {/* EXISTING: Financials */}
                    <div className="flex justify-between items-center mb-2 font-mono-space text-sm">
                      <span>Subtotal ({totalSlotsCount * 2} hours)</span>
                      <span>₱{basePrice.toFixed(2)}</span>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between items-center mb-2 font-mono-space text-sm text-green-600 font-bold">
                        <span>Discount ({role === "admin" ? "System Override" : role === "board" ? "Board Member" : "Staff Perk"})</span>
                        <span>-₱{discountAmount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center mt-4 pt-4 border-t-2 border-dashed border-gray-300 font-jakarta font-bold text-xl">
                      <span>Total</span>
                      <span>₱{finalPrice.toFixed(2)}</span>
                    </div>
                  </div>
                )}
                
                <div className={readyToReview ? "request-bar request-bar--ready" : "request-bar"}>
                  <div>
                    <span>STEP 04 · READY FOR REVIEW</span>
                    <strong className="block truncate max-w-[250px] sm:max-w-[400px]">
                      {chosenFacility.name} · {chosenDate.day} {chosenDate.date} · {totalSlotsCount} Slot(s)
                    </strong>
                  </div>
                  <button 
                    className="ink-button shrink-0" 
                    disabled={!readyToReview} 
                    onClick={() => {
                      const randomId = `USP-08${Math.floor(10 + Math.random() * 90)}-${Math.floor(100 + Math.random() * 900)}`;
                      
                      // 1. Build an array of individual court items for the receipt
                      const activeCourts = Object.entries(selections).filter(([_, slots]) => slots.length > 0);
                      const bookingItems = activeCourts.map(([court, slots]) => {
                        const courtNum = court.split("-")[1];
                        const courtLabel = facilityId === "pickleball" ? `Court ${courtNum}` : chosenFacility.name;
                        const timeLabels = activeSlots.filter(s => slots.includes(s.id)).map(s => s.time).join(", ");
                        return { label: courtLabel, time: timeLabels };
                      });

                      const allSelectedSlotIds = Array.from(new Set(Object.values(selections).flat()));
                      const finalTimeString = activeSlots.filter(s => allSelectedSlotIds.includes(s.id)).map(s => s.time).join(", ");

                      // 2. Build the main booking object
                      const newBooking = {
                        id: randomId,
                        facility: chosenFacility.name, // ALWAYS just "Pickleball Court" or "Basketball Court"
                        date: `${chosenDate.day}, ${chosenDate.month} ${chosenDate.date}`,
                        time: finalTimeString,
                        location: facilityId === "pickleball" ? "WEST CAMPUS" : "ATHLETICS CENTER",
                        players: facilityId === "basketball" ? 10 : (4 * activeCourts.length || 4),
                        status: role === "admin" ? "CONFIRMED" : "PENDING REVIEW",
                        person: role === "guest" ? "Guest Player" : role === "staff" ? "Staff Member" : role === "board" ? "Board Member" : "Facility Desk",
                        role: role === "guest" ? "Guest" : role.charAt(0).toUpperCase() + role.slice(1),
                        items: bookingItems // Save the array of specific courts here!
                      };

                      const existing = JSON.parse(sessionStorage.getItem("demoBookings") || "[]");
                      sessionStorage.setItem("demoBookings", JSON.stringify([newBooking, ...existing]));

                      setSubmitted(true);
                    }}
                  >
                    Send request <ArrowRight size={17} strokeWidth={3} />
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}