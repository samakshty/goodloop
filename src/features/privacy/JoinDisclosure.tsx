import Link from "next/link";
import { JOIN_DISCLOSURE } from "./rules";

/**
 * Must be rendered next to EVERY way of joining an organisation: Join, Request to join, and accepting an invite.
 *   <JoinDisclosure />
 */
export function JoinDisclosure() {
  return (
    <p className="text-xs text-muted-foreground" data-testid="join-disclosure">
      {JOIN_DISCLOSURE} <Link href="/privacy" className="underline">Privacy</Link>
    </p>
  );
}
