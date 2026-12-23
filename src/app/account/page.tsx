import Link from "next/link";
import { Button } from "@astryxdesign/core/Button";
import BrandHeader from "@/components/BrandHeader";
import SiteFooter from "@/components/shop/SiteFooter";
import { requireUser } from "@/lib/auth/dal";
import { signOut } from "@/app/(auth)/actions";

export const metadata = { title: "Your account", robots: { index: false } };

const roleLabel = { student: "Student", staff: "Staff", board: "Board", admin: "Facility desk" } as const;

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const user = await requireUser("/account");
  const { password } = await searchParams;

  return (
    <div className="shop-page form-page">
      <BrandHeader />
      <main className="auth-page">
        <div className="page-heading" data-reveal>
          <div>
            <h1>
              Your
              <br />
              <span>account</span>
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
          {password === "changed" && (
            <p className="auth-message" role="status">
              Your password is changed.
            </p>
          )}
          <p className="auth-switch">
            <Link href="/reset">Change password</Link>
          </p>
          <form action={signOut}>
            <Button variant="secondary" size="lg" type="submit" label="Sign out" />
          </form>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
