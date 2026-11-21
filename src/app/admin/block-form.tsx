"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { AvailabilityRow, FacilityRow } from "@/lib/facility-summary";
import { timeRangeLabel } from "@/lib/format";
import { createBlock } from "./actions";

export default function BlockForm({
  facilities,
  availability,
  dateIso,
  initialFacilityId,
  initialStart,
}: {
  facilities: FacilityRow[];
  availability: AvailabilityRow[];
  dateIso: string;
  initialFacilityId?: string;
  initialStart?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const bookable = facilities.filter((f) => f.status === "available");
  const [facilityId, setFacilityId] = useState(initialFacilityId ?? bookable[0]?.id ?? "");
  const [picks, setPicks] = useState<string[]>(initialStart ? [initialStart] : []);
  const [reason, setReason] = useState("");

  const openBlocks = availability.filter(
    (r) => r.facility_id === facilityId && r.state === "open" && r.block_start && r.block_end,
  );
  const isPicked = (start: string) => picks.some((p) => new Date(p).getTime() === new Date(start).getTime());

  const toggle = (start: string) =>
    setPicks((current) => (isPicked(start) ? current.filter((p) => new Date(p).getTime() !== new Date(start).getTime()) : [...current, start]));

  const submit = () =>
    startTransition(async () => {
      const res = await createBlock({ facilityId, date: dateIso, blockStarts: picks, reason });
      if (res.ok) {
        toast("Court blocked.");
        setPicks([]);
        setReason("");
        router.refresh();
      } else {
        toast.error(res.error ?? "Something went wrong. Try again.");
      }
    });

  return (
    <section id="block" className="request-table-wrap">
      <div className="table-heading">
        <div>
          <p className="eyebrow">MAINTENANCE</p>
          <h3>Block a court</h3>
        </div>
      </div>
      <div className="auth-card block-form">
        <label className="auth-field">
          <span>Facility</span>
          <select value={facilityId} onChange={(e) => { setFacilityId(e.target.value); setPicks([]); }}>
            {bookable.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </label>
        <fieldset className="auth-field">
          <span>Blocks on {dateIso}</span>
          {openBlocks.length === 0 && <p className="filter-empty">No open blocks to close on this date.</p>}
          {openBlocks.map((r) => (
            <label key={r.block_start!} className="block-form__option">
              <input type="checkbox" checked={isPicked(r.block_start!)} onChange={() => toggle(r.block_start!)} />
              {timeRangeLabel(r.block_start!, r.block_end!)}
            </label>
          ))}
        </fieldset>
        <label className="auth-field">
          <span>Reason</span>
          <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={120} placeholder="Resurfacing" />
        </label>
        <button className="ink-button" disabled={pending || picks.length === 0} onClick={submit}>
          {pending ? "Blocking" : "Block court"}
        </button>
      </div>
    </section>
  );
}
