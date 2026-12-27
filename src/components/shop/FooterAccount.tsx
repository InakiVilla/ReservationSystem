"use client";

import Link from "next/link";
import { useSessionUser } from "@/components/session-provider";

/** "Sign in" for guests, "Account" for everyone else: the footer never asks a signed-in person to sign in. */
export default function FooterAccount() {
  return useSessionUser() ? <Link href="/account">Account</Link> : <Link href="/login">Sign in</Link>;
}
