import BrandHeader from "@/components/BrandHeader";
import AuthForm from "../auth-form";
import { safeNext } from "@/lib/auth/validate";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);

  return (
    <div className="app-shell app-shell--cream">
      <BrandHeader />
      <main className="auth-page">
        <div className="page-heading" data-reveal>
          <div>
            <h1>
              Welcome
              <br />
              <span>back.</span>
            </h1>
          </div>
          <p>Sign in to request a court and see your passes.</p>
        </div>
        <AuthForm mode="login" next={next} />
      </main>
    </div>
  );
}
