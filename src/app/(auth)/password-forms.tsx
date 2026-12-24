"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { LockInput } from "@/components/ui/lock-input";
import { requestPasswordReset, updatePassword, type AuthState } from "./actions";
import { checkPassword } from "@/lib/auth/validate";

export function ForgotForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestPasswordReset, {});
  const [email, setEmail] = useState("");

  return (
    <form action={action} className="auth-card">
      <LockInput label="Email" type="email" name="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={state.error} required />
      {state.notice && (
        <p className="auth-message" role="status">
          {state.notice}
        </p>
      )}
      <Button variant="primary" size="lg" type="submit" width="100%" label="Send reset link" isLoading={pending} />
      <p className="auth-switch">
        Remembered it? <Link href="/login">Sign in</Link>
      </p>
    </form>
  );
}

export function ResetForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(updatePassword, {});
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [touched, setTouched] = useState(false);

  return (
    <form action={action} className="auth-card">
      <LockInput
        label="New password"
        type={show ? "text" : "password"}
        name="password"
        autoComplete="new-password"
        description="At least 8 characters."
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        onBlur={() => setTouched(true)}
        error={(touched ? checkPassword(password) : null) ?? state.error}
        rightIcon={
          <button type="button" className="reveal" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        }
        required
      />
      <Button variant="primary" size="lg" type="submit" width="100%" label="Save new password" isLoading={pending} />
    </form>
  );
}
