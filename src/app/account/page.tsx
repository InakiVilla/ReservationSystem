import BrandHeader from "@/components/BrandHeader";
import { requireUser } from "@/lib/auth/dal";
import { signOut } from "@/app/(auth)/actions";

const roleLabel = { student: "Student", staff: "Staff", board: "Board", admin: "Facility desk" } as const;

export default async function AccountPage() {
  const user = await requireUser("/account");

  return (
    <div className="app-shell app-shell--cream">
      <BrandHeader />
      <main className="auth-page">
        <div className="page-heading" data-reveal>
          <div>
            <h1>
              Your
              <br />
              <span>account.</span>
            </h1>
          </div>
        </div>
        <div className="auth-card">
          <dl className="account-list">
            <div>
              <dt>Name</dt>
              <dd>{user.fullName || "Not set"}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>{roleLabel[user.role]}</dd>
            </div>
          </dl>
          <form action={signOut}>
            <button type="submit" className="ghost-button">
              Sign out
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
