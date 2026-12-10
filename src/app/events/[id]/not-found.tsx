// OWNER: Anousha.
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/brand";

export default function NotFound() {
  return (
    <EmptyState
      title="We couldn't find that opportunity."
      description="It may have been cancelled or the link may be mistyped. Plenty of other ways to help are waiting."
      action={
        <Button asChild variant="warm">
          <Link href="/events">Browse events</Link>
        </Button>
      }
    />
  );
}
