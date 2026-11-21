"use client";

import { Fragment } from "react";
import type { CalendarGrid } from "@/lib/calendar-grid";
import type { BookingDate } from "@/lib/time";

const LABEL = { held: "Held", booked: "Confirmed", blocked: "Blocked", open: "Open", closed: "Closed", past: "Past" } as const;

export default function CourtsCalendar({
  grid,
  dates,
  dateIso,
  onDateChange,
  onPickRequest,
  onPickOpen,
}: {
  grid: CalendarGrid;
  dates: BookingDate[];
  dateIso: string;
  onDateChange: (iso: string) => void;
  onPickRequest: (code: string) => void;
  onPickOpen: (facilityId: string, blockStart: string) => void;
}) {
  return (
    <section id="calendar" className="calendar-card">
      <div className="table-heading">
        <div>
          <p className="eyebrow">ALL COURTS</p>
          <h3>Courts calendar</h3>
        </div>
        <label className="auth-field">
          <span>Date</span>
          <select value={dateIso} onChange={(e) => onDateChange(e.target.value)} aria-label="Calendar date">
            {dates.map((d) => (
              <option key={d.iso} value={d.iso}>
                {d.day} {d.month} {d.date}
                {d.isToday ? " · today" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>
      {grid.columns.length === 0 ? (
        <p className="filter-empty">Nothing is open on this date.</p>
      ) : (
        <div className="schedule-scroll">
          <div className="schedule-grid" style={{ gridTemplateColumns: `1.1fr repeat(${grid.columns.length}, minmax(96px, 1fr))` }}>
            <div className="schedule-head">FACILITY</div>
            {grid.columns.map((c) => (
              <div className="schedule-head" key={c}>{c}</div>
            ))}
            {grid.rows.map((row) => (
              <Fragment key={row.facilityId}>
                <div className="schedule-label">{row.facility}</div>
                {row.cells.map((cell, i) => {
                  const cls =
                    cell.state === "booked"
                      ? "schedule-slot schedule-slot--confirmed"
                      : cell.state === "held"
                        ? "schedule-slot schedule-slot--held"
                        : cell.state === "open"
                          ? "schedule-slot schedule-slot--open"
                          : "schedule-slot schedule-slot--closed";
                  const body = (
                    <>
                      {LABEL[cell.state]}
                      {cell.reservationCode && <small>{cell.reservationCode}</small>}
                    </>
                  );
                  if (cell.reservationCode) {
                    return (
                      <button key={i} className={cls} onClick={() => onPickRequest(cell.reservationCode!)}>
                        {body}
                      </button>
                    );
                  }
                  if (cell.state === "open") {
                    return (
                      <button key={i} className={cls} onClick={() => onPickOpen(row.facilityId, grid.columnStarts[i])}>
                        {body}
                      </button>
                    );
                  }
                  return (
                    <div key={i} className={cls}>
                      {body}
                    </div>
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
