import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/data/site";

export const metadata: Metadata = {
  title: `Privacy Policy | ${siteConfig.name}`,
  description:
    "Privacy notice explaining portfolio analytics, traffic source attribution, and contact form handling.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#000000] text-[#f8fafc] relative">
      <div className="fixed inset-0 nocturne-grid-bg opacity-60 pointer-events-none" aria-hidden="true" />

      <main className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        <div className="flex items-center justify-between border-b border-[#1a1c2e] pb-6">
          <div>
            <div className="flex items-center space-x-2 font-mono text-xs text-[#ff003f] uppercase font-bold tracking-widest">
              <span className="w-2 h-4 bg-[#ff003f]" />
              <span>PRIVACY & DATA HANDLING</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#f8fafc] mt-2">
              Privacy Policy
            </h1>
          </div>

          <Link
            href="/"
            className="px-4 py-2 border border-[#1a1c2e] hover:border-[#6366f1] text-xs font-mono text-[#cbd5e1] hover:text-white bg-[#050508] transition-colors"
          >
            &larr; BACK TO PORTFOLIO
          </Link>
        </div>

        <div className="space-y-6 text-sm text-[#cbd5e1] leading-relaxed">
          <section className="p-6 bg-[#050508] border border-[#1a1c2e] telemetry-bracket space-y-3">
            <h2 className="font-mono text-sm font-bold text-[#818cf8] uppercase">
              1. Portfolio Visit & Interaction Telemetry
            </h2>
            <p>
              To understand which projects, resume sections, and shared links (such as
              LinkedIn, GitHub, or resume URLs) are most helpful to visitors, this site
              logs basic visit and interaction events (page views, resume opens, and
              credential previews).
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-[#9496a8]">
              <li>
                Recorded fields include coarse location (city/region/country when
                available from request headers or GeoIP lookup), general device/OS/browser
                category, referrer or campaign query tag, and masked IP prefix.
              </li>
              <li>
                This site does <strong className="text-[#f8fafc]">not</strong> set
                advertising cookies, record keystrokes, track mouse movements, or expose
                visitor telemetry publicly.
              </li>
              <li>
                All visitor logs are private and visible only to the portfolio owner.
              </li>
            </ul>
          </section>

          <section className="p-6 bg-[#050508] border border-[#1a1c2e] telemetry-bracket space-y-3">
            <h2 className="font-mono text-sm font-bold text-[#818cf8] uppercase">
              2. Contact Form Submissions
            </h2>
            <p>
              When you submit the contact form, your name, email address, subject, and
              message are transmitted to my inbox ({siteConfig.email}) via Gmail SMTP so I
              can respond to your inquiry. Submitted contact information is never sold or
              shared with third parties.
            </p>
          </section>

          <section className="p-6 bg-[#050508] border border-[#1a1c2e] telemetry-bracket space-y-3">
            <h2 className="font-mono text-sm font-bold text-[#818cf8] uppercase">
              3. Infrastructure & Third-Party Services
            </h2>
            <p className="text-[#9496a8]">
              This portfolio is hosted on Vercel, uses Gmail SMTP for message delivery,
              and may use Upstash Redis for persistent server-side event storage. External
              links (GitHub, LinkedIn, Udemy, Infosys verification) are governed by their
              respective platforms&apos; privacy policies.
            </p>
          </section>

          <section className="p-6 bg-[#050508] border border-[#1a1c2e] telemetry-bracket space-y-3">
            <h2 className="font-mono text-sm font-bold text-[#818cf8] uppercase">
              4. Inquiries & Data Removal
            </h2>
            <p className="text-[#9496a8]">
              If you have questions about this policy or would like a recorded message or
              log entry removed, email{" "}
              <a
                href={`mailto:${siteConfig.email}`}
                className="text-[#ff2238] hover:underline font-mono"
              >
                {siteConfig.email}
              </a>
              .
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
