"use client";

import { useState, useEffect } from "react";
import { CalendarDays, CheckCircle2, Clock3, Download, MapPin, QrCode, ShieldCheck, Ticket } from "lucide-react";
import Link from "next/link";
import BrandHeader from "@/components/BrandHeader";

const qrCells = Array.from({ length: 81 }, (_, index) => index);

// Fallback data demonstrating the multi-court functionality!
const fallbackBookings = [
  {
    id: "USP-0826-184",
    facility: "Basketball Court",
    date: "THU, AUG 20",
    time: "7:00–9:00 PM",
    location: "ATHLETICS CENTER · L1",
    players: 10,
    status: "CONFIRMED",
    items: [{ label: "Main Court", time: "7:00–9:00 PM" }]
  },
  {
    id: "USP-0828-992",
    facility: "Pickleball Court",
    date: "SAT, AUG 22",
    time: "9:00–11:00 AM, 1:00–3:00 PM",
    location: "WEST CAMPUS",
    players: 8,
    status: "CONFIRMED",
    items: [
      { label: "Court 1", time: "9:00–11:00 AM" },
      { label: "Court 3", time: "1:00–3:00 PM" }
    ]
  }
];

// Expanded to 16 realistic filler rows!
const historyData = [
  { id: "USP-0812-027", day: "12", month: "AUG", facility: "Pickleball Court 1", details: "West Campus · 9:00–11:00 AM", status: "COMPLETED", statusClass: "status-sticker--sage bg-green-100 text-green-800" },
  { id: "USP-0805-492", day: "05", month: "AUG", facility: "Basketball Court", details: "Athletics Center · 6:00–8:00 PM", status: "COMPLETED", statusClass: "status-sticker--sage bg-green-100 text-green-800" },
  { id: "USP-0728-118", day: "28", month: "JUL", facility: "Volleyball Court", details: "Athletics Center · 7:00–9:00 PM", status: "CANCELLED", statusClass: "bg-red-100 text-red-800 border border-red-200" },
  { id: "USP-0720-884", day: "20", month: "JUL", facility: "Pickleball Court 2 & 3", details: "West Campus · 8:00–10:00 AM", status: "COMPLETED", statusClass: "status-sticker--sage bg-green-100 text-green-800" },
  { id: "USP-0714-331", day: "14", month: "JUL", facility: "Basketball Court", details: "Athletics Center · 5:00–7:00 PM", status: "COMPLETED", statusClass: "status-sticker--sage bg-green-100 text-green-800" },
  { id: "USP-0708-902", day: "08", month: "JUL", facility: "Pickleball Court 1", details: "West Campus · 10:00–12:00 PM", status: "COMPLETED", statusClass: "status-sticker--sage bg-green-100 text-green-800" },
  { id: "USP-0702-555", day: "02", month: "JUL", facility: "Volleyball Court", details: "Athletics Center · 2:00–4:00 PM", status: "COMPLETED", statusClass: "status-sticker--sage bg-green-100 text-green-800" },
  { id: "USP-0625-773", day: "25", month: "JUN", facility: "Pickleball Court 2", details: "West Campus · 9:00–11:00 AM", status: "CANCELLED", statusClass: "bg-red-100 text-red-800 border border-red-200" },
  { id: "USP-0618-112", day: "18", month: "JUN", facility: "Basketball Court", details: "Athletics Center · 7:00–9:00 PM", status: "COMPLETED", statusClass: "status-sticker--sage bg-green-100 text-green-800" },
  { id: "USP-0610-449", day: "10", month: "JUN", facility: "Pickleball Court 3", details: "West Campus · 4:00–6:00 PM", status: "COMPLETED", statusClass: "status-sticker--sage bg-green-100 text-green-800" },
  { id: "USP-0604-881", day: "04", month: "JUN", facility: "Volleyball Court", details: "Athletics Center · 6:00–8:00 PM", status: "COMPLETED", statusClass: "status-sticker--sage bg-green-100 text-green-800" },
  { id: "USP-0529-223", day: "29", month: "MAY", facility: "Basketball Court", details: "Athletics Center · 8:00–10:00 PM", status: "COMPLETED", statusClass: "status-sticker--sage bg-green-100 text-green-800" },
  { id: "USP-0522-667", day: "22", month: "MAY", facility: "Pickleball Court 1 & 2", details: "West Campus · 9:00–11:00 AM", status: "COMPLETED", statusClass: "status-sticker--sage bg-green-100 text-green-800" },
  { id: "USP-0515-334", day: "15", month: "MAY", facility: "Basketball Court", details: "Athletics Center · 5:00–7:00 PM", status: "CANCELLED", statusClass: "bg-red-100 text-red-800 border border-red-200" },
  { id: "USP-0508-998", day: "08", month: "MAY", facility: "Volleyball Court", details: "Athletics Center · 3:00–5:00 PM", status: "COMPLETED", statusClass: "status-sticker--sage bg-green-100 text-green-800" },
  { id: "USP-0502-115", day: "02", month: "MAY", facility: "Pickleball Court 3", details: "West Campus · 1:00–3:00 PM", status: "COMPLETED", statusClass: "status-sticker--sage bg-green-100 text-green-800" }
];

export default function Passes() {
  const [bookings, setBookings] = useState(fallbackBookings);
  const [activeId, setActiveId] = useState(fallbackBookings[0].id);
  
  // New State for Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  // Calculate total pages and slice the data for the current page
  const totalPages = Math.ceil(historyData.length / itemsPerPage);
  const currentHistoryPage = historyData.slice(
    (currentPage - 1) * itemsPerPage, 
    currentPage * itemsPerPage
  );

  // Read from local session memory when the page loads
  useEffect(() => {
    const saved = sessionStorage.getItem("demoBookings");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.length > 0) {
        setBookings(parsed);
        setActiveId(parsed[0].id);
      }
    }
  }, []);

  const activeBooking = bookings.find(b => b.id === activeId) || bookings[0];

  return (
    <div className="app-shell app-shell--cream">
      <BrandHeader />
      <main className="passes-page">
        <div className="page-heading">
          <div>
            <p className="eyebrow"><CheckCircle2 size={15} fill="currentColor" /> MY BOOKINGS</p>
            <h1>Ready when<br /><span>the whistle blows.</span></h1>
          </div>
          <p>Keep your confirmed passes close. Present this code at the Athletics Center when you arrive.</p>
        </div>

        {/* 1. UPCOMING RESERVATIONS SELECTOR */}
        <section className="mb-10">
          <div className="border-t-0.1 border-gray-200 pt-3 mb-4">
            <p className="font-jakarta font-bold text-sm text-gray-600 uppercase tracking-widest">
              Upcoming Reservations
            </p>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-2 hide-scrollbar snap-x pt-1">
            {bookings.map((booking) => (
              <button
                key={booking.id}
                onClick={() => setActiveId(booking.id)}
                className={`snap-start shrink-0 flex items-center gap-4 p-4 pr-10 rounded-xl border-2 text-left transition-all w-[calc(33%-11px)] min-w-[260px] ${
                  activeId === booking.id
                    ? "border-black bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] translate-y-[-2px]"
                    : "border-gray-200 bg-gray-50 hover:border-gray-400 hover:bg-white"
                }`}
              >
                <div className={`p-3 rounded-full shrink-0 ${activeId === booking.id ? "bg-amber-400" : "bg-gray-200"}`}>
                  <Ticket size={20} className={activeId === booking.id ? "text-black" : "text-gray-500"} />
                </div>
                <div>
                  <p className="font-mono-space text-[10px] uppercase font-bold text-gray-500 mb-1">{booking.date}</p>
                  <strong className="font-jakarta text-base leading-tight block mb-1">{booking.facility}</strong>
                  <p className="font-jakarta text-xs text-gray-600 line-clamp-1">{booking.time}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* 2. DYNAMIC PASS & ENTRY CODE */}
        <section className="passes-layout">
          <div className="pass-card">
            <div className="pass-card__top">
              <div>
                <p>USP RESERVATION PASS</p>
                <h2 className={activeBooking.facility.length > 20 ? "text-3xl" : activeBooking.facility.length > 15 ? "text-4xl" : "text-5xl"}>
                  {activeBooking.facility}
                </h2>
              </div>
              
              <span className="status-sticker !w-[110px] !h-[110px] !rounded-full !flex !flex-col !justify-center !items-center !leading-[1.1] !text-center !text-sm !font-bold !p-0 shrink-0">
                {activeBooking.status.split(" ").map((word, idx) => (
                  <span key={idx} className="block">{word}</span>
                ))}
              </span>
            </div>
            
            <div className="pass-card__details !flex !flex-col !gap-5 !mt-2">
              <div className="grid grid-cols-[160px_1fr] gap-x-4">
                <div>
                  <CalendarDays size={17} />
                  <span><small>DATE</small><strong>{activeBooking.date}</strong></span>
                </div>
                <div>
                  <MapPin size={17} />
                  <span><small>LOCATION</small><strong>{activeBooking.location}</strong></span>
                </div>
              </div>

              <div className="flex flex-col gap-4 pt-4 border-t border-dashed border-white/30">
                {(activeBooking.items || [{ label: activeBooking.facility, time: activeBooking.time }]).map((item, idx) => (
                  <div key={idx} className="grid grid-cols-[85px_1fr] gap-x-5 items-center">
                    <span className="font-mono-space text-[10px] tracking-wider font-bold bg-white/20 text-white px-2 py-1.5 rounded text-center block">
                      {item.label.toUpperCase()}
                    </span>
                    <strong className="leading-snug block text-sm">{item.time}</strong>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="pass-card__footer !grid !grid-cols-3 !items-end text-center !mt-auto">
              <span className="text-left pb-1">RESERVATION ID</span>
              <strong className="pb-1">{activeBooking.id}</strong>
              <div className="font-black text-2xl leading-[0.85] tracking-tighter text-gray-900 text-right -rotate-3">
                USP<br />PLAY
              </div>
            </div>
          </div>

          <aside className="qr-card">
            <div className="qr-card__heading">
              <div><p className="eyebrow">YOUR ENTRY CODE</p><h2>Scan at check-in.</h2></div>
              <QrCode size={27} />
            </div>
            <div className="qr-matrix" aria-label="Demo QR code visual">
              {qrCells.map((cell) => (
                <i key={cell} className={(cell * 13 + Math.floor(cell / 9) * 7) % 5 < 2 || [0, 1, 2, 9, 11, 18, 20, 60, 62, 72, 73, 74, 80].includes(cell) ? "qr-cell qr-cell--on" : "qr-cell"} />
              ))}
              <b className="qr-finder qr-finder--one" /><b className="qr-finder qr-finder--two" /><b className="qr-finder qr-finder--three" />
            </div>
            <p className="qr-caption"><ShieldCheck size={16} /> Present a valid school ID with your pass.</p>
            <button className="ghost-button ghost-button--full"><Download size={16} /> Save pass image</button>
            <small className="demo-disclaimer">Demo pass only — not scannable and not connected to a reservation system.</small>
          </aside>
        </section>

        {/* 3. STATIC BOOKING HISTORY (PAGINATED) */}
        <section className="booking-history mt-16 mb-24">
          <div className="history-heading">
            <div><p className="eyebrow">BOOKING HISTORY</p><h2>On your schedule.</h2></div>
            <Link href="/" className="text-action text-blue-600 font-bold hover:underline">Reserve another court →</Link>
          </div>
          
          <div className="flex flex-col gap-3 mt-4">
            {/* Map over currentHistoryPage instead of the full array! */}
            {currentHistoryPage.map((item) => (
              <div key={item.id} className="history-row !m-0">
                <span className="date-block">
                  <strong>{item.day}</strong>
                  <small>{item.month}</small>
                </span>
                
                <div>
                  <strong>{item.facility}</strong>
                  <p>{item.details}</p>
                </div>
                
                <span className={`status-sticker ${item.statusClass}`}>
                  {item.status}
                </span>
                
                <span className="history-id">
                  {item.id}
                </span>
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-200">
              <button 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-5 py-2.5 text-sm font-bold text-gray-700 bg-white border-2 border-gray-200 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 hover:border-gray-300 transition-all"
              >
                ← Previous
              </button>
              
              <span className="font-mono-space text-xs text-gray-500 font-bold uppercase tracking-widest">
                Page {currentPage} of {totalPages}
              </span>
              
              <button 
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-5 py-2.5 text-sm font-bold text-gray-700 bg-white border-2 border-gray-200 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 hover:border-gray-300 transition-all"
              >
                Next →
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}