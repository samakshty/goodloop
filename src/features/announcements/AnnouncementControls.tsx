"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Pin, PinOff, Trash2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { deleteAnnouncement, setAnnouncementPinned, updateAnnouncement, type AnnouncementState } from "./actions";
import { BODY_MAX, TITLE_MAX } from "./logic";

type Props = { id: string; title: string; body: string; pinned: boolean };

export function AnnouncementControls({ id, title, body, pinned }: Props) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [state, action, saving] = useActionState<AnnouncementState, FormData>(updateAnnouncement.bind(null, id), {});

  useEffect(() => {
    if (state.ok) setEditing(false);
  }, [state]);

  const run = (fn: () => Promise<AnnouncementState>) =>
    startTransition(async () => {
      const r = await fn();
      setError(r.error);
      if (r.ok) setConfirming(false);
    });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => run(() => setAnnouncementPinned(id, !pinned))}>
          {pinned ? <PinOff className="mr-1 h-4 w-4" /> : <Pin className="mr-1 h-4 w-4" />}
          {pinned ? "Unpin" : "Pin"}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => setEditing((e) => !e)}>
          <Pencil className="mr-1 h-4 w-4" /> Edit
        </Button>
        {confirming ? (
          <>
            <Button type="button" size="sm" variant="destructive" disabled={pending} onClick={() => run(() => deleteAnnouncement(id))}>
              Confirm delete
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
          </>
        ) : (
          <Button type="button" size="sm" variant="outline" onClick={() => setConfirming(true)}>
            <Trash2 className="mr-1 h-4 w-4" /> Delete
          </Button>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {editing && (
        <form action={action} className="space-y-2 rounded-lg border p-3">
          <Input name="title" defaultValue={title} maxLength={TITLE_MAX} required aria-label="Title" />
          <Textarea name="body" defaultValue={body} maxLength={BODY_MAX} required aria-label="Message" />
          {(state.error || state.fieldErrors) && (
            <p role="alert" className="text-sm text-destructive">{state.error ?? Object.values(state.fieldErrors ?? {})[0]}</p>
          )}
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
          </div>
        </form>
      )}
    </div>
  );
}
