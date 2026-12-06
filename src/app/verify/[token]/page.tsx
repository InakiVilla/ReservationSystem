import seal from "@/assets/web/uspf-seal.png";
import { requireUser } from "@/lib/auth/dal";
import { getByToken } from "@/lib/data/reservations";
import { TZ } from "@/lib/time";
import CheckInButton from "./check-in-button";

export const metadata = { title: "Check pass", robots: { index: false } };

const CUT: Record<string, string> = {
  basketball: "/balls/basketball-hero.webp",
  volleyball: "/balls/volleyball-hero.webp",
  pickleball: "/balls/paddle-hero.webp",
  football: "/balls/soccer.webp",
};
const groupOf = (name: string) =>
  /volley/i.test(name) ? "volleyball" : /pickle/i.test(name) ? "pickleball" : /foot|soccer/i.test(name) ? "football" : "basketball";
const hm = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true });
const day = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });

/** Staff at the door, phone in hand: the whole screen answers the question. */
export default async function VerifyPage({ params }: PageProps<"/verify/[token]">) {
  const { token } = await params;
  const user = await requireUser(`/verify/${token}`);
  const r = await getByToken(token);

  const state = !r ? "invalid" : r.checkedInAt ? "checked" : r.status === "approved" ? "valid" : "invalid";
  const group = r ? groupOf(r.items[0]?.facilityName ?? "") : "basketball";
  const word = { valid: "Valid", checked: "In", invalid: r ? "Not approved" : "Not valid" }[state];

  return (
    <div className="shop-page door-page" data-court={state === "invalid" ? undefined : group} data-state={state}>
      <main className="door">
        <p className="door__top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={seal.src} alt="" />
          USP Reservations · Door check
        </p>
        {state !== "invalid" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="door__cut" src={CUT[group]} alt="" />
        )}
        <div className="door__main">
          <h1 className="display door__word">{word}</h1>
          {r ? (
            <>
              {user.role === "admin" && <p className="door__who">{r.userName}</p>}
              <div className="door__facts">
                {r.items.map((item, i) => (
                  <p key={i}>
                    <strong>{item.facilityName}</strong> · {item.label}
                  </p>
                ))}
                <p>{day.format(new Date(`${r.bookingDate}T00:00:00Z`))}</p>
                <p>Booking {r.code}</p>
                {state === "invalid" && (
                  <p>
                    <strong>
                      {r.status === "pending" ? "This request is still waiting for staff approval." : `This booking is ${r.status}.`} Do not let them in on this pass.
                    </strong>
                  </p>
                )}
              </div>
            </>
          ) : (
            <p className="door__facts">This QR code does not match any booking. Ask them to open their pass in My bookings.</p>
          )}
        </div>
        {state === "valid" && user.role === "admin" && <CheckInButton token={token} />}
        {state === "valid" && user.role !== "admin" && <p className="door__note">Show this screen at the facility desk.</p>}
        {state === "checked" && r?.checkedInAt && <p className="door__done">Checked in · {hm.format(new Date(r.checkedInAt))}</p>}
      </main>
    </div>
  );
}
