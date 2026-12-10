"use client";
// OWNER: Saransh. Chat UI (#84). Depends only on the contract (contract.ts); polling lives here and nowhere else.
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { format, isSameDay } from "date-fns";
import { ArrowDown, Send, Trash2, VolumeX, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmActionButton } from "@/components/ui/confirm-action";
import { Textarea } from "@/components/ui/textarea";
import { ReportButton } from "@/features/reports/ReportButton";
import { cn } from "@/lib/utils";
import { AVATAR_TINT } from "@/features/organisations/cause-theme";
import type { Cause as BrandCause } from "@/components/brand/causes";
import type { ActionResult, ChatMessage, ListMessagesInput, ListMessagesResult, SendMessageResult } from "./contract";
import { MAX_BODY_LENGTH } from "./limits";

const TINTS = ["community", "education", "environment", "health", "animals", "food"] as const satisfies readonly BrandCause[];
/** Stable warm tint per author so a conversation is easy to follow at a glance. */
const tintFor = (id: string) => AVATAR_TINT[TINTS[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % TINTS.length]];

const POLL_MS = 4000;
const MAX_BACKOFF_MS = 30_000;

type Props = {
  orgId: string;
  meId: string;
  initial: ChatMessage[];
  initialHasMore: boolean;
  /** false for platform admins (read only) and for members who can't send. */
  canSend: boolean;
  /** Shown instead of the composer when sending is blocked (muted, banned). */
  sendNotice?: string;
  canModerate: boolean;
  listMessages: (input: ListMessagesInput) => Promise<ListMessagesResult>;
  sendMessage: (orgId: string, body: string) => Promise<SendMessageResult>;
  deleteMessage: (id: string) => Promise<ActionResult>;
  reportMessage: (id: string, reason: string) => Promise<ActionResult>;
  muteMember: (orgId: string, userId: string, minutes: number) => Promise<ActionResult>;
  setChatBan: (orgId: string, userId: string, banned: boolean) => Promise<ActionResult>;
  markChatRead: (orgId: string) => Promise<ActionResult>;
};

type Pending = { tempId: string; body: string; failed?: string };

export function ChatView(p: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>(p.initial);
  const [hasMore, setHasMore] = useState(p.initialHasMore);
  const [pending, setPending] = useState<Pending[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [unseen, setUnseen] = useState(0);
  const [, startTransition] = useTransition();
  const scroller = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const lastIdRef = useRef<string | undefined>(p.initial.at(-1)?.id);
  const failures = useRef(0);

  const scrollToBottom = useCallback(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
    setUnseen(0);
  }, []);

  useEffect(() => {
    scrollToBottom();
    void p.markChatRead(p.orgId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Merge new messages (dedupe by id) and replace updated ones (deletions).
  const merge = useCallback((incoming: ChatMessage[]) => {
    if (incoming.length === 0) return;
    setMessages((cur) => {
      const byId = new Map(cur.map((m) => [m.id, m]));
      for (const m of incoming) byId.set(m.id, m);
      return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    });
    lastIdRef.current = incoming.at(-1)!.id;
  }, []);

  // Polling: only while the tab is visible; exponential back-off on errors.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const tick = async () => {
      if (stopped || document.hidden) return;
      let delay = POLL_MS;
      try {
        const r = await p.listMessages({ orgId: p.orgId, after: lastIdRef.current });
        if (r.ok) {
          failures.current = 0;
          setError(null);
          if (r.messages.length) {
            merge(r.messages);
            if (atBottom.current) requestAnimationFrame(scrollToBottom);
            else setUnseen((n) => n + r.messages.filter((m) => m.author.id !== p.meId).length);
            void p.markChatRead(p.orgId);
          }
        } else throw new Error(r.error);
      } catch {
        failures.current += 1;
        delay = Math.min(MAX_BACKOFF_MS, POLL_MS * 2 ** failures.current);
        setError("Connection problem. Retrying...");
      }
      if (!stopped) timer = setTimeout(tick, delay);
    };
    const onVisibility = () => {
      clearTimeout(timer);
      if (!document.hidden) void tick(); // catch up immediately when the tab comes back
    };
    timer = setTimeout(tick, POLL_MS);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.orgId]);

  async function loadOlder() {
    const first = messages[0];
    if (!first) return;
    const r = await p.listMessages({ orgId: p.orgId, before: first.id });
    if (r.ok) {
      const el = scroller.current;
      const prev = el?.scrollHeight ?? 0;
      setMessages((cur) => [...r.messages, ...cur.filter((m) => !r.messages.some((n) => n.id === m.id))]);
      setHasMore(r.hasMore);
      requestAnimationFrame(() => {
        if (el) el.scrollTop = el.scrollHeight - prev;
      });
    } else setError(r.error);
  }

  async function submit(tempId: string, body: string) {
    const r = await p.sendMessage(p.orgId, body);
    if (r.ok) {
      setPending((cur) => cur.filter((x) => x.tempId !== tempId));
      merge([r.message]);
      requestAnimationFrame(scrollToBottom);
    } else {
      setPending((cur) => cur.map((x) => (x.tempId === tempId ? { ...x, failed: r.error } : x)));
    }
  }

  function onSend(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body) return;
    const tempId = `tmp-${Date.now()}`;
    setPending((cur) => [...cur, { tempId, body }]);
    setDraft("");
    requestAnimationFrame(scrollToBottom);
    startTransition(() => void submit(tempId, body));
  }

  const act = (fn: () => Promise<ActionResult>, ok: string) =>
    startTransition(async () => {
      const r = await fn();
      setNotice(r.ok ? ok : r.error);
    });

  function remove(m: ChatMessage) {
    act(async () => {
      const r = await p.deleteMessage(m.id);
      if (r.ok) merge([{ ...m, body: "", deleted: true }]);
      return r;
    }, "Message removed.");
  }

  // Group by day and by consecutive author.
  const rows: React.ReactNode[] = [];
  messages.forEach((m, i) => {
    const prev = messages[i - 1];
    const d = new Date(m.createdAt);
    if (!prev || !isSameDay(new Date(prev.createdAt), d))
      rows.push(
        <div key={`d-${m.id}`} className="my-4 text-center">
          <span className="rounded-full bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-soft">{format(d, "EEEE d MMMM")}</span>
        </div>,
      );
    const sameAuthor = prev && prev.author.id === m.author.id && isSameDay(new Date(prev.createdAt), d);
    const mine = m.author.id === p.meId;
    rows.push(
      <div key={m.id} className={cn("group flex gap-2", mine && "flex-row-reverse", sameAuthor ? "mt-0.5" : "mt-3")}>
        <div
          aria-hidden
          className={cn(
            "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
            mine ? "bg-primary/12 text-primary" : tintFor(m.author.id),
            sameAuthor && "invisible",
          )}
        >
          {m.author.initials}
        </div>
        <div className={cn("max-w-[80%] min-w-0", mine && "text-right")}>
          {!sameAuthor && (
            <p className="mb-1 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">
              {mine ? "You" : m.author.name}</span> · {format(d, "HH:mm")}
            </p>
          )}
          <div
            className={cn(
              "inline-block whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-left text-sm leading-relaxed shadow-soft",
              m.deleted
                ? "border border-dashed bg-transparent italic text-muted-foreground shadow-none"
                : mine
                  ? "rounded-br-md bg-primary text-primary-foreground"
                  : "rounded-bl-md border bg-card text-card-foreground",
            )}
          >
            {m.deleted ? "Message removed" : m.body}
          </div>
          {!m.deleted && (
            <div className={cn("mt-0.5 flex flex-wrap items-center gap-1 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-focus-within:opacity-100 sm:group-hover:opacity-100", mine ? "justify-end" : "justify-start")}>
              {(mine || p.canModerate) && (
                <IconBtn label="Delete message" onClick={() => remove(m)}><Trash2 className="h-3.5 w-3.5" /></IconBtn>
              )}
              {!mine && (
                <ReportButton targetType="MESSAGE" targetId={m.id} align="left" />
              )}
              {!mine && p.canModerate && (
                <>
                  <ConfirmActionButton
                    label={<VolumeX className="h-3.5 w-3.5" aria-hidden />}
                    confirmLabel="Mute 1h"
                    variant="ghost"
                    size="sm"
                    className="h-9 px-2 text-muted-foreground hover:bg-card hover:text-foreground"
                    onConfirm={() => act(() => p.muteMember(p.orgId, m.author.id, 60), "Member muted for 1 hour.")}
                  />
                  <ConfirmActionButton
                    label={<Ban className="h-3.5 w-3.5" aria-hidden />}
                    confirmLabel="Ban from chat"
                    variant="ghost"
                    confirmVariant="destructive"
                    size="sm"
                    className="h-9 px-2 text-muted-foreground hover:bg-card hover:text-destructive"
                    onConfirm={() => act(() => p.setChatBan(p.orgId, m.author.id, true), "Member banned from chat.")}
                  />
                </>
              )}
            </div>
          )}
        </div>
      </div>,
    );
  });

  return (
    <div className="card-elevated flex h-[calc(100dvh-16rem)] min-h-[22rem] flex-col overflow-hidden">
      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
          if (atBottom.current) setUnseen(0);
        }}
        className="pattern-dots relative flex-1 overflow-y-auto bg-secondary/50 px-3 py-3 sm:px-5"
        role="log"
        aria-live="polite"
        tabIndex={0}
        aria-label="Chat messages"
      >
        {hasMore && (
          <div className="text-center">
            <Button variant="ghost" size="sm" onClick={() => void loadOlder()}>Load earlier messages</Button>
          </div>
        )}
        {messages.length === 0 && pending.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-heading text-lg font-semibold">It&apos;s quiet in here</p>
            <p className="mt-1 text-sm text-muted-foreground">Start the conversation. <span lang="hi">नमस्ते</span> goes a long way.</p>
          </div>
        ) : (
          rows
        )}
        {pending.map((m) => (
          <div key={m.tempId} className="mt-3 flex flex-row-reverse">
            <div className="max-w-[80%] text-right">
              <div className="inline-block whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-left text-sm text-primary-foreground opacity-80">
                {m.body}
              </div>
              {m.failed ? (
                <p className="mt-0.5 text-xs text-destructive" role="alert">
                  {m.failed}{" "}
                  <button
                    type="button"
                    className="rounded px-1 py-2 underline"
                    onClick={() => {
                      setPending((cur) => cur.map((x) => (x.tempId === m.tempId ? { ...x, failed: undefined } : x)));
                      startTransition(() => void submit(m.tempId, m.body));
                    }}
                  >
                    Retry
                  </button>{" "}
                  <button type="button" className="rounded px-1 py-2 underline" onClick={() => setPending((cur) => cur.filter((x) => x.tempId !== m.tempId))}>
                    Discard
                  </button>
                </p>
              ) : (
                <p className="mt-0.5 text-xs text-muted-foreground">Sending...</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {unseen > 0 && (
        <div className="relative">
          <Button size="sm" variant="warm" className="absolute -top-10 left-1/2 -translate-x-1/2 shadow" onClick={scrollToBottom}>
            <ArrowDown className="mr-1 h-4 w-4" /> {unseen} new message{unseen > 1 ? "s" : ""}
          </Button>
        </div>
      )}
      {/* Always rendered so screen readers pick up changes to it. */}
      <p className="px-3 pb-1 text-xs text-muted-foreground empty:hidden" role="status" aria-live="polite">{error ?? notice}</p>

      {p.canSend ? (
        <form onSubmit={onSend} className="flex items-end gap-2 border-t bg-card p-3">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            maxLength={MAX_BODY_LENGTH}
            rows={1}
            aria-label="Message"
            placeholder="Write a message (Enter to send, Shift+Enter for a new line)"
            className="min-h-[44px] resize-none rounded-2xl"
          />
          <Button type="submit" variant="warm" size="icon" aria-label="Send" disabled={!draft.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      ) : (
        <p className="border-t bg-card p-3 text-center text-sm text-muted-foreground">
          {p.sendNotice ?? "You can read this chat but not send messages."}
        </p>
      )}
    </div>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </button>
  );
}
