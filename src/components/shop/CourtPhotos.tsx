"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { PhotoBox, type PhotoPrint } from "@/components/ui/photo-box";
import type { FacilityGroup } from "@/lib/facility-summary";

// shortcut: drawn placeholders until the school's court photos arrive; give a print a `src` to show a real photo.
const FLOOR: Record<FacilityGroup, { floor: string; line: string; edge: string }> = {
  basketball: { floor: "#d9a066", line: "#fff6e8", edge: "#6a94ea" },
  volleyball: { floor: "#f0b35a", line: "#ffffff", edge: "#2f5fc4" },
  pickleball: { floor: "#3f7fc8", line: "#ffffff", edge: "#4f9a5c" },
  football: { floor: "#3f8a4a", line: "#ffffff", edge: "#2f6b39" },
};

function CourtArt({ group, view }: { group: FacilityGroup; view: "full" | "half" | "net" }) {
  const c = FLOOR[group];
  const s = { stroke: c.line, strokeWidth: 1.4, fill: "none" } as const;
  return (
    <svg viewBox="0 0 106 104" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden>
      <rect width="106" height="104" fill={c.edge} />
      <rect x="8" y="10" width="90" height="84" rx="2" fill={c.floor} />
      <rect x="12" y="14" width="82" height="76" {...s} />
      {view === "full" && <><path d="M12 52h82" {...s} /><circle cx="53" cy="52" r="9" {...s} /></>}
      {view === "half" && <><path d="M12 14h82" {...s} /><rect x="40" y="14" width="26" height="30" {...s} /><path d="M30 14a23 23 0 0 0 46 0" {...s} /></>}
      {view === "net" && <><path d="M12 52h82" stroke={c.line} strokeWidth="3" /><path d="M12 36h82M12 68h82" {...s} /></>}
    </svg>
  );
}

const PRINTS = (group: FacilityGroup, name: string): PhotoPrint[] => [
  { id: `${group}-full`, title: "Full court", caption: `${name}, the whole court`, art: <CourtArt group={group} view="full" /> },
  { id: `${group}-half`, title: "Close up", caption: `${name}, one end up close`, art: <CourtArt group={group} view="half" /> },
  { id: `${group}-net`, title: "Lines", caption: `${name}, the lines and the middle`, art: <CourtArt group={group} view={group === "basketball" || group === "football" ? "full" : "net"} /> },
];

/** A box of court prints. Opening a print shows it full screen; Esc or the close button puts it back. */
export default function CourtPhotos({ group, name }: { group: FacilityGroup; name: string }) {
  const prints = useMemo(() => PRINTS(group, name), [group, name]);
  const [open, setOpen] = useState<PhotoPrint | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  // First click zooms the print inside the box (PhotoBox); clicking the zoomed print opens it full screen.
  const show = useCallback((id: string) => setOpen(prints.find((p) => p.id === id) ?? null), [prints]);
  const picture = (p: PhotoPrint): ReactNode =>
    // eslint-disable-next-line @next/next/no-img-element
    p.src ? <img src={p.src} alt={p.alt ?? p.caption} /> : p.art;

  return (
    <section className="court-shots" aria-labelledby="shots-title">
      <h2 id="shots-title">See the court</h2>
      <PhotoBox prints={prints} title={name} subtitle="Tap to open, then pick a photo" onExpand={show} />
      <dialog ref={dialog} className="lightbox" aria-label={open?.caption} onClose={() => setOpen(null)} onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
        {open && (
          <span className="lightbox__pic">{picture(open)}</span>
        )}
        <button type="button" className="lightbox__close" aria-label="Close photo" onClick={() => setOpen(null)}>
          <X size={22} />
        </button>
      </dialog>
    </section>
  );
}
