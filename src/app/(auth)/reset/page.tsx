import { redirect } from "next/navigation";
import BrandHeader from "@/components/BrandHeader";
import SiteFooter from "@/components/shop/SiteFooter";
import { getUser } from "@/lib/auth/dal";
import { ResetForm } from "../password-forms";

export const metadata = { title: "Set a new password", robots: { index: false } };

/** The reset email signs the person in through /auth/callback, then lands here. */
export default async function ResetPage() {
  const user = await getUser();
  if (!user) redirect("/forgot");

  return (
    <div className="shop-page form-page">
      <BrandHeader />
      <main className="auth-page">
        <div className="page-heading" data-reveal>
          <div>
            <h1>Set a new password</h1>
          </div>
          <p>For {user.email}.</p>
        </div>
        <ResetForm />
      </main>
      <SiteFooter />
    </div>
  );
}
