import BrandHeader from "@/components/BrandHeader";
import { requireUser } from "@/lib/auth/dal";
import { getByToken } from "@/lib/data/reservations";
import CheckInButton from "./check-in-button";

export default async function VerifyPage({ params }: PageProps<"/verify/[token]">) {
  const { token } = await params;
  const user = await requireUser(`/verify/${token}`);
  const reservation = await getByToken(token);

  return (
    <div className="app-shell app-shell--cream">
      <BrandHeader />
      <main className="auth-page">
        <div className="page-heading" data-reveal>
          <div>
            <h1>
              Pass
              <br />
              <span>check.</span>
            </h1>
          </div>
        </div>
        <div className="auth-card">
          {!reservation ? (
            <p className="auth-message auth-message--error">This pass isn&apos;t valid.</p>
          ) : (
            <>
              <dl className="account-list">
                <div>
                  <dt>Reservation</dt>
                  <dd>{reservation.code}</dd>
                </div>
                {user.role === "admin" && (
                  <div>
                    <dt>Booked by</dt>
                    <dd>
                      {reservation.userName} · {reservation.userRole}
                    </dd>
                  </div>
                )}
                <div>
                  <dt>Date</dt>
                  <dd>{reservation.bookingDate}</dd>
                </div>
                {reservation.items.map((item, i) => (
                  <div key={i}>
                    <dt>{item.facilityName}</dt>
                    <dd>{item.label}</dd>
                  </div>
                ))}
                <div>
                  <dt>Status</dt>
                  <dd>{reservation.checkedInAt ? "CHECKED IN" : reservation.status.toUpperCase()}</dd>
                </div>
              </dl>
              {user.role === "admin" ? (
                reservation.checkedInAt || reservation.status !== "approved" ? null : (
                  <CheckInButton token={token} />
                )
              ) : (
                <p className="auth-message">Show this pass at the facility desk.</p>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
