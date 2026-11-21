"use client";

import { ArrowUpRight, Menu, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import logoImg from "@/assets/processed/court-club-logo.png";
import { useSessionUser } from "@/components/session-provider";
import { signOut } from "@/app/(auth)/actions";

const navItems = [
  { label: "Find a court", href: "/" },
  { label: "My bookings", href: "/passes" },
];

export default function BrandHeader() {
  const pathname = usePathname();
  const user = useSessionUser();
  const firstName = user?.fullName.split(" ")[0] || "Account";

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
              {item.label}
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
            Reserve now <ArrowUpRight size={15} strokeWidth={3} />
          </Link>
          <button className="mobile-menu" aria-label="Open menu">
            <Menu size={20} />
          </button>
        </div>
      </div>
    </header>
  );
}
