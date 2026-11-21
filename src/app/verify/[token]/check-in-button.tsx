"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { checkIn } from "./actions";

export default function CheckInButton({ token }: { token: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      className="ink-button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await checkIn(token);
          if (res.ok) {
            toast("Checked in.");
            router.refresh();
          } else {
            toast.error(res.error ?? "Something went wrong. Try again.");
          }
        })
      }
    >
      {pending ? "Checking in" : "Check in"}
    </button>
  );
}
