import BrandHeader from "@/components/BrandHeader";
import SiteFooter from "@/components/shop/SiteFooter";
import AuthForm from "../auth-form";
import { safeNext } from "@/lib/auth/validate";

export const metadata = { title: "Sign in", description: "Sign in with your school email to request a court and see your passes." };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);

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
          <p>Sign in to request a court and see your passes.</p>
        </div>
        <AuthForm mode="login" next={next} />
      </main>
      <SiteFooter />
    </div>
  );
}
