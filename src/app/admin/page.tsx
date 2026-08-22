"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, ClipboardCheck, Clock3, MoreHorizontal, Search, X } from "lucide-react";
import BrandHeader from "@/components/BrandHeader";

type RequestState = "Pending" | "Approved" | "Rejected";
type FilterState = "All" | RequestState;

type QueueRequest = {
  id: string;
  person: string;
  role: string;
  facility: string;
  time: string;
  payment: string;
  state: RequestState;
  live: boolean;
  court?: number;
};

const seedRequests: QueueRequest[] = [
  { id: "USP-0820-184", person: "Alex Santos", role: "Student", facility: "Basketball Court", time: "Thu, Aug 20 · 7–9 PM", payment: "Pending", state: "Pending", live: false },
  { id: "USP-0821-089", person: "Jamie Reyes", role: "Staff", facility: "Volleyball Court", time: "Fri, Aug 21 · 9–11 PM", payment: "Not required", state: "Pending", live: false },
  { id: "USP-0822-041", person: "Morgan Cruz", role: "Student", facility: "Pickleball Court", time: "Sat, Aug 22 · 10 AM–12 PM", payment: "Not required", state: "Pending", live: false, court: 2 },
  { id: "USP-0817-116", person: "Rina Dela Cruz", role: "Student", facility: "Basketball Court", time: "Mon, Aug 17 · 7–9 PM", payment: "Verified", state: "Approved", live: false },
  { id: "USP-0816-052", person: "Theo Ramos", role: "Staff", facility: "Volleyball Court", time: "Sun, Aug 16 · 9–11 PM", payment: "Pending", state: "Rejected", live: false },
];

const courtFromBooking = (booking: { items?: { label: string }[] }) => {
  const label = booking.items?.find((item) => item.label.startsWith("Court"))?.label ?? "";
  const court = Number.parseInt(label.replace(/\D/g, ""), 10);
  return Number.isNaN(court) ? undefined : court;
};

const loadLiveRequests = (): QueueRequest[] => {
  try {
    const saved = JSON.parse(sessionStorage.getItem("demoBookings") || "[]") as {
      id: string; facility: string; date: string; time: string; status: string;
      person?: string; role?: string; items?: { label: string }[];
    }[];
    if (!Array.isArray(saved)) return [];
    return saved.map((booking) => ({
      id: booking.id,
      person: booking.person ?? "Guest Player",
      role: booking.role ?? "Guest",
      facility: booking.facility,
      time: `${booking.date} · ${booking.time}`,
      payment: String(booking.facility).toLowerCase().includes("pickleball") ? "Not required" : "Pending",
      state: booking.status === "CONFIRMED" ? "Approved" as const : booking.status === "DECLINED" ? "Rejected" as const : "Pending" as const,
      live: true,
      court: courtFromBooking(booking),
    }));
  } catch {
    return [];
  }
};

export default function Admin() {
  const [requests, setRequests] = useState<QueueRequest[]>(seedRequests);
  const [notice, setNotice] = useState("Review requests and protect every open slot.");
  const [filter, setFilter] = useState<FilterState>("All");
  const [query, setQuery] = useState("");

  // Pull in reservations submitted through the /booking flow (same browser tab).
  // Post-mount read keeps SSR markup stable; reading during render would break hydration.
  useEffect(() => {
    const live = loadLiveRequests();
    if (live.length === 0) return;
    const liveIds = new Set(live.map((request) => request.id));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRequests((current) => [...live, ...current.filter((request) => !liveIds.has(request.id))]);
  }, []);

  const now = new Date();
  const dateLabel = `${now.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase()} · ${now.toLocaleDateString("en-US", { month: "long" }).toUpperCase()} ${now.getDate()}, ${now.getFullYear()}`;

  const pendingCount = requests.filter((request) => request.state === "Pending").length;
  const nextCheckIn = requests.find((request) => request.state === "Approved");

  const visibleRequests = useMemo(() => {
    const q = query.trim().toLowerCase();
    return requests.filter((request) => {
      if (filter !== "All" && request.state !== filter) return false;
      if (!q) return true;
      return [request.id, request.person, request.facility].some((value) => value.toLowerCase().includes(q));
    });
  }, [requests, filter, query]);

  const updateRequest = (id: string, state: RequestState) => {
    setRequests((current) => current.map((request) => request.id === id ? { ...request, state } : request));

    // Keep live bookings in sync so /passes reflects the decision
    try {
      const saved = JSON.parse(sessionStorage.getItem("demoBookings") || "[]") as { id: string; status: string }[];
      if (Array.isArray(saved) && saved.some((booking) => booking.id === id)) {
        const status = state === "Approved" ? "CONFIRMED" : state === "Rejected" ? "DECLINED" : "PENDING REVIEW";
        sessionStorage.setItem("demoBookings", JSON.stringify(saved.map((booking) => booking.id === id ? { ...booking, status } : booking)));
        setNotice(`${state} ${id} — the visitor's pass now reads ${status}.`);
        return;
      }
    } catch {
      // fall through to demo notice
    }
    setNotice(`${state} ${id} in this frontend demo.`);
  };

  const filters: FilterState[] = ["All", "Pending", "Approved", "Rejected"];

  // Facility snapshot derived from the queue
  const findSlot = (facility: string, court?: number) =>
    requests.find((request) => {
      if (request.state === "Rejected") return false;
      if (court !== undefined) return request.facility.startsWith("Pickleball") && request.court === court;
      return request.facility === facility;
    });

  const slotCell = (request: QueueRequest | undefined, lateSlot: boolean) => {
    if (!request || (lateSlot && !/11\s*PM/.test(request.time))) {
      return <div className="schedule-slot schedule-slot--open">Open</div>;
    }
    return request.state === "Approved" ? (
      <div className="schedule-slot schedule-slot--confirmed">Confirmed<small>{request.id}</small></div>
    ) : (
      <div className="schedule-slot schedule-slot--held">Held<small>{request.id}</small></div>
    );
  };

  const scheduleRows: { label: string; court?: number }[] = [
    { label: "Basketball Court" },
    { label: "Volleyball Court" },
    { label: "Pickleball Court 1", court: 1 },
    { label: "Pickleball Court 2", court: 2 },
    { label: "Pickleball Court 3", court: 3 },
  ];

  return (
    <div className="app-shell admin-shell">
      <BrandHeader />
      <main className="admin-page">
        <aside className="admin-rail">
          <p className="admin-rail__label">USP FACILITY DESK</p>
          <h1>Good evening,<br /><span>Coach.</span></h1>
          <nav className="admin-nav" aria-label="Admin navigation">
            <a className="admin-nav__item admin-nav__item--active" href="#overview"><ClipboardCheck size={18} /> Overview</a>
            <a className="admin-nav__item" href="#requests"><CalendarDays size={18} /> Reservations <b>{pendingCount}</b></a>
            <a className="admin-nav__item" href="#calendar"><Clock3 size={18} /> Facility calendar</a>
          </nav>
          <div className="admin-rail__note"><span>DEMO MODE</span><p>Actions update only this browser session. No payment or reservation data is stored.</p></div>
        </aside>

        <section className="admin-content">
          <header className="admin-content__header">
            <div><p className="eyebrow">{dateLabel}</p><h2 id="overview">Reservation desk</h2></div>
            <div className="admin-search"><Search size={17} /><input aria-label="Search reservations" placeholder="Search reservation ID or name" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
          </header>
          <p className="admin-notice">{notice}</p>

          <div className="stat-row">
            <article className="admin-stat"><span className="stat-icon stat-icon--yellow"><ClipboardCheck size={19} /></span><div><small>AWAITING REVIEW</small><strong>{String(pendingCount).padStart(2, "0")}</strong><p>Requests need a decision</p></div></article>
            <article className="admin-stat"><span className="stat-icon stat-icon--blue"><CalendarDays size={19} /></span><div><small>IN THE QUEUE</small><strong>{String(requests.length).padStart(2, "0")}</strong><p>Reservations on file</p></div></article>
            <article className="admin-stat"><span className="stat-icon stat-icon--ink"><Clock3 size={19} /></span><div><small>NEXT CHECK-IN</small><strong>{nextCheckIn ? nextCheckIn.time.split("·").pop()?.trim() : "—"}</strong><p>{nextCheckIn?.facility ?? "No confirmed visits yet"}</p></div></article>
          </div>

          <section id="requests" className="request-table-wrap">
            <div className="table-heading"><div><p className="eyebrow">ACTION QUEUE</p><h3>Requests to review</h3></div></div>
            <div className="reservation-filters" aria-label="Reservation status filters">
              {filters.map((state) => (
                <button key={state} className={filter === state ? "reservation-filter reservation-filter--active" : "reservation-filter"} onClick={() => setFilter(state)} aria-pressed={filter === state}>{state}<span>{state === "All" ? requests.length : requests.filter((request) => request.state === state).length}</span></button>
              ))}
            </div>
            <div className="request-table">
              <div className="request-row request-row--header"><span>REQUEST</span><span>FACILITY &amp; TIME</span><span>PAYMENT</span><span>STATUS</span><span>ACTION</span></div>
              {visibleRequests.map((request) => (
                <div className="request-row" key={request.id}>
                  <div><strong>{request.person}</strong><p>{request.id} · {request.role}{request.live ? " · LIVE" : ""}</p></div>
                  <div><strong>{request.facility}</strong><p>{request.time}</p></div>
                  <span className="payment-label">{request.payment}</span>
                  <span className={request.state === "Approved" ? "admin-state admin-state--approved" : request.state === "Rejected" ? "admin-state admin-state--rejected" : "admin-state"}>{request.state}</span>
                  <div className="row-actions">
                    {request.state === "Pending" ? (
                      <>
                        <button className="approve-action" onClick={() => updateRequest(request.id, "Approved")} aria-label={`Approve ${request.id}`}><Check size={17} /></button>
                        <button className="reject-action" onClick={() => updateRequest(request.id, "Rejected")} aria-label={`Reject ${request.id}`}><X size={17} /></button>
                      </>
                    ) : (
                      <button className="more-action" onClick={() => updateRequest(request.id, "Pending")} aria-label={`Return ${request.id} to pending`}><MoreHorizontal size={20} /></button>
                    )}
                  </div>
                </div>
              ))}
              {visibleRequests.length === 0 && <p className="filter-empty">No {filter.toLowerCase()} reservations match this view.</p>}
            </div>
          </section>

          <section id="calendar" className="calendar-card">
            <div className="table-heading"><div><p className="eyebrow">FACILITY SNAPSHOT</p><h3>Tonight at a glance</h3></div></div>
            <div className="schedule-grid">
              <div className="schedule-head">FACILITY</div><div className="schedule-head">7:00 PM</div><div className="schedule-head">9:00 PM</div>
              {scheduleRows.map((row) => {
                const booked = findSlot(row.label, row.court);
                return (
                  <Fragment key={row.label}>
                    <div className="schedule-label">{row.label}</div>
                    {slotCell(booked, false)}
                    {slotCell(booked, true)}
                  </Fragment>
                );
              })}
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}
