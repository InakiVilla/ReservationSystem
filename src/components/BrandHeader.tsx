"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, ShieldCheck, X } from "lucide-react";
import Link from "@/components/motion/TransitionLink";
import { usePathname } from "next/navigation";
import logoImg from "@/assets/processed/court-club-logo.png";
import { useSessionUser } from "@/components/session-provider";
import TextRoll from "@/components/motion/TextRoll";
import { signOut } from "@/app/(auth)/actions";

const navItems = [
  { label: "Find a court", href: "/" },
  { label: "My bookings", href: "/passes" },
];

export default function BrandHeader() {
  const pathname = usePathname();
  const user = useSessionUser();
  const firstName = user?.fullName.split(" ")[0] || "Account";
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  // Escape closes the sheet and hands focus back to the button that opened it.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="brand-lockup" aria-label="USP Reservations home">
          <img className="brand-mark" src={logoImg.src} alt="USP Reservations court mark" />
          <span>
            <strong>USP</strong>
            <small>RESERVATIONS</small>
          </span>
        </Link>
        <nav className="main-nav" aria-label="Primary navigation">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={pathname === item.href ? "nav-link nav-link--active" : "nav-link"}
            >
              <TextRoll>{item.label}</TextRoll>
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          {user?.role === "admin" && (
            <Link href="/admin" className="admin-link">
              <ShieldCheck size={16} strokeWidth={2.5} />
              <span>Admin</span>
            </Link>
          )}
          {user ? (
            <details className="user-menu">
              <summary>{firstName}</summary>
              <div className="user-menu__panel">
                <Link href="/account">Account</Link>
                <form action={signOut}>
                  <button type="submit">Sign out</button>
                </form>
              </div>
            </details>
          ) : (
            <Link className="nav-link" href="/login">
              Sign in
            </Link>
          )}
          <Link className="header-cta" href="/booking">
            <TextRoll>Reserve now</TextRoll> <ArrowUpRight size={15} strokeWidth={3} />
          </Link>
          <button
            ref={menuButton}
            className="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-sheet"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-sheet" className="mobile-sheet" aria-label="Mobile navigation">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} onClick={close}>
              {item.label}
            </Link>
          ))}
          {user?.role === "admin" && (
            <Link href="/admin" onClick={close}>
              Admin
            </Link>
          )}
          {user ? (
            <>
              <Link href="/account" onClick={close}>
                Account
              </Link>
              <form action={signOut}>
                <button type="submit">Sign out</button>
              </form>
            </>
          ) : (
            <Link href="/login" onClick={close}>
              Sign in
            </Link>
          )}
          <Link className="mobile-sheet__cta" href="/booking" onClick={close}>
            Reserve now <ArrowUpRight size={15} strokeWidth={3} />
          </Link>
        </nav>
      )}
    </header>
  );
}
