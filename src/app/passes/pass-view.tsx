"use client";

import { useRef, useState, useTransition } from "react";
import { CalendarDays, CheckCircle2, Download, MapPin, QrCode, ShieldCheck, Ticket } from "lucide-react";
import Link from "@/components/motion/TransitionLink";
import { useRouter } from "next/navigation";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import BrandHeader from "@/components/BrandHeader";
import type { ReservationStatus, ReservationView } from "@/lib/reservation-view";
import { cancelReservation } from "./actions";

const PAGE_SIZE = 10;

const STATUS_LABEL: Record<ReservationStatus, string> = {
  pending: "Pending review",
  approved: "Confirmed",
  rejected: "Declined",
  cancelled: "Cancelled",
  completed: "Checked in",
};

const HISTORY_CLASS: Record<ReservationStatus, string> = {
  pending: "bg-amber-100 text-amber-900 border border-amber-200",
  approved: "status-sticker--sage bg-green-100 text-green-800",
  completed: "status-sticker--sage bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800 border border-red-200",
  cancelled: "bg-red-100 text-red-800 border border-red-200",
};

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

const parts = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return { day: String(d).padStart(2, "0"), month: MONTHS[m - 1], weekday: DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] };
};

const facilitySummary = (r: ReservationView) => {
  const names = [...new Set(r.items.map((i) => i.facilityName))];
  return names.length === 1 ? names[0] : names[0].replace(/ \d+$/, "") + "s";
};

export default function PassView({
  upcoming,
  history,
  qrImages,
}: {
  upcoming: ReservationView[];
  history: ReservationView[];
  qrImages: Record<string, string>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [activeId, setActiveId] = useState(upcoming[0]?.id);
  const [page, setPage] = useState(1);
  const passRef = useRef<HTMLElement>(null);

  const active = upcoming.find((r) => r.id === activeId) ?? upcoming[0];
  const totalPages = Math.max(1, Math.ceil(history.length / PAGE_SIZE));
  const historyPage = history.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const savePass = async () => {
    if (!passRef.current || !active) return;
    try {
      const url = await toPng(passRef.current, { pixelRatio: 2, backgroundColor: "#f5f7fa" });
      const a = document.createElement("a");
      a.href = url;
      a.download = `${active.code}.png`;
      a.click();
    } catch {
      toast.error("Could not save the image. Try again.");
    }
  };

  const confirmCancel = () => {
    if (!active) return;
    startTransition(async () => {
      const res = await cancelReservation(active.id);
      if (res.ok) {
        toast("Request cancelled.");
        router.refresh();
      } else {
        toast.error(res.error ?? "Something went wrong. Try again.");
      }
    });
  };

  return (
    <div className="app-shell app-shell--cream">
      <BrandHeader />
      <main className="passes-page">
        <div className="page-heading" data-reveal>
          <div>
            <p className="eyebrow"><CheckCircle2 size={15} fill="currentColor" /> My bookings</p>
            <h1>Ready when<br /><span>the whistle blows.</span></h1>
          </div>
          <p>Keep your confirmed passes close. Show your code at the facility desk when you arrive.</p>
        </div>

        {!active ? (
          <section className="mb-10">
            <div className="auth-card">
              <h2 className="font-bold text-xl">No bookings yet</h2>
              <p className="text-base text-gray-600">Pick a court and send your first request.</p>
              <Link href="/booking" className="ink-button">Reserve a court</Link>
            </div>
          </section>
        ) : (
          <>
            <section className="mb-10">
              <div className="border-t-0.1 border-gray-200 pt-3 mb-4">
                <p className="font-bold text-base text-gray-600">Upcoming reservations</p>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-2 hide-scrollbar snap-x pt-1">
                {upcoming.map((booking) => {
                  const p = parts(booking.bookingDate);
                  return (
                    <button
                      key={booking.id}
                      onClick={() => setActiveId(booking.id)}
                      className={`snap-start shrink-0 flex items-center gap-4 p-4 pr-10 rounded-xl border-2 text-left transition-all w-[calc(33%-11px)] min-w-[260px] ${
                        active.id === booking.id
                          ? "border-black bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] translate-y-[-2px]"
                          : "border-gray-200 bg-gray-50 hover:border-gray-400 hover:bg-white"
                      }`}
                    >
                      <div className={`p-3 rounded-full shrink-0 ${active.id === booking.id ? "bg-amber-400" : "bg-gray-200"}`}>
                        <Ticket size={20} className={active.id === booking.id ? "text-black" : "text-gray-500"} />
                      </div>
                      <div>
                        <p className="font-mono-space text-sm font-bold text-gray-500 mb-1">{p.weekday}, {p.month} {p.day}</p>
                        <strong className="text-base leading-tight block mb-1">{facilitySummary(booking)}</strong>
                        <p className="text-base text-gray-600 line-clamp-1">{booking.items.map((i) => i.label).join(", ")}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="passes-layout" ref={passRef}>
              <div className="pass-card">
                <div className="pass-card__top">
                  <div>
                    <p>USP RESERVATION PASS</p>
                    <h2 className={facilitySummary(active).length > 20 ? "text-3xl" : facilitySummary(active).length > 15 ? "text-4xl" : "text-5xl"}>
                      {facilitySummary(active)}
                    </h2>
                  </div>
                  <span className="status-sticker !w-[110px] !h-[110px] !rounded-full !flex !flex-col !justify-center !items-center !leading-[1.1] !text-center !text-sm !font-bold !p-0 shrink-0">
                    {STATUS_LABEL[active.status].split(" ").map((word, idx) => (
                      <span key={idx} className="block">{word}</span>
                    ))}
                  </span>
                </div>

                <div className="pass-card__details !flex !flex-col !gap-5 !mt-2">
                  <div className="grid grid-cols-[160px_1fr] gap-x-4">
                    <div>
                      <CalendarDays size={17} />
                      <span><small>Date</small><strong>{parts(active.bookingDate).weekday}, {parts(active.bookingDate).month} {parts(active.bookingDate).day}</strong></span>
                    </div>
                    <div>
                      <MapPin size={17} />
                      <span><small>Location</small><strong>{active.items[0]?.location}</strong></span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-4 pt-4 border-t border-dashed border-white/30">
                    {active.items.map((item, idx) => (
                      <div key={idx} className="grid grid-cols-[85px_1fr] gap-x-5 items-center">
                        <span className="font-mono-space text-sm font-bold bg-white/20 text-white px-2 py-1.5 rounded text-center block">
                          {item.facilityName.replace(/^Pickleball /, "").replace(" Court", "")}
                        </span>
                        <strong className="leading-snug block text-sm">{item.label}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pass-card__footer !grid !grid-cols-3 !items-end text-center !mt-auto">
                  <span className="text-left pb-1">Reservation ID</span>
                  <strong className="pb-1">{active.code}</strong>
                  <div className="font-black text-2xl leading-[0.85] tracking-tighter text-gray-900 text-right -rotate-3">
                    USP<br />PLAY
                  </div>
                </div>
              </div>

              <aside className="qr-card">
                <div className="qr-card__heading">
                  <div><p className="eyebrow">Your entry code</p><h2>Scan at check-in.</h2></div>
                  <QrCode size={27} />
                </div>
                {qrImages[active.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="qr-svg" src={qrImages[active.id]} alt={`QR code for ${active.code}`} />
                ) : (
                  <p className="qr-caption">Your code appears once staff approve this request.</p>
                )}
                <p className="qr-caption"><ShieldCheck size={16} /> Present a valid school ID with your pass.</p>
                <button className="ghost-button ghost-button--full" onClick={savePass}><Download size={16} /> Save pass image</button>
                {(active.status === "pending" || active.status === "approved") && (
                  <AlertDialog.Root>
                    <AlertDialog.Trigger className="text-action text-sm font-bold underline" disabled={pending}>
                      Cancel request
                    </AlertDialog.Trigger>
                    <AlertDialog.Portal>
                      <AlertDialog.Backdrop className="confirm-dialog__backdrop" />
                      <AlertDialog.Popup className="confirm-dialog">
                        <AlertDialog.Title>Cancel {active.code}</AlertDialog.Title>
                        <AlertDialog.Description>The time will be freed for others.</AlertDialog.Description>
                        <div className="confirm-dialog__actions">
                          <AlertDialog.Close className="ghost-button">Keep it</AlertDialog.Close>
                          <AlertDialog.Close className="ink-button" onClick={confirmCancel}>
                            Cancel booking
                          </AlertDialog.Close>
                        </div>
                      </AlertDialog.Popup>
                    </AlertDialog.Portal>
                  </AlertDialog.Root>
                )}
              </aside>
            </section>
          </>
        )}

        <section className="booking-history mt-16 mb-24">
          <div className="history-heading">
            <div><p className="eyebrow">Booking history</p><h2>On your schedule.</h2></div>
            <Link href="/booking" className="text-action text-blue-600 font-bold hover:underline">Reserve another court →</Link>
          </div>

          {history.length === 0 ? (
            <p className="filter-empty">Past bookings show up here.</p>
          ) : (
            <div className="flex flex-col gap-3 mt-4">
              {historyPage.map((item) => {
                const p = parts(item.bookingDate);
                return (
                  <div key={item.id} className="history-row !m-0">
                    <span className="date-block"><strong>{p.day}</strong><small>{p.month}</small></span>
                    <div>
                      <strong>{facilitySummary(item)}</strong>
                      <p>{item.items[0]?.location} · {item.items.map((i) => i.label).join(", ")}</p>
                    </div>
                    <span className={`status-sticker ${HISTORY_CLASS[item.status]}`}>{STATUS_LABEL[item.status]}</span>
                    <span className="history-id">{item.code}</span>
                  </div>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-200">
              <button
                onClick={() => setPage((n) => Math.max(1, n - 1))}
                disabled={page === 1}
                className="px-5 py-2.5 text-sm font-bold text-gray-700 bg-white border-2 border-gray-200 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 hover:border-gray-300 transition-all"
              >
                ← Previous
              </button>
              <span className="font-mono-space text-sm text-gray-500 font-bold">Page {page} of {totalPages}</span>
              <button
                onClick={() => setPage((n) => Math.min(totalPages, n + 1))}
                disabled={page === totalPages}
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
