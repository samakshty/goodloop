"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createAnnouncement, type AnnouncementState } from "./actions";
import { BODY_MAX, TITLE_MAX } from "./logic";

export function AnnouncementComposer({ orgId }: { orgId: string }) {
  const [state, action, pending] = useActionState<AnnouncementState, FormData>(createAnnouncement.bind(null, orgId), {});
  const formRef = useRef<HTMLFormElement>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      setTitle("");
      setBody("");
    }
  }, [state]);

  return (
    <form ref={formRef} action={action} className="card-warm space-y-3 p-5">
      <h2 className="font-heading text-lg font-semibold">Share an update with your community</h2>
      <div className="space-y-1.5">
        <Label htmlFor="ann-title">Title</Label>
        <Input id="ann-title" name="title" maxLength={TITLE_MAX} required value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!state.fieldErrors?.title || undefined} aria-describedby="ann-title-error" />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span id="ann-title-error" role="alert" className="text-destructive">{state.fieldErrors?.title}</span>
          <span>{title.length}/{TITLE_MAX}</span>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ann-body">Message</Label>
        <Textarea id="ann-body" name="body" maxLength={BODY_MAX} required value={body} onChange={(e) => setBody(e.target.value)} aria-invalid={!!state.fieldErrors?.body || undefined} aria-describedby="ann-body-error" />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span id="ann-body-error" role="alert" className="text-destructive">{state.fieldErrors?.body}</span>
          <span>{body.length}/{BODY_MAX}</span>
        </div>
      </div>
      {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      {state.ok && <p role="status" className="text-sm text-muted-foreground">Posted. Members have been notified.</p>}
      <Button type="submit" variant="warm" disabled={pending}>{pending ? "Posting..." : "Post announcement"}</Button>
    </form>
  );
}
