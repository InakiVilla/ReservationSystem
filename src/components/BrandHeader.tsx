"use client";

import { ArrowUpRight, Menu as MenuIcon, ShieldCheck } from "lucide-react";
import { Menu } from "@base-ui/react/menu";
import { Drawer } from "vaul";
import NextLink from "next/link";
import Link from "@/components/motion/TransitionLink";
import { usePathname } from "next/navigation";
import logoImg from "@/assets/web/uspf-seal.png"; // seal cut from uspf.edu.ph/assets/images/uspf-official-logo.png (90px is the largest the site serves)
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

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="brand-lockup" aria-label="USP Reservations home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="brand-mark" src={logoImg.src} alt="" />
          <span>
            <strong>USP</strong>
            <small>Reservations</small>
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
            <Menu.Root>
              <Menu.Trigger className="user-menu__trigger">{firstName}</Menu.Trigger>
              <Menu.Portal>
                <Menu.Positioner sideOffset={8} align="end" className="user-menu__positioner">
                  <Menu.Popup className="user-menu__panel">
                    <Menu.LinkItem className="user-menu__item" render={<NextLink href="/account" />}>
                      Account
                    </Menu.LinkItem>
                    <Menu.Item className="user-menu__item" onClick={() => signOut()}>
                      Sign out
                    </Menu.Item>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.Root>
          ) : (
            <Link className="nav-link" href="/login">
              Sign in
            </Link>
          )}
          <Link className="header-cta" href="/booking">
            <TextRoll>Reserve now</TextRoll> <ArrowUpRight size={15} strokeWidth={3} />
          </Link>
          <Drawer.Root direction="bottom">
            <Drawer.Trigger className="mobile-menu" aria-label="Open menu">
              <MenuIcon size={20} />
            </Drawer.Trigger>
            <Drawer.Portal>
              <Drawer.Overlay className="mobile-sheet__overlay" />
              <Drawer.Content className="mobile-sheet" aria-describedby={undefined}>
                <Drawer.Handle className="mobile-sheet__handle" />
                <Drawer.Title className="sr-only">Menu</Drawer.Title>
                <nav aria-label="Mobile navigation">
                  {navItems.map((item) => (
                    <Drawer.Close key={item.href} asChild>
                      <Link href={item.href}>{item.label}</Link>
                    </Drawer.Close>
                  ))}
                  {user?.role === "admin" && (
                    <Drawer.Close asChild>
                      <Link href="/admin">Admin</Link>
                    </Drawer.Close>
                  )}
                  {user ? (
                    <>
                      <Drawer.Close asChild>
                        <Link href="/account">Account</Link>
                      </Drawer.Close>
                      <form action={signOut}>
                        <button type="submit">Sign out</button>
                      </form>
                    </>
                  ) : (
                    <Drawer.Close asChild>
                      <Link href="/login">Sign in</Link>
                    </Drawer.Close>
                  )}
                  <Drawer.Close asChild>
                    <Link className="mobile-sheet__cta" href="/booking">
                      Reserve now <ArrowUpRight size={15} strokeWidth={3} />
                    </Link>
                  </Drawer.Close>
                </nav>
              </Drawer.Content>
            </Drawer.Portal>
          </Drawer.Root>
        </div>
      </div>
    </header>
  );
}
