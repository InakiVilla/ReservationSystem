# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Students and staff at a school who want to book a sports court (basketball, volleyball, three pickleball courts, football field). They sign in, check which courts are open this week, and send a reservation request. Secondary: facility staff who approve requests, verify payments, close courts for maintenance and check people in.

## Product Purpose

Let students and staff reserve school sports facilities without a paper sheet or a message thread. Success means a booking takes a couple of taps, a double booking is impossible, and the person arrives at the court with a pass that staff can check.

## Positioning

An approved booking becomes a QR pass that staff scan at the door. Check-in is part of the booking, not a separate step.

## Operating Context

- Requests are made on the web, on desktop or a phone.
- Staff work an admin desk: a request queue, an all-courts calendar, a form to block a court for maintenance, and an audit list.
- Payments for paid facilities are verified by staff before a booking is approved.
- Check-in happens at the door: staff scan the pass QR code, which opens a verify page for the booking.

## Capabilities and Constraints

- Four facilities, with the three pickleball courts bookable as separate courts.
- Bookings are made in two-hour blocks, on a weekday or weekend schedule per facility.
- Prices are calculated in the database, never in the browser. Staff get 20% off; board members and facility staff book free.
- Postgres enforces no double bookings with an exclusion constraint.
- Stack: Next.js 16 (App Router), Supabase (Auth, Postgres, Row Level Security), Tailwind CSS v4.
- Terminology: "reservation" for the booking, "pass" for the QR ticket, "block" for a two-hour slot, "court" for a bookable facility.

## Brand Commitments

- The name **USP Reservations** and the USPF seal (`src/assets/web/uspf-seal.png`, from uspf.edu.ph) are fixed.

## Evidence on Hand

- Real facility and ball photos, with credits on `/credits`. Not confirmed as binding.
- Screenshots of current pages in `docs/verification-2026-11/`.
- Requirements in `SRS.md`.

## Product Principles

- A booking is a few taps; anything that slows the request is a bug.
- The database decides what is bookable and what it costs, never the browser.
- A pass is proof: it has to be checkable at the door in seconds.
- Staff tools are quiet and exact; students should never have to read a manual.
- Show availability honestly: a held slot is held, not hidden.

## Accessibility & Inclusion

- Controls work with keyboard and screen readers; menus and dialogs use accessible primitives.
- Text stays readable: nothing under 14px, paragraphs at 16px or more.
- Motion respects reduced-motion preferences.
