import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="card-elevated mx-auto max-w-md p-10 text-center">
      <p className="text-h3">We couldn&apos;t find that organisation.</p>
      <Button asChild variant="warm" className="mt-5"><Link href="/orgs">Browse organisations</Link></Button>
    </div>
  );
}
