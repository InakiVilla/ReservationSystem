import QRCode from "qrcode";
import { requireUser } from "@/lib/auth/dal";
import { listMyReservations, splitUpcoming } from "@/lib/data/reservations";
import PassView from "./pass-view";

export default async function Passes() {
  const user = await requireUser("/passes");
  const { upcoming, history } = splitUpcoming(await listMyReservations(user.id));

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  // Only approved requests have a check-in code worth scanning.
  const qrImages: Record<string, string> = {};
  for (const r of upcoming) {
    if (r.status === "approved" && r.checkInToken) {
      const svg = await QRCode.toString(`${siteUrl}/verify/${r.checkInToken}`, {
        type: "svg",
        margin: 1,
        color: { dark: "#17171a", light: "#ffffff" },
      });
      qrImages[r.id] = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
    }
  }

  return <PassView upcoming={upcoming} history={history} qrImages={qrImages} />;
}
