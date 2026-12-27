"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Ban, CalendarDays, Check, ClipboardCheck, Clock3, Search, Undo2, X } from "lucide-react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import BrandHeader from "@/components/BrandHeader";
import { fireConfetti } from "@/components/motion/confetti";
import type { CalendarGrid } from "@/lib/calendar-grid";
import type { AuditEntry } from "@/lib/data/audit";
import type { BlockView } from "@/lib/data/facilities";
import type { AvailabilityRow, FacilityRow } from "@/lib/facility-summary";
import { formatPhp, timeRangeLabel } from "@/lib/format";
import { NO_ANSWER, noAnswer } from "@/lib/action-errors";
import { FILTERS, STATE_LABEL, dayLabel, filterQueue, type QueueFilter } from "@/lib/queue";
import type { PaymentStatus, QueueItem } from "@/lib/reservation-view";
import type { BookingDate } from "@/lib/time";
import BlockForm from "./block-form";
import NoteDialog from "./note-dialog";
import CourtsCalendar from "./courts-calendar";
import Pager from "@/components/Pager";
import { ping, useLiveReservations } from "@/lib/live-reservations";
import { adminCancelReservation, decideReservation, deleteBlock, setPaymentVerified, undoCheckIn } from "./actions";

const NAV = [
  { id: "overview", label: "Overview", Icon: ClipboardCheck },
  { id: "requests", label: "Reservations", Icon: CalendarDays },
  { id: "calendar", label: "Courts calendar", Icon: Clock3 },
] as const;

const PAGE_SIZE = 10;

const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  not_required: "Not required",
  unpaid: "Unpaid",
  submitted: "Submitted",
  verified: "Verified",
};

const AUDIT_LABEL: Record<string, string> = {
  "reservation.create": "Request created",
  "reservation.approve": "Request approved",
  "reservation.reject": "Request rejected",
  "reservation.cancel": "Request cancelled",
  "payment.verify": "Payment verified",
  "payment.unverify": "Payment marked unpaid",
  "block.create": "Court blocked",
  "block.delete": "Block removed",
  "reservation.expire": "Request expired",
  check_in: "Checked in",
  "check_in.undo": "Check-in undone",
};

const blockDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { timeZone: "Asia/Manila", weekday: "short", month: "short", day: "numeric" });

const auditTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default function AdminDesk({
  queue,
  facilities,
  availability,
  grid,
  audit,
  blocks,
  dates,
  dateIso,
}: {
  queue: QueueItem[];
  facilities: FacilityRow[];
  availability: AvailabilityRow[];
  grid: CalendarGrid;
  audit: AuditEntry[];
  blocks: BlockView[];
  dates: BookingDate[];
  dateIso: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [filter, setFilter] = useState<QueueFilter>("Pending");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [prefill, setPrefill] = useState<{ facilityId: string; start: string; n: number } | null>(null);
  const [notice, setNotice] = useState("Review requests and protect every open slot.");

  useLiveReservations(({ type, row }) => {
    if (type === "INSERT") {
      ping();
      toast(`New request ${row.code ?? ""}`.trim());
    }
    router.refresh();
  });

  const today = dates[0];
  const todayLabel = `${today.day} · ${today.month} ${today.date}, ${today.year}`;

  const pendingCount = queue.filter((r) => r.status === "pending").length;
  const [nowMs] = useState(() => Date.now());
  const nextCheckIn = queue
    .filter((r) => r.status === "approved")
    .flatMap((r) => r.items.map((i) => ({ r, i })))
    .filter(({ i }) => new Date(i.end).getTime() > nowMs)
    .sort((a, b) => a.i.start.localeCompare(b.i.start))[0];

  const visible = useMemo(() => filterQueue(queue, filter, query), [queue, filter, query]);
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  // A live refresh can shrink the list under the current page.
  const currentPage = Math.min(page, totalPages);
  const visiblePage = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const [rejecting, setRejecting] = useState<QueueItem | null>(null);
  const [cancelling, setCancelling] = useState<QueueItem | null>(null);
  // A paid court whose payment nobody has checked gets a second look before it becomes a pass.
  const [unpaid, setUnpaid] = useState<{ r: QueueItem; origin: HTMLElement } | null>(null);

  const run = (task: () => Promise<{ ok: boolean; error?: string }>, success: string, onOk?: () => void) =>
    startTransition(async () => {
      const res = await task().catch(noAnswer);
      if (res.ok) {
        onOk?.();
        setNotice(success);
        toast(success);
        router.refresh();
      } else {
        toast.error(res.error ?? "Something went wrong. Try again.");
        if (res.error === NO_ANSWER) return; // keep the page and an open note; a refresh would fail too
        // Someone else handled it first, most likely: close the question and show how things stand now.
        setRejecting(null);
        setCancelling(null);
        setUnpaid(null);
        router.refresh();
      }
    });

  /** Another booking with the same GCash reference: one receipt can't pay for two. */
  const sameRef = (r: QueueItem) => queue.find((o) => o.id !== r.id && o.paymentRef && o.paymentRef.replace(/\s/g, "") === r.paymentRef?.replace(/\s/g, ""))?.code;

  const doApprove = (r: QueueItem, origin?: HTMLElement | null, onOk?: () => void) =>
    run(() => decideReservation(r.id, "approved"), `Approved ${r.code}.`, () => {
      onOk?.();
      if (origin?.isConnected) fireConfetti(origin);
    });
  const approve = (r: QueueItem, origin: HTMLElement) =>
    r.totalPhp > 0 && r.paymentStatus !== "verified" ? setUnpaid({ r, origin }) : doApprove(r, origin);

  const reject = (r: QueueItem) => setRejecting(r);
  const confirmReject = (note: string) => {
    if (!rejecting) return;
    const r = rejecting;
    run(() => decideReservation(r.id, "rejected", note), `Rejected ${r.code}.`, () => setRejecting(null));
  };

  const confirmCancel = (note: string) => {
    if (!cancelling) return;
    const r = cancelling;
    run(() => adminCancelReservation(r.id, note), `Cancelled ${r.code}. The block is open again.`, () => setCancelling(null));
  };

  const pickRequest = (code: string) => {
    setFilter("All");
    setQuery("");
    setPage(Math.floor(Math.max(0, queue.findIndex((r) => r.code === code)) / PAGE_SIZE) + 1);
    setHighlight(code);
    setTimeout(() => document.getElementById(`req-${code}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
  };

  const pickOpen = (facilityId: string, start: string) => {
    setPrefill({ facilityId, start, n: (prefill?.n ?? 0) + 1 });
    setTimeout(() => document.getElementById("block")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  };

  const changeDate = (iso: string) => router.replace(`/admin?date=${iso}`, { scroll: false });

  // The rail marks whichever section is nearest the top of the screen.
  const [section, setSection] = useState<string>("overview");
  useEffect(() => {
    const els = NAV.map((n) => document.getElementById(n.id)).filter((el): el is HTMLElement => !!el);
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setSection(hit.target.id);
      },
      { rootMargin: "-20% 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="app-shell admin-shell">
      <BrandHeader />
      <main className="admin-page">
        <aside className="admin-rail">
          <h1>Facility desk</h1>
          <nav className="admin-nav" aria-label="Admin navigation">
            {NAV.map(({ id, label, Icon }) => (
              <a key={id} className={section === id ? "admin-nav__item admin-nav__item--active" : "admin-nav__item"} href={`#${id}`} aria-current={section === id ? "true" : undefined} onClick={() => setSection(id)}>
                <Icon size={18} /> {label} {id === "requests" && pendingCount > 0 && <b>{pendingCount}</b>}
              </a>
            ))}
          </nav>
        </aside>

        <section className="admin-content">
          <header className="admin-content__header" data-reveal>
            <div><p className="eyebrow">{todayLabel}</p><h2 id="overview">Reservation desk</h2></div>
            <div className="admin-search"><Search size={17} /><input aria-label="Search reservations" placeholder="Name, ID, day or GCash ref" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} /></div>
          </header>
          <p className="admin-notice">{notice}</p>

          <div className="stat-row">
            <article className="admin-stat"><span className="stat-icon stat-icon--yellow"><ClipboardCheck size={19} /></span><div><small>Awaiting review</small><strong>{pendingCount}</strong><p>Requests need a decision</p></div></article>
            <article className="admin-stat"><span className="stat-icon stat-icon--blue"><CalendarDays size={19} /></span><div><small>In the queue</small><strong>{queue.length}</strong><p>Reservations on file</p></div></article>
            <article className="admin-stat"><span className="stat-icon stat-icon--ink"><Clock3 size={19} /></span><div><small>Next check-in</small><strong>{nextCheckIn ? nextCheckIn.i.label : "—"}</strong><p>{nextCheckIn ? `${nextCheckIn.i.facilityName} · ${dayLabel(nextCheckIn.r.bookingDate)}` : "No confirmed visits yet"}</p></div></article>
          </div>

          <section id="requests" className="request-table-wrap">
            <div className="table-heading"><div><h3>Reservations</h3></div></div>
            <div className="reservation-filters" aria-label="Reservation status filters">
              {FILTERS.map((state) => (
                <button key={state} className={filter === state ? "reservation-filter reservation-filter--active" : "reservation-filter"} onClick={() => { setFilter(state); setPage(1); }} aria-pressed={filter === state}>
                  {state}<span>{state === "All" ? queue.length : queue.filter((r) => STATE_LABEL[r.status] === state).length}</span>
                </button>
              ))}
            </div>
            <div className="request-table">
              <div className="request-row request-row--header"><span>Request</span><span>Facility &amp; time</span><span>Payment</span><span>Status</span><span>Action</span></div>
              {visiblePage.map((r) => (
                <div className={highlight === r.code ? "request-row request-row--highlight" : "request-row"} key={r.id} id={`req-${r.code}`}>
                  <div><strong>{r.userName || "Unnamed"}</strong><p>{r.code} · {r.userRole}</p><p>Sent {auditTime(r.createdAt)}</p></div>
                  <div>
                    <strong>{[...new Set(r.items.map((i) => i.facilityName))].join(", ")}</strong>
                    <p>{dayLabel(r.bookingDate)} · {r.items.map((i) => i.label).join(", ")}</p>
                  </div>
                  <div>
                    <span className="payment-label">{PAYMENT_LABEL[r.paymentStatus]}{r.totalPhp > 0 ? ` · ${formatPhp(r.totalPhp)}` : ""}</span>
                    {r.paymentRef && <p className="payment-ref">GCash ref {r.paymentRef}{sameRef(r) && `, also on ${sameRef(r)}`}</p>}
                    {(r.paymentStatus === "unpaid" || r.paymentStatus === "submitted") && r.status !== "rejected" && r.status !== "cancelled" && (
                      <button className="reservation-filter" disabled={pending} onClick={() => run(() => setPaymentVerified(r.id, true), `Payment verified for ${r.code}.`)}>Mark paid</button>
                    )}
                    {r.paymentStatus === "verified" && (
                      <button className="reservation-filter" disabled={pending} onClick={() => run(() => setPaymentVerified(r.id, false), `Payment for ${r.code} marked unpaid.`)}>Undo paid</button>
                    )}
                  </div>
                  <span className={r.status === "approved" ? "admin-state admin-state--approved" : r.status === "rejected" || r.status === "cancelled" ? "admin-state admin-state--rejected" : "admin-state"}>{STATE_LABEL[r.status]}</span>
                  <div className="row-actions">
                    {r.status === "pending" && (
                      <>
                        <button className="approve-action" disabled={pending} onClick={(e) => approve(r, e.currentTarget)} aria-label={`Approve ${r.code}`}><Check size={17} /></button>
                        <button className="reject-action" disabled={pending} onClick={() => reject(r)} aria-label={`Reject ${r.code}`}><X size={17} /></button>
                      </>
                    )}
                    {r.status === "completed" && r.bookingDate === today.iso && (
                      <button className="reject-action" disabled={pending} onClick={() => run(() => undoCheckIn(r.id), `Check-in undone for ${r.code}.`)} aria-label={`Undo check-in for ${r.code}`} title="Undo check-in"><Undo2 size={17} /></button>
                    )}
                    {r.status === "approved" && (
                      <button className="reject-action" disabled={pending} onClick={() => setCancelling(r)} aria-label={`Cancel ${r.code}`} title="Cancel booking"><Ban size={17} /></button>
                    )}
                  </div>
                </div>
              ))}
              {visible.length === 0 && (
                <p className="filter-empty">
                  {query.trim() ? `No ${filter === "All" ? "" : `${filter.toLowerCase()} `}reservations match "${query.trim()}".` : filter === "Pending" ? "Nothing is waiting for a decision." : `No ${filter === "All" ? "" : `${filter.toLowerCase()} `}reservations yet.`}{" "}
                  {query.trim() && filter !== "All" && <button className="reservation-filter" onClick={() => { setFilter("All"); setPage(1); }}>Search all reservations</button>}
                </p>
              )}
            </div>
            <Pager page={currentPage} totalPages={totalPages} onPage={setPage} />
            <AlertDialog
              isOpen={!!unpaid}
              onOpenChange={(open) => !open && setUnpaid(null)}
              title={`${unpaid?.r.code ?? "This request"} isn't marked paid`}
              description={
                unpaid?.r.paymentStatus === "submitted"
                  ? `They sent GCash reference ${unpaid.r.paymentRef ?? ""} for ${formatPhp(unpaid.r.totalPhp)}. Check it first, or approve and collect it at the desk.`
                  : `Nobody has checked the ${formatPhp(unpaid?.r.totalPhp ?? 0)} payment yet. Approve only if they will pay at the desk.`
              }
              actionLabel="Approve anyway"
              actionVariant="primary"
              cancelLabel="Not yet"
              onAction={() => unpaid && doApprove(unpaid.r, unpaid.origin, () => setUnpaid(null))}
              isActionLoading={pending}
            />
            <NoteDialog
              key={`reject-${rejecting?.id ?? "none"}`}
              title={`Reject ${rejecting?.code ?? "request"}?`}
              subtitle="The block opens for others again."
              actionLabel="Reject request"
              isOpen={!!rejecting}
              isLoading={pending}
              onClose={() => setRejecting(null)}
              onSubmit={confirmReject}
            />
            <NoteDialog
              key={`cancel-${cancelling?.id ?? "none"}`}
              title={`Cancel ${cancelling?.code ?? "booking"}?`}
              subtitle={
                cancelling && cancelling.paymentStatus === "verified"
                  ? `The block opens for others again. ${cancelling.userName || "The requester"} already paid ${formatPhp(cancelling.totalPhp)}; refund them yourself. You can't undo this.`
                  : "The block opens for others again. You can't undo this."
              }
              actionLabel="Cancel booking"
              isOpen={!!cancelling}
              isLoading={pending}
              onClose={() => setCancelling(null)}
              onSubmit={confirmCancel}
            />
          </section>

          <CourtsCalendar grid={grid} dates={dates} dateIso={dateIso} onDateChange={changeDate} onPickRequest={pickRequest} onPickOpen={pickOpen} />

          <BlockForm
            key={prefill?.n ?? 0}
            facilities={facilities}
            availability={availability}
            dateIso={dateIso}
            initialFacilityId={prefill?.facilityId}
            initialStart={prefill?.start}
          />

          <section className="request-table-wrap" aria-labelledby="blocks-title">
            <div className="table-heading"><div><h3 id="blocks-title">Courts closed</h3></div></div>
            <div className="request-table">
              {blocks.length === 0 && <p className="filter-empty">No upcoming closures.</p>}
              {blocks.map((b) => (
                <div className="audit-row" key={b.id}>
                  <strong>{b.facilityName}</strong>
                  <span>{blockDay(b.start)} · {timeRangeLabel(b.start, b.end)}</span>
                  <span>{b.reason || "No reason given"}</span>
                  <button className="reservation-filter" disabled={pending} onClick={() => run(() => deleteBlock(b.id), `${b.facilityName} is open again then.`)}>
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="request-table-wrap">
            <div className="table-heading"><div><h3>Recent activity</h3></div></div>
            <div className="request-table">
              {audit.length === 0 && <p className="filter-empty">Nothing has happened yet.</p>}
              {audit.map((a) => (
                <div className="audit-row" key={a.id}>
                  <strong>{AUDIT_LABEL[a.action] ?? a.action}</strong>
                  <span>{a.code ?? ""}</span>
                  <span>{a.actorName}</span>
                  <span>{auditTime(a.createdAt)}</span>
                </div>
              ))}
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}
