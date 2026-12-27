import seal from "@/assets/web/uspf-seal.png";
import { requireUser } from "@/lib/auth/dal";
import { getByToken } from "@/lib/data/reservations";
import { doorState } from "@/lib/door-state";
import type { FacilityGroup } from "@/lib/facility-summary";
import { courtTimes } from "@/lib/reservation-view";
import { TZ, manilaToday } from "@/lib/time";
import DoorScreen from "./door-screen";

export const metadata = { title: "Check pass", robots: { index: false } };

const groupOf = (name: string): FacilityGroup =>
  /volley/i.test(name) ? "volleyball" : /pickle/i.test(name) ? "pickleball" : /foot|soccer/i.test(name) ? "football" : "basketball";
const hm = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true });
const day = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });

export default async function VerifyPage({ params }: PageProps<"/verify/[token]">) {
  const { token } = await params;
  const user = await requireUser(`/verify/${token}`);
  const r = await getByToken(token);
  const isStaff = user.role === "admin";

  return (
    <DoorScreen
      state={doorState(r, manilaToday(), isStaff)}
      token={token}
      group={groupOf(r?.items[0]?.facilityName ?? "")}
      pass={
        r && {
          id: r.id,
          code: r.code,
          status: r.status,
          userName: isStaff ? r.userName : null,
          times: courtTimes(r.items),
          day: day.format(new Date(`${r.bookingDate}T00:00:00Z`)),
          checkedInAt: r.checkedInAt && hm.format(new Date(r.checkedInAt)),
        }
      }
      top={
        <p className="door__top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={seal.src} alt="" />
          USP Reservations · Door check
        </p>
      }
    />
  );
}
