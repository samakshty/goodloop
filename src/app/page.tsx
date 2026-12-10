import type { Metadata } from "next";
import { Suspense } from "react";
import { Hero } from "@/components/landing/Hero";
import { Causes } from "@/components/landing/Causes";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Audience, CtaBand, Trust } from "@/components/landing/Closing";
import { FeaturedEvents, FeaturedOrgs, ImpactStats, SectionSkeleton } from "@/components/landing/Live";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Structured data so search engines understand what the site is (and can offer a search box).
function jsonLd() {
  const url = siteUrl();
  return JSON.stringify([
    { "@context": "https://schema.org", "@type": "Organization", name: SITE_NAME, url, description: SITE_DESCRIPTION },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url,
      potentialAction: {
        "@type": "SearchAction",
        target: `${url}/events?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ]).replace(/</g, "\\u003c");
}

export default function HomePage() {
  // The root layout wraps pages in a centred container; this breaks out so sections run edge to edge.
  return (
    <div className="relative left-1/2 -mt-8 -mb-8 w-screen -translate-x-1/2">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd() }} />
      <Hero />
      <Suspense fallback={null}><ImpactStats /></Suspense>
      <Causes />
      <HowItWorks />
      <Suspense fallback={<SectionSkeleton />}><FeaturedEvents /></Suspense>
      <Suspense fallback={<SectionSkeleton />}><FeaturedOrgs /></Suspense>
      <Audience />
      <Trust />
      <CtaBand />
    </div>
  );
}
