import { CalendarDays, CheckCircle2, Clock3, Download, MapPin, QrCode, ShieldCheck } from "lucide-react";
import Link from "next/link";
import BrandHeader from "@/components/BrandHeader";

const qrCells = Array.from({ length: 81 }, (_, index) => index);

export default function Passes() {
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

        <section className="passes-layout">
          <div className="pass-card">
            <div className="pass-card__top">
              <div><p>USP RESERVATION PASS</p><h2>Basketball<br />Court</h2></div>
              <span className="status-sticker">CONFIRMED</span>
            </div>
            <div className="pass-card__details">
              <div><CalendarDays size={17} /><span><small>DATE</small><strong>THU, AUG 20</strong></span></div>
              <div><Clock3 size={17} /><span><small>TIME</small><strong>7:00–9:00 PM</strong></span></div>
              <div><MapPin size={17} /><span><small>LOCATION</small><strong>ATHLETICS CENTER · L1</strong></span></div>
            </div>
            <div className="pass-card__footer"><span>RESERVATION ID</span><strong>USP-0826-184</strong><span>2 PLAYERS</span></div>
            <div className="pass-corner-mark">USP<br />PLAY</div>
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

        <section className="booking-history">
          <div className="history-heading">
            <div><p className="eyebrow">BOOKING HISTORY</p><h2>On your schedule.</h2></div>
            <Link href="/booking" className="text-action">Reserve another court →</Link>
          </div>
          <div className="history-row">
            <span className="date-block"><strong>12</strong><small>AUG</small></span>
            <div><strong>Pickleball Court</strong><p>West Campus · 9:00–11:00 AM</p></div>
            <span className="status-sticker status-sticker--sage">COMPLETED</span>
            <span className="history-id">USP-0812-027</span>
          </div>
        </section>
      </main>
    </div>
  );
}
