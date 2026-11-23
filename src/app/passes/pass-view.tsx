"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button } from "@astryxdesign/core/Button";
import BrandHeader from "@/components/BrandHeader";
import Pager from "@/components/Pager";
import { PackageBox } from "@/components/ui/package-box";
import { Stepper, type Step } from "@/components/ui/stepper";
import SiteFooter from "@/components/shop/SiteFooter";
import seal from "@/assets/web/uspf-seal.png";
import { useSessionUser } from "@/components/session-provider";
import { useLiveReservations } from "@/lib/live-reservations";
import { TZ } from "@/lib/time";
import type { FacilityGroup } from "@/lib/facility-summary";
import type { ReservationStatus, ReservationView } from "@/lib/reservation-view";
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
  pending: ["Request sent", "Staff review requests, usually the same day. Your QR code shows up here once it's approved."],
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

export default function PassView({ upcoming, history, qrImages }: { upcoming: ReservationView[]; history: ReservationView[]; qrImages: Record<string, string> }) {
  const router = useRouter();
  const user = useSessionUser();
  const [pending, startTransition] = useTransition();
  const [activeId, setActiveId] = useState(upcoming[0]?.id);
  const [page, setPage] = useState(1);
  const [confirming, setConfirming] = useState(false);
  const passRef = useRef<HTMLElement>(null);
  // The QR arrives in a box the visitor opens once; an opened pass stays open on later visits.
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const [capturing, setCapturing] = useState(false);
  useEffect(() => {
    try {
      // Read after mount: the server render has no storage, so reading it during render would mismatch hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpened(JSON.parse(localStorage.getItem("usp-opened-passes") ?? "{}"));
    } catch {}
  }, []);
  const openBox = (id: string, open: boolean) =>
    setOpened((prev) => {
      const next = { ...prev, [id]: open };
      try {
        localStorage.setItem("usp-opened-passes", JSON.stringify(next));
      } catch {}
      return next;
    });

  useLiveReservations(({ row }) => {
    const before = upcoming.find((r) => r.id === row.id);
    if (before?.status === "pending" && row.status === "approved") toast.success(`${row.code} is approved. Your QR pass is ready.`);
    router.refresh();
  });

  const active = upcoming.find((r) => r.id === activeId) ?? upcoming[0];
  const all = [...upcoming, ...history];
  const totalPages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const rows = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const savePass = async () => {
    if (!passRef.current || !active) return;
    // The 3D box does not survive an image export, so the saved pass swaps it for a flat QR plate.
    setCapturing(true);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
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
    } finally {
      setCapturing(false);
    }
  };

  const cancel = () => {
    if (!active) return;
    startTransition(async () => {
      const res = await cancelReservation(active.id);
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

        {!active || !first || !group ? (
          <section className="mine-empty" aria-labelledby="none-title">
            <h2 id="none-title" className="display">No upcoming bookings</h2>
            <p>Pick a court and send your first request. Your pass shows up here.</p>
            <Button variant="primary" size="lg" label="Find a court" href="/#courts" as={Link} />
          </section>
        ) : (
          <section className="mine-pass" aria-labelledby="pass-state">
            <div className="pass-intro">
              <h2 id="pass-state" className="display">{HEADLINE[active.status][0]}</h2>
              <p>{HEADLINE[active.status][1]}</p>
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
                <div><dt>Place</dt><dd>{first.location}</dd></div>
                {user && <div><dt>Booked by</dt><dd>{user.fullName}</dd></div>}
                <div><dt>Booking</dt><dd>{active.code}</dd></div>
                {active.items.length > 1 && <div><dt>Blocks</dt><dd>{active.items.map((i) => i.label).join(", ")}</dd></div>}
              </dl>
              {active.status === "approved" && qrImages[active.id] ? (
                capturing ? (
                  <div className="plate">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={qrImages[active.id]} alt="" />
                    <p><strong>Scan at the door</strong>{active.code} · bring your school ID.</p>
                  </div>
                ) : (
                <div className="plate plate--box">
                  <PackageBox
                    open={!!opened[active.id]}
                    onOpenChange={(o) => openBox(active.id, o)}
                    maxWidth={340}
                    reserveSpace
                    openLabel="Open your pass"
                    closeLabel="Put it back"
                    paperClassName="pass-paper"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={qrImages[active.id]} alt={`QR code for booking ${active.code}`} />
                    <p><strong>Scan at the door</strong>{active.code} · bring your school ID.</p>
                  </PackageBox>
                </div>
                )
              ) : active.status === "pending" ? (
                <div className="plate plate--steps">
                  <Stepper orientation="vertical" {...approvalSteps(active)} />
                </div>
              ) : null}
            </article>
            <div className="pass-actions">
              {active.status === "approved" && (
                <Button variant="primary" size="lg" label="Save pass" onClick={savePass} />
              )}
              {(active.status === "pending" || active.status === "approved") && (
                <Button variant="ghost" size="lg" label="Cancel booking" isDisabled={pending} onClick={() => setConfirming(true)} />
              )}
            </div>
            <AlertDialog
              isOpen={confirming}
              onOpenChange={setConfirming}
              title={`Cancel ${active.code}?`}
              description="The block opens for others again. You can't undo this."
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
                    <div><b>{courtName(r)}</b><span>{r.code}</span></div>
                    <div><b>{dayOf(r.bookingDate, shortDay)}</b><span>{r.items.map((i) => i.label).join(", ")}</span></div>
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
