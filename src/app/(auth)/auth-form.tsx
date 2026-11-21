"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signIn, signUp, type AuthState } from "./actions";

export default function AuthForm({ mode, next }: { mode: "login" | "signup"; next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    mode === "login" ? signIn : signUp,
    {},
  );
  const isLogin = mode === "login";

  return (
    <form action={action} className="auth-card">
      <input type="hidden" name="next" value={next} />
      {!isLogin && (
        <label className="auth-field">
          <span>Full name</span>
          <input name="fullName" type="text" autoComplete="name" required />
        </label>
      )}
      <label className="auth-field">
        <span>Email</span>
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label className="auth-field">
        <span>Password</span>
        <input
          name="password"
          type="password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          minLength={isLogin ? undefined : 8}
          required
        />
      </label>
      {state.error && (
        <p className="auth-message auth-message--error" role="alert">
          {state.error}
        </p>
      )}
      {state.notice && (
        <p className="auth-message" role="status">
          {state.notice}
        </p>
      )}
      <button type="submit" className="ink-button" disabled={pending}>
        {pending ? "One moment" : isLogin ? "Sign in" : "Create account"}
      </button>
      <p className="auth-switch">
        {isLogin ? "New here? " : "Already have an account? "}
        <Link href={isLogin ? `/signup?next=${encodeURIComponent(next)}` : `/login?next=${encodeURIComponent(next)}`}>
          {isLogin ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </form>
  );
}
