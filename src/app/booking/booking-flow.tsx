"use client";

import { useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Clock3 } from "lucide-react";
import Link from "@/components/motion/TransitionLink";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import BrandHeader from "@/components/BrandHeader";
import { fireConfetti } from "@/components/motion/confetti";
import Sparks from "@/components/motion/Sparks";
import Image from "next/image";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Radio } from "@base-ui/react/radio";
import { CheckboxGroup } from "@base-ui/react/checkbox-group";
import { Checkbox } from "@base-ui/react/checkbox";
import NumberFlow from "@number-flow/react";
import { groupPhoto } from "@/lib/facility-art";
import type { AvailabilityRow, FacilityGroup, FacilityRow } from "@/lib/facility-summary";
import { formatPhp, timeRangeLabel } from "@/lib/format";
import { openPicks } from "@/lib/booking-picks";
import { priceQuote, type UserRole } from "@/lib/pricing";
import type { BookingDate } from "@/lib/time";
import { submitReservation } from "./actions";

const GROUPS: FacilityGroup[] = ["basketball", "volleyball", "pickleball", "football"];

const DISCOUNT_LABEL: Partial<Record<UserRole, string>> = {
  staff: "Staff rate",
  board: "Board",
  admin: "Facility desk",
};

type Line = { facility: FacilityRow; label: string; times: string; hours: number; subtotal: number };

type Receipt = { code: string; total: number; dateLabel: string; lines: Line[]; quote: ReturnType<typeof priceQuote>; hours: number };

function dateNote(d: BookingDate) {
  if (d.isToday) return "Today";
  return d.isWeekend ? "Weekend" : "Open";
}

function OrderSummary({
  title,
  dateLabel,
  lines,
  quote,
  hours,
  role,
  animated = false,
}: {
  title: string;
  dateLabel: string;
  lines: Line[];
  quote: ReturnType<typeof priceQuote>;
  hours: number;
  role: UserRole;
  animated?: boolean;
}) {
  return (
    <div className="w-full max-w-md mx-auto my-6 p-5 bg-white border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-left">
      <h3 className="font-bold text-lg mb-4">{title}</h3>
      <div className="mb-4 pb-4 border-b-2 border-dashed border-gray-300">
        <p className="font-mono-space text-sm font-bold text-gray-900 mb-3">{dateLabel}</p>
        <div className="flex flex-col gap-3">
          {lines.map((line, idx) => (
            <div key={line.facility.id} className={idx > 0 ? "pt-3 border-t border-dashed border-gray-200" : ""}>
              <div className="flex justify-between items-start gap-2">
                <div>
                  <p className="font-bold text-base text-gray-900">{line.label}</p>
                  <p className="text-base text-gray-600">
                    {line.times} ({line.hours} hrs)
                  </p>
                </div>
                <span className="font-mono-space text-sm font-bold text-gray-900 shrink-0">{formatPhp(line.subtotal)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-between items-center mb-2 font-mono-space text-sm">
        <span>Subtotal ({hours} hours)</span>
        <span>{formatPhp(quote.subtotal)}</span>
      </div>
      {quote.discount > 0 && (
        <div className="flex justify-between items-center mb-2 font-mono-space text-sm text-green-600 font-bold">
          <span>{DISCOUNT_LABEL[role] ?? "Discount"}</span>
          <span>-{formatPhp(quote.discount)}</span>
        </div>
      )}
      <div className="flex justify-between items-center mt-4 pt-4 border-t-2 border-dashed border-gray-300 font-bold text-xl">
        <span>Total due</span>
        {animated ? (
          <NumberFlow value={quote.total} format={{ style: "currency", currency: "PHP", minimumFractionDigits: 2 }} locales="en-US" />
        ) : (
          <span>{formatPhp(quote.total)}</span>
        )}
      </div>
    </div>
  );
}

export default function BookingFlow({
  role,
  dates,
  dateIso,
  initialGroup,
  facilities,
  availability,
}: {
  role: UserRole;
  dates: BookingDate[];
  dateIso: string;
  initialGroup: FacilityGroup;
  facilities: FacilityRow[];
  availability: AvailabilityRow[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const byGroup = (g: FacilityGroup) => facilities.filter((f) => f.type === g).sort((a, b) => a.sort - b.sort);
  const [group, setGroup] = useState<FacilityGroup>(initialGroup);
  const [courtId, setCourtId] = useState<string>(byGroup(initialGroup)[0]?.id ?? "");
  // facility id -> picked block start times (ISO)
  const [picked, setSelections] = useState<Record<string, string[]>>({});
  // Picks that someone else has since taken drop out on their own.
  const selections = openPicks(picked, availability);
  const [payMethod, setPayMethod] = useState<"desk" | "gcash">("desk");
  const [paymentRef, setPaymentRef] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const chosenDate = dates.find((d) => d.iso === dateIso) ?? dates[0];
  const courts = byGroup(group);
  const court = courts.find((c) => c.id === courtId) ?? courts[0];
  const isPickleball = group === "pickleball";

  const slots = availability
    .filter((r) => r.facility_id === court?.id && r.block_start && r.block_end && r.state !== "past" && r.state !== "closed")
    .sort((a, b) => (a.block_start! < b.block_start! ? -1 : 1));
  const endOf = (facilityId: string, start: string) =>
    availability.find((r) => r.facility_id === facilityId && r.block_start === start)?.block_end ?? start;

  const currentPicks = selections[court?.id ?? ""] ?? [];
  const lines: Line[] = Object.entries(selections)
    .filter(([, picks]) => picks.length > 0)
    .flatMap(([facilityId, picks]) => {
      const facility = facilities.find((f) => f.id === facilityId);
      if (!facility) return [];
      const ordered = [...picks].sort();
      return [
        {
          facility,
          label: facility.name,
          times: ordered.map((s) => timeRangeLabel(s, endOf(facilityId, s))).join(", "),
          hours: ordered.length * 2,
          subtotal: (facility.rate_php ?? 0) * ordered.length,
        },
      ];
    });
  const totalBlocks = lines.reduce((n, l) => n + l.hours / 2, 0);
  const quote = priceQuote(
    lines.flatMap((l) => Array.from({ length: l.hours / 2 }, () => ({ ratePhp: l.facility.rate_php }))),
    role,
  );
  const readyToReview = totalBlocks > 0;
  const dateLabel = `${chosenDate.day}, ${chosenDate.month} ${chosenDate.date}, ${chosenDate.year}`;

  const dateHref = (iso: string, g: FacilityGroup) => `/booking?facility=${g}&date=${iso}`;

  /** Clears the cart and offers Undo, so a stray tap does not lose someone's picks. */
  const clearWithUndo = (message: string, undo: () => void) => {
    const hadPicks = totalBlocks > 0;
    setSelections({});
    if (hadPicks) toast(message, { action: { label: "Undo", onClick: undo } });
  };

  const changeDate = (iso: string) => {
    if (iso === dateIso) return;
    const previous = { selections, dateIso };
    clearWithUndo("Your picks were cleared for the new date.", () => {
      setSelections(previous.selections);
      router.replace(dateHref(previous.dateIso, group), { scroll: false });
    });
    router.replace(dateHref(iso, group), { scroll: false });
  };

  const changeGroup = (next: FacilityGroup) => {
    if (next === group) return;
    const previous = { selections, group, courtId };
    clearWithUndo("Your picks were cleared for the new facility.", () => {
      setSelections(previous.selections);
      setGroup(previous.group);
      setCourtId(previous.courtId);
    });
    setGroup(next);
    setCourtId(byGroup(next)[0]?.id ?? "");
  };

  const setPicksFor = (facilityId: string, picks: string[]) => setSelections((prev) => ({ ...prev, [facilityId]: picks }));

  const submit = (origin: HTMLElement) => {
    const items = Object.entries(selections).flatMap(([facilityId, picks]) =>
      picks.map((start) => ({ facilityId, start, end: endOf(facilityId, start) })),
    );
    startTransition(async () => {
      // A desk payment has no reference; the desk marks it paid when the money arrives.
      const res = await submitReservation({ bookingDate: dateIso, items, paymentRef: payMethod === "gcash" ? paymentRef : undefined });
      if (res.ok) {
        fireConfetti(origin);
        setReceipt({ code: res.code, total: res.total, dateLabel, lines, quote, hours: totalBlocks * 2 });
        setSelections({});
        setPaymentRef("");
      } else {
        toast.error(res.error);
        router.refresh();
      }
    });
  };

  return (
    <div className="app-shell app-shell--cream">
      <BrandHeader />
      <main>
        <section className="booking-page-intro" data-reveal>
          <Link href="/" className="back-link"><ArrowLeft size={16} /> Back to courts</Link>
          <h1 id="booking-heading">Make your<br /><span>next move</span></h1>
          <p>Select a court, date, and open time block. Staff review every request before it is confirmed.</p>
        </section>

        <section className="booking-section booking-section--page" aria-labelledby="booking-heading">
          <aside className="booking-aside">
            <ol className="booking-steps">
              <li className="booking-steps__item booking-steps__item--active"><span>01</span> Pick a facility</li>
              <li className="booking-steps__item booking-steps__item--active"><span>02</span> Choose a date</li>
              <li className="booking-steps__item booking-steps__item--active"><span>03</span> Select a time</li>
              <li className={readyToReview ? "booking-steps__item booking-steps__item--active booking-steps__item--ready" : "booking-steps__item"}><span>04</span> Send for review</li>
            </ol>
            <p className="aside-note">{readyToReview ? "Your request has every required detail. Send it for staff review when you are ready." : "Pick available times to activate the final review step."}</p>
          </aside>

          <div className="booking-board">
            {receipt ? (
              <div className="request-success">
                <div className="success-mark"><Check size={38} strokeWidth={3.5} /></div>
                <p className="eyebrow">{receipt.code}</p>
                <h3>{role === "admin" ? "Confirmed. Your court is booked" : "Request sent. Staff will review it"}</h3>
                <OrderSummary title="Order Summary" dateLabel={receipt.dateLabel} lines={receipt.lines} quote={receipt.quote} hours={receipt.hours} role={role} />
                <div className="success-actions">
                  <Link className="ink-button" href="/passes">View my pass <ArrowRight size={17} /></Link>
                  <button className="ghost-button" onClick={() => setReceipt(null)}>Book another</button>
                </div>
                {receipt.total > 0 && <small>Staff will verify your payment before approving.</small>}
              </div>
            ) : (
              <>
                <div className="booking-board__topline">
                  <div><p className="step-number">01</p><h3>Choose a facility</h3></div>
                  <span className="booking-tip"><CheckCircle2 size={15} /> Availability updates live</span>
                </div>
                <RadioGroup aria-label="Facility" value={group} onValueChange={(v) => changeGroup(v as FacilityGroup)} className="facility-choice-row">
                  {GROUPS.map((g) => {
                    const first = byGroup(g)[0];
                    if (!first) return null;
                    const available = first.status === "available";
                    return (
                      <Radio.Root key={g} value={g} disabled={!available} nativeButton render={<button type="button" />} className="facility-choice">
                        <Image src={groupPhoto[g]} alt="" width={48} height={48} sizes="48px" className="facility-choice__thumb" />
                        <span>{g === "pickleball" ? "Pickleball" : first.name.replace(" Court", "").replace(" Field", "")}</span>
                        {!available && <small>Schedule pending</small>}
                        <Radio.Indicator keepMounted={false}>
                          <CheckCircle2 size={18} fill="#F5A93B" />
                        </Radio.Indicator>
                      </Radio.Root>
                    );
                  })}
                </RadioGroup>

                {isPickleball && (
                  <div className="mt-4 mb-2 animate-in fade-in slide-in-from-top-2 duration-300">
                    <p className="text-base font-bold text-gray-700 mb-2">Select specific court:</p>
                    <RadioGroup aria-label="Court" value={court?.id ?? ""} onValueChange={(v) => setCourtId(v as string)} className="court-row">
                      {courts.map((c, i) => {
                        const countOnThisCourt = (selections[c.id] ?? []).length;
                        return (
                          <Radio.Root key={c.id} value={c.id} nativeButton render={<button type="button" />} className="court-choice">
                            Court {i + 1}
                            {countOnThisCourt > 0 && <span className="court-choice__count">({countOnThisCourt})</span>}
                          </Radio.Root>
                        );
                      })}
                    </RadioGroup>
                  </div>
                )}

                <div className="board-divider" />

                <div className="booking-board__topline">
                  <div><p className="step-number">02</p><h3>Choose a date</h3></div>
                  <span className="date-month">{chosenDate.month} {chosenDate.year}</span>
                </div>
                <Sparks>
                  <RadioGroup aria-label="Date" value={dateIso} onValueChange={(v) => changeDate(v as string)} className="date-row p-2">
                    {dates.map((date) => (
                      <Radio.Root key={date.iso} value={date.iso} nativeButton render={<button type="button" />} className="date-tile relative z-0">
                        <span>{date.day}</span><strong>{date.date}</strong><small>{dateNote(date)}</small>
                      </Radio.Root>
                    ))}
                  </RadioGroup>
                </Sparks>

                <div className="board-divider" />

                <div className="booking-board__topline">
                  <div><p className="step-number">03</p><h3>Choose a time</h3></div>
                  <span className="booking-tip"><Clock3 size={15} /> Two-hour blocks</span>
                </div>
                <Sparks>
                  <CheckboxGroup aria-label="Time blocks" value={currentPicks} onValueChange={(v) => court && setPicksFor(court.id, v)} className="slot-stack">
                    {slots.length === 0 && <p className="filter-empty">No open blocks left on this date.</p>}
                    {slots.map((slot) => {
                      const start = slot.block_start!;
                      const open = slot.state === "open";
                      const stateLabel = slot.state === "held" ? "Held" : slot.state === "booked" ? "Booked" : slot.state === "blocked" ? "Closed" : "Open";
                      const meta = open
                        ? "2 hours"
                        : slot.state === "blocked"
                          ? "Closed for maintenance"
                          : "Unavailable · held by another request";
                      return (
                        <Checkbox.Root key={start} value={start} disabled={!open} nativeButton render={<button type="button" />} className="slot-choice">
                          <span className="slot-radio">
                            <Checkbox.Indicator>
                              <Check size={13} strokeWidth={4} />
                            </Checkbox.Indicator>
                          </span>
                          <strong>{timeRangeLabel(start, slot.block_end!)}</strong>
                          <small>{meta}</small>
                          <span className={open ? "slot-status slot-status--open" : "slot-status"}>{stateLabel}</span>
                        </Checkbox.Root>
                      );
                    })}
                  </CheckboxGroup>
                </Sparks>

                {readyToReview && (
                  <div className="mt-8 mb-6">
                    <OrderSummary title="Order Summary" dateLabel={dateLabel} lines={lines} quote={quote} hours={totalBlocks * 2} role={role} animated />
                    {quote.total > 0 && (
                      <div className="max-w-md mx-auto flex flex-col gap-4">
                        <RadioGroup aria-label="Payment method" value={payMethod} onValueChange={(v) => setPayMethod(v as "desk" | "gcash")} className="court-row">
                          <Radio.Root value="desk" nativeButton render={<button type="button" />} className="court-choice">Pay at the desk</Radio.Root>
                          <Radio.Root value="gcash" nativeButton render={<button type="button" />} className="court-choice">GCash</Radio.Root>
                        </RadioGroup>
                        {payMethod === "gcash" && (
                          <>
                            {/* shortcut: placeholder until the school's GCash QR image is provided */}
                            <div className="gcash-placeholder" role="img" aria-label="GCash QR code (placeholder)">GCash QR goes here</div>
                            <label className="auth-field">
                              <span>GCash reference number</span>
                              <input value={paymentRef} onChange={(e) => setPaymentRef(e.target.value)} maxLength={80} required />
                              <small className="text-sm text-gray-600">From your GCash receipt. Staff will verify it.</small>
                            </label>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className={readyToReview ? "request-bar request-bar--ready" : "request-bar"}>
                  <div>
                    <span>Ready for review</span>
                    <strong className="block truncate max-w-[250px] sm:max-w-[400px]">
                      {court?.name} · {chosenDate.day} {chosenDate.date} · {totalBlocks} {totalBlocks === 1 ? "block" : "blocks"}
                    </strong>
                  </div>
                  <button className="ink-button shrink-0" disabled={!readyToReview || pending || (quote.total > 0 && payMethod === "gcash" && !paymentRef.trim())} onClick={(e) => submit(e.currentTarget)}>
                    {pending ? "Sending" : "Send request"} <ArrowRight size={17} strokeWidth={3} />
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
