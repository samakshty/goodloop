import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/site";

const sans = DM_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const heading = Fraunces({ subsets: ["latin"], variable: "--font-heading", display: "swap", axes: ["opsz"] });
// Devanagari fallback so Hindi words render in a matching face (used via :lang(hi) / .font-deva)
const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-deva", display: "swap" });

const title = `${SITE_NAME}: find volunteering opportunities near you`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: title, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "volunteering",
    "volunteer opportunities near me",
    "blood donation camp",
    "food donation drive",
    "clothes donation",
    "community service",
    "social work",
    "NGO events",
    "volunteer registration",
  ],
  openGraph: { type: "website", siteName: SITE_NAME, title, description: SITE_DESCRIPTION, url: "/", locale: "en" },
  twitter: { card: "summary_large_image", title, description: SITE_DESCRIPTION },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#b4531a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${heading.variable} ${deva.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("goodloop-theme")==="dark")document.documentElement.classList.add("dark")}catch{}`,
          }}
        />
      </head>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <Navbar />
        <main id="main" className="container flex-1 py-8">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
