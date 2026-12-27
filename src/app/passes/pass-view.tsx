"use client";

import { useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import BrandHeader from "@/components/BrandHeader";
import Pager from "@/components/Pager";
import { OriginDropdown } from "@/components/ui/origin-dropdown";
import { Stepper, type Step } from "@/components/ui/stepper";
import SiteFooter from "@/components/shop/SiteFooter";
import seal from "@/assets/web/uspf-seal.png";
import { useSessionUser } from "@/components/session-provider";
import { calendarEvents, googleCalendarUrl } from "@/lib/calendar";
import { noAnswer } from "@/lib/action-errors";
import { formatPhp, timeRangeLabel } from "@/lib/format";
import { useLiveReservations } from "@/lib/live-reservations";
import { TZ } from "@/lib/time";
import type { FacilityGroup } from "@/lib/facility-summary";
import { markSeen, readSeen } from "@/lib/seen-notices";
import { courtTimes, holdUntil, needsNotice, type ReservationStatus, type ReservationView } from "@/lib/reservation-view";
import { cancelReservation } from "./actions";

const PAGE_SIZE = 10;

const STATUS: Record<ReservationStatus, { label: string; tone: "ok" | "wait" | "off" }> = {
  pending: { label: "Waiting for staff", tone: "wait" },
  approved: { label: "Approved", tone: "ok" },
  completed: { label: "Checked in", tone: "ok" },
  rejected: { label: "Declined", tone: "off" },
  cancelled: { label: "Cancelled", tone: "off" },
};
const HEADLINE: Record<ReservationStatus, [string, string]> = {
  pending: ["Request sent", ""], // see waitingText: it names the deadline
  approved: ["You're booked", "Show this at the door. Staff scan the QR code to check you in."],
  completed: ["Checked in", "Have a good game."],
  rejected: ["Not approved", "Staff could not approve this request. Pick another block."],
  cancelled: ["Cancelled", "This block is open for others again."],
};
const CUT: Record<FacilityGroup, string> = {
  basketball: "/balls/basketball-hero.webp",
  volleyball: "/balls/volleyball-hero.webp",
  pickleball: "/balls/pickleball-ball-hero.webp",
  football: "/balls/soccer.webp",
};

const groupOf = (name: string): FacilityGroup =>
  /volley/i.test(name) ? "volleyball" : /pickle/i.test(name) ? "pickleball" : /foot|soccer/i.test(name) ? "football" : "basketball";
const courtName = (r: ReservationView) => {
  const names = [...new Set(r.items.map((i) => i.facilityName))];
  return names.length === 1 ? names[0] : names[0].replace(/ \d+$/, "") + "s";
};
const time = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true });
const longDay = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const shortDay = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
const neverChanges = () => () => {};
const deadline = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
/** "Pickleball Court 2" -> "Court 2" */
const shortCourt = (name: string) => name.replace(/^.* (?=\d+$)/, "Court ");
/** Times only for one court; "Court 1: 9:00 AM–1:00 PM" lines when a booking spans several. */
const timeLines = (r: ReservationView) => {
  const courts = courtTimes(r.items);
  return courts.length === 1 ? [courts[0].times] : courts.map((c) => `${shortCourt(c.court)}: ${c.times}`);
};
/** Matches expire_pending: undecided after 48 hours, or once it starts, the request is cancelled. */
const waitingText = (r: ReservationView) => {
  const at = new Date(holdUntil(r));
  const by = `${deadline.format(at)}, ${time.format(at)}`;
  if (r.totalPhp > 0 && r.paymentStatus === "unpaid")
    return `Pay ${formatPhp(r.totalPhp)} at the facility desk before ${by}, or the request is cancelled. Staff approve it after they see the payment.`;
  return `Staff review requests, usually the same day. Your QR code shows up here once it's approved. If that hasn't happened by ${by}, the request is cancelled and you can book again.`;
};
/** Staff's own words, or what happened when nobody answered in time (the scheduler writes "Expired: ..."). */
const endedBecause = (r: ReservationView) =>
  !r.decisionNote ? null : r.decisionNote.startsWith("Expired:") ? "Not approved in time, so it was cancelled." : `Staff: ${/[.!?]$/.test(r.decisionNote) ? r.decisionNote : `${r.decisionNote}.`}`;
const refundText = (r: ReservationView) =>
  r.paymentStatus === "verified" && r.totalPhp > 0 ? `You paid ${formatPhp(r.totalPhp)}. Ask the facility desk about your refund.` : null;
const dayOf = (iso: string, f: Intl.DateTimeFormat) => f.format(new Date(`${iso}T00:00:00Z`));

/** Where a pending request stands: sent, payment checked (paid courts), staff approval, pass ready. */
function approvalSteps(r: ReservationView): { steps: Step[]; current: number } {
  const paid = r.totalPhp > 0;
  const steps: Step[] = [
    { title: "Request sent", description: r.code },
    ...(paid ? [{ title: "Payment checked", description: "Staff confirm your GCash or desk payment" }] : []),
    { title: "Staff approval", description: "Usually the same day" },
    { title: "Pass ready", description: "Your QR code shows up here" },
  ];
  const current = paid && r.paymentStatus !== "verified" ? 1 : paid ? 2 : 1;
  return { steps, current };
}

/** Google opens one event at a time, so a booking with a gap gets an entry per stretch. The file holds them all. */
function calendarItems(r: ReservationView) {
  const events = calendarEvents(r.items);
  return [
    ...events.map((e) => ({
      id: `${e.title}-${e.start}`,
      label: events.length > 1 ? `Google: ${e.title}, ${timeRangeLabel(e.start, e.end)}` : "Google Calendar",
      onSelect: () => window.open(googleCalendarUrl(r.code, e, `${window.location.origin}/passes`), "_blank", "noopener"),
    })),
    { id: "ics", label: "Apple or Outlook", onSelect: () => window.open(`/passes/${r.id}/calendar`, "_self") },
  ];
}

export default function PassView({ upcoming, history, qrImages }: { upcoming: ReservationView[]; history: ReservationView[]; qrImages: Record<string, string> }) {
  const router = useRouter();
  const user = useSessionUser();
  const [pending, startTransition] = useTransition();
  const [activeId, setActiveId] = useState(upcoming[0]?.id);
  const [page, setPage] = useState(1);
  const [confirming, setConfirming] = useState(false);
  const [now] = useState(() => new Date());
  const passRef = useRef<HTMLElement>(null);
  useLiveReservations(({ row }) => {
    const before = upcoming.find((r) => r.id === row.id);
    if (before?.status === "pending" && row.status === "approved") toast.success(`${row.code} is approved. Your QR pass is ready.`);
    router.refresh();
  });

  const active = upcoming.find((r) => r.id === activeId) ?? upcoming[0];
  const all = [...upcoming, ...history];
  // Closed notices are remembered on this device, which the server can't see: so notices only show in the browser.
  const inBrowser = useSyncExternalStore(neverChanges, () => true, () => false);
  const [seen] = useState<string[]>(() => (typeof window === "undefined" ? [] : readSeen(window.localStorage)));
  const notices = inBrowser ? history.filter((r) => needsNotice(r, now) && !seen.includes(r.id)) : [];
  const totalPages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const rows = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const savePass = async () => {
    if (!passRef.current || !active) return;
    try {
      const node = passRef.current!;
      const { width, height } = node.getBoundingClientRect();
      // Exact size and no outer margin, or the export crops the bottom and paints the margin black.
      const url = await toPng(node, { pixelRatio: 2, width, height, style: { margin: "0" } });
      const a = document.createElement("a");
      a.href = url;
      a.download = `${active.code}.png`;
      a.click();
    } catch {
      toast.error("Could not save the image. Try again.");
    }
  };

  const cancel = () => {
    if (!active) return;
    startTransition(async () => {
      const res = await cancelReservation(active.id).catch(noAnswer);
      setConfirming(false);
      if (res.ok) {
        toast("Booking cancelled. The block is open for others again.");
        router.refresh();
      } else {
        toast.error(res.error ?? "Something went wrong. Try again.");
      }
    });
  };

  const first = active?.items[0];
  const group = first ? groupOf(first.facilityName) : null;

  return (
    <div className="shop-page bookings-page">
      <BrandHeader />
      <main className="mine wrap">
        <div className="section-head" data-reveal>
          <h1 className="display">My bookings</h1>
        </div>

        {notices.length > 0 && (
          <div className="mine-notices">
            {notices.map((r) => (
              <Banner
                key={r.id}
                status="warning"
                title={`${courtName(r)}, ${dayOf(r.bookingDate, shortDay)}: ${r.status === "rejected" ? "request declined" : "booking cancelled"}`}
                description={[timeLines(r).join(", ") + ".", endedBecause(r), refundText(r)].filter(Boolean).join(" ")}
                isDismissable
                dismissLabel="Close this notice"
                onDismiss={() => markSeen(window.localStorage, r.id)}
              />
            ))}
          </div>
        )}

        {!active || !first || !group ? (
          <section className="mine-empty" aria-labelledby="none-title">
            <h2 id="none-title" className="display">No upcoming bookings</h2>
            <p>Pick a court and send {all.length > 0 ? "a new" : "your first"} request. Your pass shows up here.</p>
            <Button variant="primary" size="lg" label="Find a court" href="/#courts" as={Link} />
          </section>
        ) : (
          <section className="mine-pass" aria-labelledby="pass-state">
            <div className="pass-intro">
              <h2 id="pass-state" className="display">{HEADLINE[active.status][0]}</h2>
              <p>{active.status === "pending" ? waitingText(active) : HEADLINE[active.status][1]}</p>
            </div>
            <article className="pass" data-court={group} data-status={active.status} ref={passRef} aria-label={`Court pass ${active.code}`}>
              <p className="pass__top">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={seal.src} alt="" />
                USP Reservations
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="pass__cut" src={CUT[group]} alt="" />
              <h3 className="display">{courtName(active)}</h3>
              <p className="pass__when">
                <strong>{time.format(new Date(first.start))}</strong>
                <span>
                  to {time.format(new Date(active.items[active.items.length - 1].end))} · {dayOf(active.bookingDate, longDay)}
                </span>
              </p>
              <dl className="pass__facts">
                <div><dt>Place</dt><dd>{[...new Set(active.items.map((i) => i.location))].join(", ")}</dd></div>
                {user && <div><dt>Booked by</dt><dd>{user.fullName}</dd></div>}
                <div><dt>Booking</dt><dd>{active.code}</dd></div>
                {active.items.length > 1 && <div><dt>{courtTimes(active.items).length > 1 ? "Courts" : "Times"}</dt><dd>{timeLines(active).map((line) => <span key={line} className="line">{line}</span>)}</dd></div>}
              </dl>
              {active.status === "approved" && qrImages[active.id] ? (
                <div className="plate">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={qrImages[active.id]} alt={`QR code for booking ${active.code}. Show it to staff at the door.`} />
                  <p><strong>Scan at the door</strong>{active.code} · bring your school ID.</p>
                </div>
              ) : active.status === "pending" ? (
                <div className="plate plate--steps">
                  <Stepper orientation="vertical" {...approvalSteps(active)} />
                </div>
              ) : null}
            </article>
            <div className="pass-actions">
              {active.status === "approved" && (
                <>
                  <Button variant="primary" size="lg" label="Save pass" onClick={savePass} />
                  <OriginDropdown className="pick-menu" trigger={<span>Add to calendar</span>} items={calendarItems(active)} />
                </>
              )}
              {(active.status === "pending" || active.status === "approved") && new Date(first.start) > now && (
                <Button variant="ghost" size="lg" label="Cancel booking" isDisabled={pending} onClick={() => setConfirming(true)} />
              )}
            </div>
            <AlertDialog
              isOpen={confirming}
              onOpenChange={setConfirming}
              title={`Cancel ${active.code}?`}
              description={["The block opens for others again. You can't undo this.", refundText(active)].filter(Boolean).join(" ")}
              actionLabel="Cancel booking"
              cancelLabel="Keep it"
              onAction={cancel}
              isActionLoading={pending}
            />
          </section>
        )}

        <section className="mine-all" aria-labelledby="all-title">
          <h2 id="all-title" className="display">All bookings</h2>
          {all.length === 0 ? (
            <p className="empty-note">Bookings you make show up here.</p>
          ) : (
            <ul className="rows">
              {rows.map((r) => {
                const g = groupOf(r.items[0]?.facilityName ?? "");
                const selectable = upcoming.some((u) => u.id === r.id);
                return (
                  <li key={r.id} className="row" aria-current={r.id === active?.id ? "true" : undefined}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={CUT[g]} alt="" />
                    <div>
                      <b>{courtName(r)}</b>
                      <span>{r.code}</span>
                      {(r.status === "rejected" || r.status === "cancelled") && [endedBecause(r), refundText(r)].map((t) => t && <span key={t} className="row__note">{t}</span>)}
                    </div>
                    <div><b>{dayOf(r.bookingDate, shortDay)}</b>{timeLines(r).map((line) => <span key={line} className="line">{line}</span>)}</div>
                    <span className={`status status--${STATUS[r.status].tone}`}>{STATUS[r.status].label}</span>
                    {selectable && r.id !== active?.id ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        label={r.status === "approved" ? "Pass" : "View"}
                        onClick={() => {
                          setActiveId(r.id);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                      />
                    ) : (
                      <span aria-hidden="true" />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <Pager page={page} totalPages={totalPages} onPage={setPage} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
