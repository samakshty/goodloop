// OWNER: Saransh. Transport-agnostic chat contract (#82). UI code depends ONLY on this file's types
// and on the ChatApi functions it receives; how messages travel (polling now; Pusher, Ably or Neon
// Realtime later) is an implementation detail behind ChatApi.

export type ChatAuthor = { id: string; name: string; initials: string }; // never email

export type ChatMessage = {
  id: string;
  orgId: string;
  author: ChatAuthor;
  /** ISO string. */
  createdAt: string;
  /** Empty when deleted; deleted bodies never leave the server. */
  body: string;
  deleted: boolean;
};

/** `after`: messages newer than this id (polling). `before`: older than this id (history). Neither: latest page. */
export type ListMessagesInput = { orgId: string; after?: string; before?: string; limit?: number };

/** Messages are always oldest first. hasMore: older history exists (latest/before) or newer messages exist (after). */
export type ListMessagesResult =
  | { ok: true; messages: ChatMessage[]; hasMore: boolean }
  | { ok: false; error: string };

export type SendMessageResult = { ok: true; message: ChatMessage } | { ok: false; error: string };
export type ActionResult = { ok: true } | { ok: false; error: string };

export interface ChatApi {
  listMessages(input: ListMessagesInput): Promise<ListMessagesResult>;
  sendMessage(orgId: string, body: string): Promise<SendMessageResult>;
  deleteMessage(messageId: string): Promise<ActionResult>;
}
