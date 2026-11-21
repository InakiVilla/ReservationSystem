"use client";

import type { MouseEvent, ReactNode } from "react";
import Link, { type LinkProps } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MOTION_OK } from "./gsap";
import { coverIn } from "./transition";

type Props = LinkProps & {
  children: ReactNode;
  className?: string;
  "aria-label"?: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

/** Drop-in for next/link. A plain click plays the wipe first, and everything else behaves normally. */
export default function TransitionLink({ children, onClick, href, ...rest }: Props) {
  const router = useRouter();
  const pathname = usePathname();

  const handleClick = async (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const target = typeof href === "string" ? href : (href.pathname ?? "");
    if (!target.startsWith("/")) return;
    if (target.split(/[?#]/)[0] === pathname) return; // same page, nothing to wipe
    if (!window.matchMedia(MOTION_OK).matches) return;

    event.preventDefault();
    await coverIn();
    router.push(target);
  };

  return (
    <Link href={href} onClick={handleClick} {...rest}>
      {children}
    </Link>
  );
}
