import "./globals.css"; // first: declares the cascade-layer order (Astryx docs)
import "./shop.css"; // Pro Shop Wall world, unlayered so it wins over the old rules
import type { Metadata } from "next";
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug, themeModes } from "@/astryx-themes";
import { Plus_Jakarta_Sans } from "next/font/google";
import ErrorBoundary from "@/components/ErrorBoundary";
import PageTransition from "@/components/motion/PageTransition";
import SmoothScroll from "@/components/motion/SmoothScroll";
import { Toaster } from "@/components/ui/sonner";
import { SessionProvider } from "@/components/session-provider";
import { getUser } from "@/lib/auth/dal";

// One family for every word on the site, hero headline included.
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-ui",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "USP Reservations — School Sports Facility Reservation",
  description:
    "One clear place for students and staff to check sports facilities, find open time slots, and send a reservation request.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getUser();

  return (
    <html
      lang="en"
      className={`${jakarta.variable} antialiased`}
    >
      <body>
        <Theme theme={themes[defaultThemeSlug]} mode={themeModes[defaultThemeSlug] ?? "light"}>
        <SessionProvider user={user}>
          <ErrorBoundary>
            <SmoothScroll>
              <PageTransition>{children}</PageTransition>
            </SmoothScroll>
          </ErrorBoundary>
          <Toaster />
        </SessionProvider>
        </Theme>
      </body>
    </html>
  );
}
