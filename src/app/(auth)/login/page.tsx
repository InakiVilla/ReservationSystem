import BrandHeader from "@/components/BrandHeader";
import SiteFooter from "@/components/shop/SiteFooter";
import AuthForm from "../auth-form";
import { safeNext } from "@/lib/auth/validate";

export const metadata = { title: "Sign in", description: "Sign in with your school email to request a court and see your passes." };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);
  const linkExpired = params.link === "expired";

  return (
    <div className="shop-page form-page">
      <BrandHeader />
      <main className="auth-page">
        <div className="page-heading" data-reveal>
          <div>
            <h1>
              Sign in
            </h1>
          </div>
          <p>
            {linkExpired
              ? "That link couldn't sign you in here. It may have expired or been opened in another browser. If you were confirming your email, it's confirmed: just sign in."
              : "Sign in to request a court and see your passes."}
          </p>
        </div>
        <AuthForm mode="login" next={next} />
      </main>
      <SiteFooter />
    </div>
  );
}
