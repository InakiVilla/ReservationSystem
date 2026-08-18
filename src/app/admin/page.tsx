"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Check, ChevronDown, ClipboardCheck, Clock3, MoreHorizontal, Search, X } from "lucide-react";
import BrandHeader from "@/components/BrandHeader";

type RequestState = "Pending" | "Approved" | "Rejected";
type FilterState = "All" | RequestState;

const initialRequests = [
  { id: "USP-0820-184", person: "Alex Santos", role: "Student", facility: "Basketball Court", time: "Thu, Aug 20 · 7–9 PM", payment: "Pending", state: "Pending" as RequestState },
  { id: "USP-0821-089", person: "Jamie Reyes", role: "Staff", facility: "Volleyball Court", time: "Fri, Aug 21 · 9–11 PM", payment: "Not required", state: "Pending" as RequestState },
  { id: "USP-0822-041", person: "Morgan Cruz", role: "Student", facility: "Pickleball Court", time: "Sat, Aug 22 · 10–12 PM", payment: "Pending", state: "Pending" as RequestState },
  { id: "USP-0817-116", person: "Rina Dela Cruz", role: "Student", facility: "Basketball Court", time: "Mon, Aug 17 · 7–9 PM", payment: "Verified", state: "Approved" as RequestState },
  { id: "USP-0816-052", person: "Theo Ramos", role: "Staff", facility: "Volleyball Court", time: "Sun, Aug 16 · 9–11 PM", payment: "Pending", state: "Rejected" as RequestState },
];

export default function Admin() {
  const [requests, setRequests] = useState(initialRequests);
  const [notice, setNotice] = useState("Review requests and protect every open slot.");
  const [filter, setFilter] = useState<FilterState>("All");
  const visibleRequests = useMemo(() => filter === "All" ? requests : requests.filter((request) => request.state === filter), [filter, requests]);
  const pendingCount = requests.filter((request) => request.state === "Pending").length;
  const updateRequest = (id: string, state: RequestState) => {
    setRequests((current) => current.map((request) => request.id === id ? { ...request, state } : request));
    setNotice(`${state} ${id} in this frontend demo.`);
  };
  const filters: FilterState[] = ["All", "Pending", "Approved", "Rejected"];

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
            <div><p className="eyebrow">TUESDAY · AUGUST 18, 2026</p><h2 id="overview">Reservation desk</h2></div>
            <div className="admin-search"><Search size={17} /><input aria-label="Search reservations" placeholder="Search reservation ID or name" /></div>
          </header>
          <p className="admin-notice">{notice}</p>

          <div className="stat-row">
            <article className="admin-stat"><span className="stat-icon stat-icon--yellow"><ClipboardCheck size={19} /></span><div><small>AWAITING REVIEW</small><strong>{String(pendingCount).padStart(2, "0")}</strong><p>Requests need a decision</p></div></article>
            <article className="admin-stat"><span className="stat-icon stat-icon--blue"><CalendarDays size={19} /></span><div><small>TODAY&apos;S BOOKINGS</small><strong>12</strong><p>Across 3 facilities</p></div></article>
            <article className="admin-stat"><span className="stat-icon stat-icon--ink"><Clock3 size={19} /></span><div><small>NEXT CHECK-IN</small><strong>6:45 PM</strong><p>Basketball Court</p></div></article>
          </div>

          <section id="requests" className="request-table-wrap">
            <div className="table-heading"><div><p className="eyebrow">ACTION QUEUE</p><h3>Requests to review</h3></div><button className="table-filter">All facilities <ChevronDown size={16} /></button></div>
            <div className="reservation-filters" aria-label="Reservation status filters">
              {filters.map((state) => (
                <button key={state} className={filter === state ? "reservation-filter reservation-filter--active" : "reservation-filter"} onClick={() => setFilter(state)} aria-pressed={filter === state}>{state}<span>{state === "All" ? requests.length : requests.filter((request) => request.state === state).length}</span></button>
              ))}
            </div>
            <div className="request-table">
              <div className="request-row request-row--header"><span>REQUEST</span><span>FACILITY & TIME</span><span>PAYMENT</span><span>STATUS</span><span>ACTION</span></div>
              {visibleRequests.map((request) => (
                <div className="request-row" key={request.id}>
                  <div><strong>{request.person}</strong><p>{request.id} · {request.role}</p></div>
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
              {visibleRequests.length === 0 && <p className="filter-empty">No {filter.toLowerCase()} reservations are in this demo queue.</p>}
            </div>
          </section>

          <section id="calendar" className="calendar-card">
            <div className="table-heading"><div><p className="eyebrow">FACILITY SNAPSHOT</p><h3>Tonight at a glance</h3></div><button className="text-action">Open calendar →</button></div>
            <div className="schedule-grid">
              <div className="schedule-head">FACILITY</div><div className="schedule-head">7:00 PM</div><div className="schedule-head">9:00 PM</div>
              <div className="schedule-label">Basketball Court</div><div className="schedule-slot schedule-slot--confirmed">Confirmed<br /><small>USP-0818-014</small></div><div className="schedule-slot schedule-slot--open">Open</div>
              <div className="schedule-label">Volleyball Court</div><div className="schedule-slot schedule-slot--open">Open</div><div className="schedule-slot schedule-slot--held">Held<br /><small>Admin block</small></div>
              <div className="schedule-label">Pickleball Court</div><div className="schedule-slot schedule-slot--open">Open</div><div className="schedule-slot schedule-slot--open">Open</div>
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}
