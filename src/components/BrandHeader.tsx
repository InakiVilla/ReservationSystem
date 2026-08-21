"use client";

import { ArrowUpRight, Menu, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import logoImg from "@/assets/processed/court-club-logo.png";
import { useUser } from "@/components/user-provider";

const navItems = [
  { label: "Find a court", href: "/" },
  { label: "My bookings", href: "/passes" },
];

export default function BrandHeader() {
  const pathname = usePathname();
  const { role } = useUser();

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
          {role === "admin" && (
            <Link href="/admin" className="admin-link">
              <ShieldCheck size={16} strokeWidth={2.5} />
              <span>Admin</span>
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
