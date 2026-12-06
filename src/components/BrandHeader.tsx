"use client";

import { Menu as MenuIcon, ShieldCheck } from "lucide-react";
import { Menu } from "@base-ui/react/menu";
import { Drawer } from "vaul";
import NextLink from "next/link";
import Link from "@/components/motion/TransitionLink";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { clearGrow } from "@/components/motion/court-grow";
import logoImg from "@/assets/web/uspf-seal.png"; // seal cut from uspf.edu.ph/assets/images/uspf-official-logo.png (90px is the largest the site serves)
import { useSessionUser } from "@/components/session-provider";
import TextRoll from "@/components/motion/TextRoll";
import { signOut } from "@/app/(auth)/actions";

const navItems = [
  { label: "Courts", href: "/#courts" },
  { label: "My bookings", href: "/passes" },
];

export default function BrandHeader() {
  const pathname = usePathname();
  const user = useSessionUser();
  const initial = (user?.fullName.trim()[0] || "A").toUpperCase();

  // A court panel grew into a full-screen layer; whatever page it led to (booking, or sign-in) fades it out.
  useEffect(() => {
    if (pathname !== "/") clearGrow();
  }, [pathname]);

  return (
    <header className="shop-header">
      <div className="shop-header__row">
        <Link href="/" className="shop-brand" aria-label="USP Reservations home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoImg.src} alt="" />
          <span>
            USP Reservations
            <small>University of Southern Philippines Foundation</small>
          </span>
        </Link>
        <nav className="shop-nav" aria-label="Main">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined}>
              <TextRoll>{item.label}</TextRoll>
            </Link>
          ))}
        </nav>
        <div className="shop-account">
          {user?.role === "admin" && (
            <Link href="/admin" className="admin-pill" aria-current={pathname === "/admin" ? "page" : undefined}>
              <ShieldCheck size={18} aria-hidden="true" /> Admin desk
            </Link>
          )}
          {user ? (
            <Menu.Root>
              <Menu.Trigger className="shop-avatar" aria-label={`Account menu for ${user.fullName}`}>
                <span>{initial}</span>
              </Menu.Trigger>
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
            <Link href="/login">Sign in</Link>
          )}
          <Drawer.Root direction="bottom">
            <span className="shop-menu">
              <Drawer.Trigger className="shop-menu-btn" aria-label="Open menu">
                <MenuIcon size={24} />
              </Drawer.Trigger>
            </span>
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
                      <Link href="/admin" className="admin-pill">
                        <ShieldCheck size={18} aria-hidden="true" /> Admin desk
                      </Link>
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
                </nav>
              </Drawer.Content>
            </Drawer.Portal>
          </Drawer.Root>
        </div>
      </div>
    </header>
  );
}
