import type { Metadata } from "next";
import "./globals.css";
import { siteConfig } from "@/data/site";
import { getSiteUrl } from "@/lib/site-url";
import { VisitorTracker } from "@/components/telemetry/VisitorTracker";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: siteConfig.title,
  description: siteConfig.description,
  metadataBase: new URL(siteUrl),
  authors: [{ name: siteConfig.author }],
  creator: siteConfig.author,
  publisher: siteConfig.author,
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: siteConfig.title,
    description: siteConfig.description,
    url: siteUrl,
    siteName: siteConfig.name,
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: siteConfig.name,
        url: siteUrl,
        description: siteConfig.description,
      },
      {
        "@type": "Person",
        name: siteConfig.name,
        url: siteUrl,
        email: siteConfig.email,
        jobTitle: "AI & Software Engineering Student",
        affiliation: {
          "@type": "CollegeOrUniversity",
          name: siteConfig.educationInstitute,
        },
        sameAs: [siteConfig.github, siteConfig.linkedin],
      },
    ],
  };

  return (
    <html lang="en" className="dark">
      <body className="bg-[#000000] text-[#f8fafc] antialiased selection:bg-[#ff003f] selection:text-white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <VisitorTracker />
        {children}
      </body>
    </html>
  );
}
