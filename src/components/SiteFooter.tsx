import Link from "next/link";
import { Logo } from "@/components/Logo";

const groups = [
  { title: "Explore", links: [{ href: "/events", label: "Events" }, { href: "/orgs", label: "Organisations" }, { href: "/signup?as=organiser", label: "Organise an event" }] },
  { title: "GoodLoop", links: [{ href: "/about", label: "About" }, { href: "/login", label: "Log in" }, { href: "/signup", label: "Sign up" }] },
  { title: "Trust and legal", links: [{ href: "/privacy", label: "Privacy" }, { href: "/terms", label: "Terms" }, { href: "/grievance", label: "Grievance" }] },
];

export function SiteFooter() {
  return (
    <footer className="border-t bg-card/60">
      <div className="divider-scallop" aria-hidden />
      <div className="container grid gap-10 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-xs">
          <Link href="/" aria-label="GoodLoop home" className="inline-block rounded-lg"><Logo /></Link>
          <p className="mt-3 text-sm text-muted-foreground">
            Volunteering, made local. Find a cause, join your neighbours, and see the difference you make together.
          </p>
        </div>
        {groups.map((g) => (
          <nav key={g.title} aria-label={g.title}>
            <h2 className="font-sans text-sm font-semibold tracking-normal text-foreground">{g.title}</h2>
            <ul className="mt-3 space-y-1">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="-mx-1 inline-flex min-h-9 items-center rounded-md px-1 text-sm text-muted-foreground transition-colors hover:text-primary">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t">
        <p className="container py-5 text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} GoodLoop. Made with care in India.
        </p>
      </div>
    </footer>
  );
}
