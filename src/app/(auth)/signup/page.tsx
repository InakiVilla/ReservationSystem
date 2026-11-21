import BrandHeader from "@/components/BrandHeader";
import AuthForm from "../auth-form";
import { safeNext } from "@/lib/auth/validate";

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);

  return (
    <div className="app-shell app-shell--cream">
      <BrandHeader />
      <main className="auth-page">
        <div className="page-heading" data-reveal>
          <div>
            <h1>
              Join the
              <br />
              <span>court.</span>
            </h1>
          </div>
          <p>Make an account with your school email to request a court.</p>
        </div>
        <AuthForm mode="signup" next={next} />
      </main>
    </div>
  );
}
