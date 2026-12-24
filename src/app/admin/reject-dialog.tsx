"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack, Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import { TextArea } from "@astryxdesign/core/TextArea";

/** Replaces window.prompt: the note is shown to the requester on My bookings. */
export default function RejectDialog({
  code,
  isOpen,
  isLoading,
  onClose,
  onReject,
}: {
  code: string;
  isOpen: boolean;
  isLoading: boolean;
  onClose: () => void;
  onReject: (note: string) => void;
}) {
  const [note, setNote] = useState("");

  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onClose()} purpose="form" width={480}>
      <Layout
        header={<DialogHeader title={`Reject ${code}?`} subtitle="The block opens for others again." onOpenChange={() => onClose()} />}
        content={
          <LayoutContent>
            <TextArea
              label="Note for the requester"
              description="Optional. They see it next to the booking."
              value={note}
              onChange={setNote}
              maxLength={500}
              rows={3}
              placeholder="Court closed for an event"
            />
          </LayoutContent>
        }
        footer={
          <LayoutFooter>
            <HStack gap={2} hAlign="end">
              <Button label="Keep it" variant="secondary" onClick={onClose} />
              <Button label="Reject request" variant="destructive" isLoading={isLoading} onClick={() => onReject(note.trim())} />
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}
