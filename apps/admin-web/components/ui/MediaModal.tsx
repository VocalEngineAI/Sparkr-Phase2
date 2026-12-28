"use client";

import { useEffect, useState } from "react";
import { Button } from "./Button";
import { Input } from "./Field";
import { Modal } from "./Modal";

export type Media = { logoUrl?: string; coverUrl?: string };

/** Lets admin override a campaign's or deal's business logo and cover (photo or video URL) —
 *  an admin-side correction, same as every other admin mock today: it shows here, not inside
 *  the business/customer apps' own live rendering (that wiring doesn't exist yet). */
export function MediaModal({
  open,
  onClose,
  title,
  value,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  /** What it's editing, shown in the title ("Tang Sushie · Winter Roll Launch"). */
  title: string;
  value: Media;
  onSave: (media: Media) => void;
}) {
  const [draft, setDraft] = useState<Media>(value);

  useEffect(() => {
    if (open) setDraft(value);
  }, [open, value]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Edit media · ${title}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              onSave({ logoUrl: draft.logoUrl?.trim() || undefined, coverUrl: draft.coverUrl?.trim() || undefined });
              onClose();
            }}
          >
            Save
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <Input
          label="Business logo URL"
          value={draft.logoUrl ?? ""}
          onChange={(e) => setDraft((d) => ({ ...d, logoUrl: e.target.value }))}
          placeholder="https://…"
          autoFocus
        />
        <Input
          label="Cover photo or video URL"
          value={draft.coverUrl ?? ""}
          onChange={(e) => setDraft((d) => ({ ...d, coverUrl: e.target.value }))}
          placeholder="https://…"
          hint="A photo URL or a video URL (e.g. ending .mp4)."
        />
      </div>
    </Modal>
  );
}
