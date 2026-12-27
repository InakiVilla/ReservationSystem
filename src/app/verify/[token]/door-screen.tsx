"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@astryxdesign/core/Button";
import { undoCheckIn } from "@/app/admin/actions";
import { noAnswer } from "@/lib/action-errors";
import type { DoorState } from "@/lib/door-state";
import type { FacilityGroup } from "@/lib/facility-summary";
import type { ReservationStatus } from "@/lib/reservation-view";
import { checkIn } from "./actions";

const CUT: Record<FacilityGroup, string> = {
  basketball: "/balls/basketball-hero.webp",
  volleyball: "/balls/volleyball-hero.webp",
  pickleball: "/balls/paddle-hero.webp",
  football: "/balls/soccer.webp",
};
const WORD: Record<DoorState, string> = {
  valid: "Valid",
  owner: "Your pass",
  checked: "In",
  used: "Already used",
  "wrong-day": "Not today",
  invalid: "Not valid",
  "no-access": "Can't check",
};

export type DoorPass = {
  id: string;
  code: string;
  status: ReservationStatus;
  /** Null for the person who booked: only staff see the name. */
  userName: string | null;
  times: { court: string; times: string }[];
  day: string;
  checkedInAt: string | null;
};

/**
 * Staff at the door, phone in hand: the whole screen answers the question.
 * "In" is only for the scan that just checked someone in. That is remembered here, not in the link, so the
 * same code opened again (a friend's screenshot) always reads "Already used".
 */
export default function DoorScreen({ state: found, token, group, pass, top }: { state: DoorState; token: string; group: FacilityGroup; pass: DoorPass | null; top: ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [justIn, setJustIn] = useState(false);
  const state: DoorState = justIn && found === "used" ? "checked" : found;
  const refused = state === "invalid" || state === "wrong-day" || state === "used";
  const isStaff = state !== "owner" && state !== "no-access" && !!pass?.userName;

  const run = (task: () => Promise<{ ok: boolean; error?: string }>, isIn: boolean) =>
    startTransition(async () => {
      const res = await task().catch(noAnswer);
      if (!res.ok) return void toast.error(res.error ?? "Something went wrong. Try again.");
      setJustIn(isIn);
      router.refresh();
    });

  return (
    <div className="shop-page door-page" data-court={refused || state === "no-access" ? undefined : group} data-state={state}>
      <main className="door">
        {top}
        {!refused && state !== "no-access" && (pass?.times.length ?? 0) < 2 && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="door__cut" src={CUT[group]} alt="" />
        )}
        <div className="door__main" role="status">
          <h1 className="display door__word">{state === "invalid" && pass ? "Not approved" : WORD[state]}</h1>
          {pass ? (
            <>
              {pass.userName && <p className="door__who">{pass.userName}</p>}
              <div className="door__facts">
                {pass.times.map((t) => (
                  <p key={t.court}>
                    <strong>{t.court}</strong> · {t.times}
                  </p>
                ))}
                <p>{pass.day}</p>
                <p>Booking {pass.code}</p>
                {state === "used" && (
                  <p>
                    <strong>Checked in at {pass.checkedInAt}. Only let them in if it&apos;s {pass.userName || "the same person"} coming back.</strong>
                  </p>
                )}
                {state === "wrong-day" && (
                  <p>
                    <strong>This pass is for another day. Do not let them in on it today.</strong>
                  </p>
                )}
                {state === "invalid" && (
                  <p>
                    <strong>
                      {pass.status === "pending" ? "This request is still waiting for staff approval." : `This booking is ${pass.status}.`} Do not let them in on this pass.
                    </strong>
                  </p>
                )}
              </div>
            </>
          ) : state === "no-access" ? (
            <p className="door__facts">Your account can&apos;t check passes, so this doesn&apos;t say if the pass is real. Ask someone at the facility desk to scan it.</p>
          ) : (
            <p className="door__facts">This QR code does not match any booking. Ask them to open their pass in My bookings.</p>
          )}
        </div>
        {state === "valid" && (
          <Button variant="primary" size="lg" width="100%" label="Check in" isLoading={pending} onClick={() => run(() => checkIn(token), true)} />
        )}
        {state === "owner" && <p className="door__note">This screen is not your ticket. At the desk, staff scan the QR code on your pass with their own phone.</p>}
        {state === "no-access" && <Button variant="secondary" size="lg" width="100%" label="Sign in as facility desk" href={`/login?next=${encodeURIComponent(`/verify/${token}`)}`} as={Link} />}
        {state === "checked" && pass?.checkedInAt && <p className="door__done">Checked in · {pass.checkedInAt}</p>}
        {(state === "checked" || state === "used") && isStaff && pass && (
          <button type="button" className="door__undo" disabled={pending} onClick={() => run(() => undoCheckIn(pass.id), false)}>
            Wrong person? Undo the check-in
          </button>
        )}
      </main>
    </div>
  );
}
