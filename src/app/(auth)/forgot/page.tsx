import BrandHeader from "@/components/BrandHeader";
import SiteFooter from "@/components/shop/SiteFooter";
import { ForgotForm } from "../password-forms";

export const metadata = { title: "Reset your password", robots: { index: false } };

export default function ForgotPage() {
  return (
    <div className="shop-page form-page">
      <BrandHeader />
      <main className="auth-page">
        <div className="page-heading" data-reveal>
          <div>
            <h1>Reset your password</h1>
          </div>
          <p>Enter your email and we&apos;ll send you a link to set a new password.</p>
        </div>
        <ForgotForm />
      </main>
      <SiteFooter />
    </div>
  );
}
