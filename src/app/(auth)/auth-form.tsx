"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Spinner } from "@astryxdesign/core/Spinner";
import { LockInput } from "@/components/ui/lock-input";
import { WaveTransition } from "@/components/ui/wave-transition";
import { signIn, signUp, type AuthState } from "./actions";
import { checkEmail, checkName, checkPassword } from "@/lib/auth/validate";

// The hero's blue and gold: sign-in and sign-up wave in the landing colors (booking uses the court's).
const AUTH_WAVE: [string, string, string] = ["#6a94ea", "#9fb8f6", "#f8c220"];

export default function AuthForm({ mode, next, allowedDomain }: { mode: "login" | "signup"; next: string; allowedDomain?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "login" ? signIn : signUp, {});
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const submitRef = useRef<HTMLDivElement>(null);
  const isLogin = mode === "login";
  // A field shows its problem once the person leaves it, then updates live as they fix it.
  const [touched, setTouched] = useState({ fullName: false, email: false, password: false });
  const touch = (field: keyof typeof touched) => () => setTouched((t) => ({ ...t, [field]: true }));
  const nameError = touched.fullName ? checkName(fullName) : null;
  const emailError = touched.email ? checkEmail(email, isLogin ? undefined : allowedDomain) : null;
  const serverError = (field: NonNullable<AuthState["field"]>) => ((state.field ?? "password") === field ? state.error : undefined);
  // Sign-in only needs a password; the length rule is for new accounts.
  const passwordError = touched.password && !isLogin ? checkPassword(password) : null;

  return (
    <WaveTransition
      className="auth-wave"
      revealed={pending}
      source={submitRef}
      palette={AUTH_WAVE}
      revealedContent={
        <div className="auth-card auth-card--busy" role="status">
          <Spinner size="lg" />
          <p>{isLogin ? "Signing you in" : "Making your account"}</p>
        </div>
      }
    >
      <form action={action} className="auth-card">
        <input type="hidden" name="next" value={next} />
        {!isLogin && (
          <LockInput label="Full name" name="fullName" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} onBlur={touch("fullName")} error={nameError ?? serverError("fullName")} required />
        )}
        <LockInput label="Email" type="email" name="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} onBlur={touch("email")} error={emailError ?? serverError("email")} required />
        <LockInput
          label="Password"
          type={showPassword ? "text" : "password"}
          rightIcon={
            <button type="button" className="reveal" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          }
          name="password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          description={isLogin ? undefined : "At least 8 characters."}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onBlur={touch("password")}
          error={passwordError ?? serverError("password")}
          required
        />
        {state.notice && (
          <p className="auth-message" role="status">
            {state.notice}
          </p>
        )}
        <div ref={submitRef}>
          <Button variant="primary" size="lg" type="submit" width="100%" label={isLogin ? "Sign in" : "Create account"} isLoading={pending} />
        </div>
        {isLogin && (
          <p className="auth-switch">
            <Link href="/forgot">Forgot your password?</Link>
          </p>
        )}
        <p className="auth-switch">
          {isLogin ? "New here? " : "Already have an account? "}
          <Link href={isLogin ? `/signup?next=${encodeURIComponent(next)}` : `/login?next=${encodeURIComponent(next)}`}>
            {isLogin ? "Create an account" : "Sign in"}
          </Link>
        </p>
      </form>
    </WaveTransition>
  );
}
