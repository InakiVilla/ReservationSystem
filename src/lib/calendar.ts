import type { ReservationView } from "@/lib/reservation-view";

export type CalendarEvent = { title: string; location: string; start: string; end: string };

/** One event per stretch of court time: back-to-back blocks on the same court become one. */
export function calendarEvents(items: ReservationView["items"]): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  for (const { facilityName, location, start, end } of items) {
    const run = events.find((e) => e.title === facilityName && e.end === start);
    if (run) run.end = end;
    else events.push({ title: facilityName, location, start, end });
  }
  return events;
}

const note = (code: string) => `Booking ${code}. Show your QR pass at the door.`;
/** 2026-11-23T11:00:00.000Z -> 20261123T110000Z */
const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, "");
const escapeText = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

/** An iCalendar file (RFC 5545) with a reminder one hour before each event. */
export function icsFile(code: string, events: CalendarEvent[], passesUrl: string, now: Date = new Date()): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//USP Reservations//EN",
    ...events.flatMap((e, i) => [
      "BEGIN:VEVENT",
      `UID:${code}-${i}@usp-reservations`,
      `DTSTAMP:${stamp(now.toISOString())}`,
      `DTSTART:${stamp(e.start)}`,
      `DTEND:${stamp(e.end)}`,
      `SUMMARY:${escapeText(e.title)}`,
      `LOCATION:${escapeText(e.location)}`,
      `DESCRIPTION:${escapeText(note(code))}`,
      `URL:${passesUrl}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText(e.title)}`,
      "TRIGGER:-PT1H",
      "END:VALARM",
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/** Opens Google Calendar with the event filled in (Android phones don't reliably open .ics files). */
export function googleCalendarUrl(code: string, event: CalendarEvent, passesUrl: string): string {
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${stamp(event.start)}/${stamp(event.end)}`,
    location: event.location,
    details: `${note(code)}\n${passesUrl}`,
  })}`;
}
