"use client";

import { useUser } from "@/components/user-provider";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { role } = useUser();
  const router = useRouter();

  useEffect(() => {
    // If the user is NOT an admin, boot them to the index page ("/")
    if (role !== "admin") {
      router.push("/");
    }
  }, [role, router]);

  // Prevent the admin page from flashing on the screen for a split second before the redirect
  if (role !== "admin") {
    return null; 
  }

  // If they are an admin, render the admin page normally
  return <section className="admin-wrapper">{children}</section>;
}