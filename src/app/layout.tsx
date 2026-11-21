import type { Metadata } from "next";
import { Fredoka, Plus_Jakarta_Sans, Space_Mono } from "next/font/google";
import ErrorBoundary from "@/components/ErrorBoundary";
import PageTransition from "@/components/motion/PageTransition";
import SmoothScroll from "@/components/motion/SmoothScroll";
import { Toaster } from "@/components/ui/sonner";
import { SessionProvider } from "@/components/session-provider";
import { getUser } from "@/lib/auth/dal";
import "./globals.css";

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const spaceMono = Space_Mono({
  variable: "--font-mono-space",
  weight: ["400", "700"],
  subsets: ["latin"],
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
      className={`${fredoka.variable} ${plusJakartaSans.variable} ${spaceMono.variable} antialiased`}
    >
      <body>
        <SessionProvider user={user}>
          <ErrorBoundary>
            <SmoothScroll>
              <PageTransition>{children}</PageTransition>
            </SmoothScroll>
          </ErrorBoundary>
          <Toaster />
        </SessionProvider>
      </body>
    </html>
  );
}
