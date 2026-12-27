"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useGSAP } from "@gsap/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import NumberFlow from "@number-flow/react";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Button } from "@astryxdesign/core/Button";
import { MediaTheme } from "@astryxdesign/core/theme";
import BrandHeader from "@/components/BrandHeader";
import { LockInput } from "@/components/ui/lock-input";
import { WaveTransition } from "@/components/ui/wave-transition";
import CourtPhotos from "@/components/shop/CourtPhotos";
import { gsap, MOTION_OK } from "@/components/motion/gsap";
import { clearGrow, markLeftCourt } from "@/components/motion/court-grow";
import type { AvailabilityRow, FacilityGroup, FacilityRow } from "@/lib/facility-summary";
import { formatPhp } from "@/lib/format";
import { readDraft, saveDraft } from "@/lib/booking-draft";
import { limitReached, type HeldBlocks } from "@/lib/booking-limits";
import { closedPicks, openPicks } from "@/lib/booking-picks";
import { checkGcashRef } from "@/lib/payment";
import { useLiveAvailability } from "@/lib/live-availability";
import { priceQuote, type UserRole } from "@/lib/pricing";
import { SIGN_IN } from "@/lib/action-errors";
import { TZ, type BookingDate } from "@/lib/time";
import { submitReservation } from "./actions";

// Its WebGL engine loads with the first picked block. If it can't load, "Send without sliding" still works.
const SlideToSend = dynamic(
  () => import("@/components/liquid-glass/glass-slide-to-confirm").then((m) => m.GlassSlideToConfirm).catch(() => () => null),
  { ssr: false },
);

const CUT: Record<FacilityGroup, string> = {
  basketball: "/balls/basketball-hero.webp",
  volleyball: "/balls/volleyball-hero.webp",
  pickleball: "/balls/paddle-hero.webp",
  football: "/balls/soccer.webp",
};
const TITLE: Record<FacilityGroup, string> = { basketball: "Basketball", volleyball: "Volleyball", pickleball: "Pickleball", football: "Football" };
// Each court's form waves in its own tints (login uses the hero's blue and gold).
const WAVE: Record<FacilityGroup, [string, string, string]> = {
  basketball: ["#6a94ea", "#c8d8fb", "#f0a37a"],
  volleyball: ["#7cc4ad", "#d3e7e0", "#6a94ea"],
  pickleball: ["#e9c565", "#f3e4bd", "#9fd27a"],
  football: ["#24272f", "#6b7286", "#d3e7e0"],
};
const DISCOUNT_LABEL: Partial<Record<UserRole, string>> = { staff: "Staff rate", board: "Board", admin: "Facility desk" };

const neverChanges = () => () => {};

/** "Pickleball Court 2" -> "Court 2" */
const shortCourt = (name: string) => name.replace(/^.* (?=\d+$)/, "Court ");

const hm = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true });
const clock = (iso: string) => hm.format(new Date(iso)).split(" ") as [string, string];

/** The request may have arrived even though the answer didn't, so the page can't promise either way. */
const SEND_LOST = "Lost the connection. Your picks are saved. Check My bookings before you send again.";

type Receipt = { code: string; total: number; byDesk: boolean };

export default function BookingFlow({
  role,
  dates,
  dateIso,
  initialGroup,
  facilities,
  availability: initialAvailability,
  held,
  userId,
  gcashQr,
}: {
  role: UserRole;
  dates: BookingDate[];
  dateIso: string;
  initialGroup: FacilityGroup;
  facilities: FacilityRow[];
  availability: AvailabilityRow[];
  held: HeldBlocks;
  userId: string;
  /** Path of the school's GCash QR image. Without one, GCash is shown but can't be chosen. */
  gcashQr: string | null;
}) {
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const [sending, setSending] = useState<"slide" | "tap" | null>(null);
  const group = initialGroup;
  const courts = facilities.filter((f) => f.type === group).sort((a, b) => a.sort - b.sort);
  const [courtId, setCourtId] = useState<string>(courts[0]?.id ?? "");
  // facility id -> picked block start times (ISO); picks someone else has since taken drop out.
  const [picked, setPicked] = useState<Record<string, string[]>>({});
  /** Every change to the picks goes through here, so the copy in this tab never falls behind. */
  const pick = (next: Record<string, string[]>, date = dateIso) => {
    setPicked(next);
    saveDraft(window.sessionStorage, { userId, group: initialGroup, date }, next);
  };
  // After a reload, or signing in again: the picks from before. The server can't know them, so only once in the browser.
  const inBrowser = useSyncExternalStore(neverChanges, () => true, () => false);
  const [restored, setRestored] = useState(false);
  if (inBrowser && !restored) {
    setRestored(true);
    setPicked(readDraft(window.sessionStorage, { userId, group: initialGroup, date: dateIso }));
  }
  const [payMethod, setPayMethod] = useState<"desk" | "gcash">("desk");
  const [paymentRef, setPaymentRef] = useState("");
  const refInput = useRef<HTMLInputElement>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const timeLabel = (facilityId: string, start: string) => {
    const name = facilities.find((f) => f.id === facilityId)?.name ?? "";
    return `${clock(start).join(" ")}${group === "pickleball" ? ` (${shortCourt(name)})` : ""}`;
  };
  const availability = useLiveAvailability(initialAvailability, dateIso, !!sending || !!receipt, (before, after) => {
    // A picked block closed while this page was open: let go of the pick, and say so.
    const closed = closedPicks(openPicks(picked, before), after);
    if (closed.length === 0) return;
    const times = closed.map((c) => timeLabel(c.facilityId, c.start)).join(", ");
    toast.error(`${times} ${closed.length === 1 ? "is" : "are"} no longer open. Pick another time.`);
    const gone = new Set(closed.map((c) => `${c.facilityId}|${c.start}`));
    pick(Object.fromEntries(Object.entries(picked).map(([id, picks]) => [id, picks.filter((start) => !gone.has(`${id}|${start}`))])));
  });
  const selections = openPicks(picked, availability);
  const sendRef = useRef<HTMLDivElement>(null);
  // The done sheet keeps the last receipt while the wave carries it back out.
  const [shown, setShown] = useState<Receipt | null>(null);
  const [settled, setSettled] = useState(false); // wave finished: the form leaves the layout
  if (receipt && receipt !== shown) setShown(receipt);

  const chosenDate = dates.find((d) => d.iso === dateIso) ?? dates[0];
  const court = courts.find((c) => c.id === courtId) ?? courts[0];
  const isPickleball = group === "pickleball";
  const first = courts[0];

  const slots = availability
    .filter((r) => r.facility_id === court?.id && r.block_start && r.block_end && r.state !== "past" && r.state !== "closed")
    .sort((a, b) => (a.block_start! < b.block_start! ? -1 : 1));
  const endOf = (facilityId: string, start: string) =>
    availability.find((r) => r.facility_id === facilityId && r.block_start === start)?.block_end ?? start;
  const courtsOpenAt = (start: string) =>
    availability.filter((r) => r.block_start === start && r.state === "open" && courts.some((c) => c.id === r.facility_id)).length;

  const currentPicks = selections[court?.id ?? ""] ?? [];
  const items = Object.entries(selections).flatMap(([facilityId, picks]) => {
    const facility = facilities.find((f) => f.id === facilityId);
    return facility ? picks.map((start) => ({ facility, start })) : [];
  });
  const quote = priceQuote(items.map((i) => ({ ratePhp: i.facility.rate_php })), role);
  const blocks = items.length;
  const paid = quote.total > 0;

  // The header and page take this court's field; leaving marks the court so home can shrink back into it.
  // Layout effect: its cleanup runs before home's layout effects read the mark (a passive cleanup runs too late).
  useLayoutEffect(() => {
    document.documentElement.dataset.court = group;
    clearGrow();
    return () => {
      delete document.documentElement.dataset.court;
      markLeftCourt(group);
    };
  }, [group]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from(".sheet", { x: 120, autoAlpha: 0, duration: 1, ease: "expo.out" });
        gsap.from(".court-aside :is(h1, .court-aside__facts, .text-link)", { y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.06, ease: "power4.out", delay: 0.15 });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  // Keep the picked day visible in the strip (it scrolls sideways on phones).
  useEffect(() => {
    const strip = root.current?.querySelector<HTMLElement>(".days");
    const day = strip?.querySelector<HTMLElement>(".day:has(input:checked)");
    if (strip && day) strip.scrollLeft = day.offsetLeft - strip.offsetLeft - strip.clientWidth / 2 + day.clientWidth / 2;
  }, [dateIso]);

  // The strip hides its scrollbar, so when more days sit off to the right it nudges once to show it moves.
  const [moreDays, setMoreDays] = useState(false);
  useEffect(() => {
    const strip = root.current?.querySelector<HTMLElement>(".days");
    if (!strip) return;
    const check = () => setMoreDays(strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 4);
    check();
    strip.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    if (strip.scrollWidth > strip.clientWidth + 4 && window.matchMedia(MOTION_OK).matches) {
      const from = strip.scrollLeft;
      gsap.timeline({ delay: 0.9 }).to(strip, { scrollLeft: from + 56, duration: 0.45, ease: "power2.out" }).to(strip, { scrollLeft: from, duration: 0.6, ease: "elastic.out(1, 0.5)" });
    }
    // A mouse can drag the strip sideways like a phone swipe; a drag does not pick the day under it.
    let drag: { x: number; left: number; moved: boolean } | null = null;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      drag = { x: e.clientX, left: strip.scrollLeft, moved: false };
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 5) {
        drag.moved = true;
        strip.dataset.dragging = "";
      }
      if (drag.moved) strip.scrollLeft = drag.left - dx;
    };
    const up = () => {
      if (drag?.moved) strip.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); }, { capture: true, once: true });
      drag = null;
      delete strip.dataset.dragging;
    };
    strip.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      strip.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
      strip.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, []);

  const moreDaysClick = () => {
    const strip = root.current?.querySelector<HTMLElement>(".days");
    strip?.scrollBy({ left: strip.clientWidth * 0.8, behavior: "smooth" });
  };

  // A new day or court list slides in from the right.
  useGSAP(
    () => {
      if (!window.matchMedia(MOTION_OK).matches) return;
      gsap.from(".slots > li", { x: 40, autoAlpha: 0, duration: 0.7, stagger: 0.04, ease: "expo.out" });
    },
    { scope: root, dependencies: [dateIso, court?.id] },
  );

  const leave = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    if (!window.matchMedia(MOTION_OK).matches) return;
    event.preventDefault();
    gsap.to(".court-aside :is(h1, .court-aside__facts, .text-link, .court-shots)", { y: -16, autoAlpha: 0, duration: 0.3, stagger: 0.03 });
    gsap.to(".sheet", { x: "60vw", autoAlpha: 0, duration: 0.45, ease: "expo.in", onComplete: () => router.push("/#courts") });
  };

  const changeDate = (iso: string) => {
    if (iso === dateIso) return;
    const previous = { picked: selections, dateIso };
    pick({}, iso);
    if (blocks > 0)
      toast("Your picks were cleared for the new day.", {
        action: {
          label: "Undo",
          onClick: () => {
            pick(previous.picked, previous.dateIso);
            router.replace(`/booking?facility=${group}&date=${previous.dateIso}`, { scroll: false });
          },
        },
      });
    router.replace(`/booking?facility=${group}&date=${iso}`, { scroll: false });
  };

  const toggle = (start: string, on: boolean) => {
    if (!court) return;
    if (on && limit) return void toast.error(limit); // said now, not after sending
    const next = on ? [...currentPicks, start] : currentPicks.filter((s) => s !== start);
    pick({ ...selections, [court.id]: next });
  };

  /** Rejects when the request fails, so the slider springs back. */
  const submit = async (by: "slide" | "tap") => {
    const payload = items.map(({ facility, start }) => ({ facilityId: facility.id, start, end: endOf(facility.id, start) }));
    setSending(by);
    toast.dismiss(); // the slide ends over the toast, and hovering would keep an old error open
    // A desk payment has no reference; the desk marks it paid when the money arrives.
    const res = await submitReservation({ bookingDate: dateIso, items: payload, paymentRef: byGcash ? paymentRef : undefined }).catch(() => null);
    setSending(null);
    if (!res) {
      // No refresh here: with no connection it would swap this page for the browser's error page.
      toast.error(SEND_LOST, { duration: 10_000 });
      throw new Error(SEND_LOST);
    }
    if (!res.ok) {
      if (res.error === SIGN_IN.error) {
        toast.error("Please sign in again. Your picks are saved.");
        router.push(`/login?next=${encodeURIComponent(`/booking?facility=${group}&date=${dateIso}`)}`);
      } else {
        toast.error(res.error);
        router.refresh();
      }
      throw new Error(res.error);
    }
    setReceipt({ code: res.code, total: res.total, byDesk: !byGcash });
    pick({});
    setPaymentRef("");
  };

  const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
  const dayLabel = `${cap(chosenDate.day)} ${chosenDate.date} ${cap(chosenDate.month)}`;
  const timesLabel = items
    .map(({ facility, start }) => timeLabel(facility.id, start))
    .join(", ");
  const byGcash = paid && payMethod === "gcash";
  const refProblem = byGcash ? checkGcashRef(paymentRef) : null;
  const canSend = blocks > 0 && !refProblem;
  const limit = court ? limitReached(selections, court.id, held, role) : null;

  // The form leaves when a request is sent, and focus with it: move it to the answer, so it is also read out.
  const doneRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (receipt && settled) doneRef.current?.focus();
  }, [receipt, settled]);

  return (
    <div className="shop-page booking-page">
      <BrandHeader />
      <main className="booking" ref={root}>
        <aside className="court-aside">
          <Link className="text-link" href="/#courts" onClick={leave} data-own-motion>
            <ChevronLeft className="icon" strokeWidth={2.6} aria-hidden="true" /> All courts
          </Link>
          <h1 className="display" id="court-name">{TITLE[group]}</h1>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="court-aside__cut" src={CUT[group]} alt="" />
          <p className="court-aside__facts">
            {[...new Set(courts.map((c) => c.location))].join(", ")}
            <br />
            <strong>{first?.rate_php ? `₱${first.rate_php} per 2-hour block` : "Free for students and staff"}</strong>
          </p>
        </aside>

        <div className="sheet-wrap">
          <WaveTransition
            className={settled && receipt ? "sheet-wave is-settled" : "sheet-wave"}
            revealed={!!receipt}
            onFinish={setSettled}
            source={sendRef}
            palette={WAVE[group]}
            revealedContent={shown && (
            <section className="sheet sheet--done" aria-labelledby="done-title">
              <h2 id="done-title" className="display" tabIndex={-1} ref={doneRef}>{role === "admin" ? "Booked." : "Request sent."}</h2>
              <p className="done-code">
                Booking code <b>{shown.code}</b>
              </p>
              <p>
                {role === "admin"
                  ? "The court is yours. Your pass is ready."
                  : shown.total > 0
                    ? shown.byDesk
                      ? `Pay ${formatPhp(shown.total)} at the facility desk within 48 hours, and before your block. Staff approve it, then your pass appears in My bookings.`
                      : `Staff check your ${formatPhp(shown.total)} payment, then approve. Your pass appears in My bookings.`
                    : "Staff review it, usually the same day. Your pass appears in My bookings."}
              </p>
              <div className="done-actions">
                <Button variant="primary" size="lg" label="See my pass" href="/passes" as={Link} />
                <Button variant="ghost" size="lg" label="Book another block" onClick={() => setReceipt(null)} />
              </div>
            </section>
            )}
          >
            <form className="sheet" aria-labelledby="court-name" onSubmit={(e) => e.preventDefault()}>
              {isPickleball && (
                <fieldset className="step">
                  <legend><h2>Pick a court</h2></legend>
                  <div className="step__control">
                    <SegmentedControl label="Court" value={court?.id ?? ""} onChange={setCourtId} size="lg">
                      {courts.map((c) => {
                        const n = (selections[c.id] ?? []).length;
                        return <SegmentedControlItem key={c.id} value={c.id} label={`${shortCourt(c.name)}${n ? ` · ${n}` : ""}`} />;
                      })}
                    </SegmentedControl>
                  </div>
                </fieldset>
              )}

              <fieldset className="step">
                <legend><h2>Pick a day</h2></legend>
                <div className="days-wrap" data-more={moreDays || undefined}>
                <div className="days">
                  {dates.map((d) => (
                    <label key={d.iso} className="day">
                      <input type="radio" name="day" value={d.iso} checked={d.iso === dateIso} onChange={() => changeDate(d.iso)} />
                      <b>{d.day}</b>
                      <strong>{d.date}</strong>
                      <small>{d.isToday ? "Today" : d.isWeekend ? "Weekend" : cap(d.month)}</small>
                    </label>
                  ))}
                </div>
                {moreDays && (
                  <button type="button" className="days-more" onClick={moreDaysClick} aria-label="Show more days">
                    <ChevronRight size={20} strokeWidth={2.6} />
                  </button>
                )}
                </div>
              </fieldset>

              <fieldset className="step">
                <legend><h2>Pick a time</h2></legend>
                <p className="step__hint">Each block is 2 hours, up to 2 per court a day. Taken blocks update every few seconds.</p>
                {limit && slots.length > 0 && <p className="step__limit" role="status">{limit}</p>}
                {slots.length === 0 ? (
                  <p className="slots-empty">No blocks left on this day. Try another day.</p>
                ) : (
                  <ul className="slots">
                    {slots.map((slot) => {
                      const start = slot.block_start!;
                      const open = slot.state === "open";
                      const [from, ampm] = clock(start);
                      const left = isPickleball && open ? courtsOpenAt(start) : 0;
                      const status = open
                        ? left === 1
                          ? "Last court"
                          : left > 1
                            ? `${left} courts open`
                            : "Open"
                        : slot.state === "blocked"
                          ? "Closed for upkeep"
                          : slot.state === "held"
                            ? "On hold"
                            : "Taken";
                      return (
                        <li key={start}>
                          <label className={`slot${open ? "" : " is-taken"}${left === 1 ? " is-last" : ""}`}>
                            <input type="checkbox" name="time" value={start} disabled={!open} checked={currentPicks.includes(start)} onChange={(e) => toggle(start, e.target.checked)} />
                            <time dateTime={start}>
                              <b>
                                {from}
                                <small>{ampm}</small>
                              </b>
                              <span>until {clock(slot.block_end!).join(" ")}</span>
                            </time>
                            <span>{status}</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </fieldset>

              {paid && (
                <fieldset className="step">
                  <legend><h2>Pay</h2></legend>
                  <div className="step__control">
                    <SegmentedControl label="Payment method" value={payMethod} onChange={(v) => setPayMethod(v as "desk" | "gcash")} size="lg">
                      <SegmentedControlItem value="gcash" label={gcashQr ? "GCash" : "GCash (coming soon)"} isDisabled={!gcashQr} />
                      <SegmentedControlItem value="desk" label="Pay at the desk" />
                    </SegmentedControl>
                  </div>
                  {payMethod === "gcash" ? (
                    <div className="pay-gcash">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {gcashQr && <img className="pay-qr" src={gcashQr} alt="GCash QR code. Scan it in the GCash app to pay." />}
                      <LockInput
                        ref={refInput}
                        label="GCash reference number"
                        description="From your GCash receipt. Staff check it before approving."
                        value={paymentRef}
                        onChange={(e) => setPaymentRef(e.target.value.slice(0, 80))}
                        error={paymentRef.trim() ? (refProblem ?? undefined) : undefined}
                        inputMode="numeric"
                        required
                      />
                    </div>
                  ) : (
                    <p className="pay-desk">Pay at the facility desk within 48 hours, and before your block. Staff approve after they see the payment. Requests not approved in time are cancelled.</p>
                  )}
                  {quote.discount > 0 && (
                    <p className="pay-desk">
                      {DISCOUNT_LABEL[role] ?? "Discount"}: {formatPhp(quote.discount)} off {formatPhp(quote.subtotal)}.
                    </p>
                  )}
                </fieldset>
              )}

              {blocks > 0 && (
                <div className="send" ref={sendRef}>
                  <p>
                    {dayLabel} · {timesLabel}
                    <strong>
                      {paid ? (
                        <NumberFlow value={quote.total} format={{ style: "currency", currency: "PHP", maximumFractionDigits: 0 }} locales="en-PH" />
                      ) : (
                        "Free"
                      )}
                      {blocks > 1 && ` · ${blocks} blocks`}
                      {paid && (byGcash ? " by GCash" : " at the desk")}
                    </strong>
                    {refProblem && (
                      <button type="button" className="send__need" onClick={() => refInput.current?.focus()}>
                        Add your GCash reference number
                      </button>
                    )}
                  </p>
                  <div className="send__slide dark">
                    <SlideToSend
                      size="lg"
                      shimmer={false}
                      disabled={!canSend || sending === "tap"}
                      pendingLabel="Sending"
                      successLabel="Sent"
                      errorLabel="Not sent"
                      fillClassName="bg-(--field) text-(--on)"
                      onConfirm={() => submit("slide")}
                    >
                      Slide to send request
                    </SlideToSend>
                  </div>
                  <MediaTheme mode="dark">
                    {/* Two names, one button: a phone held sideways has no room for the slider (see shop.css). */}
                    {(["Send without sliding", "Send request"] as const).map((label) => (
                      <span key={label} className={label === "Send request" ? "send__short" : "send__plain"}>
                        <Button
                          variant="ghost"
                          label={label}
                          isDisabled={!canSend || sending === "slide"}
                          isLoading={sending === "tap"}
                          onClick={() => void submit("tap").catch(() => {})}
                        />
                      </span>
                    ))}
                  </MediaTheme>
                </div>
              )}
            </form>
          </WaveTransition>
          <CourtPhotos group={group} name={`${TITLE[group]} court`} />
        </div>
      </main>
    </div>
  );
}
