import BrandHeader from "@/components/BrandHeader";
import SiteFooter from "@/components/shop/SiteFooter";
import AuthForm from "../auth-form";
import { safeNext } from "@/lib/auth/validate";

export const metadata = { title: "Create an account", description: "Sign up with your school email to book USP sports courts." };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);

  return (
    <div className="shop-page form-page">
      <BrandHeader />
      <main className="auth-page">
        <div className="page-heading" data-reveal>
          <div>
            <h1>
              Create an account
            </h1>
          </div>
          <p>Make an account with your school email to request a court.</p>
        </div>
        <AuthForm mode="signup" next={next} allowedDomain={process.env.ALLOWED_EMAIL_DOMAIN} />
      </main>
      <SiteFooter />
    </div>
  );
}
