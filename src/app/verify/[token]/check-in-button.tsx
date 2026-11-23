"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@astryxdesign/core/Button";
import { checkIn } from "./actions";

export default function CheckInButton({ token }: { token: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="primary"
      size="lg"
      width="100%"
      label="Check in"
      isLoading={pending}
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
    />
  );
}
