"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack, Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import { TextArea } from "@astryxdesign/core/TextArea";

/** Staff turn a request down, or cancel a booking, with a note the requester reads on My bookings. */
export default function NoteDialog({
  title,
  subtitle,
  actionLabel,
  isOpen,
  isLoading,
  onClose,
  onSubmit,
}: {
  title: string;
  subtitle: string;
  actionLabel: string;
  isOpen: boolean;
  isLoading: boolean;
  onClose: () => void;
  onSubmit: (note: string) => void;
}) {
  const [note, setNote] = useState("");

  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onClose()} purpose="form" width={480}>
      <Layout
        header={<DialogHeader title={title} subtitle={subtitle} onOpenChange={() => onClose()} />}
        content={
          <LayoutContent>
            <TextArea
              label="Note for the requester"
              description="Optional. They read it in My bookings."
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
              <Button label={actionLabel} variant="destructive" isLoading={isLoading} onClick={() => onSubmit(note.trim())} />
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}
