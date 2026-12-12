"use client";

import { useState } from "react";
import {
  patentCatalog as defaultPatents,
  certificationCatalog as defaultCerts,
} from "@/data/certifications";
import { siteConfig } from "@/data/site";
import { CertificationItem, PatentItem, SiteSettingsData } from "@/types";
import { CertificateModal } from "./CertificateModal";

interface GridSectionProps {
  settings?: SiteSettingsData;
  patents?: PatentItem[];
  certifications?: CertificationItem[];
}

export function GridSection({
  settings,
  patents,
  certifications,
}: GridSectionProps = {}) {
  const patentCatalog = patents && patents.length > 0 ? patents : defaultPatents;
  const certificationCatalog =
    certifications && certifications.length > 0 ? certifications : defaultCerts;
  const institute = settings?.educationInstitute || siteConfig.educationInstitute;
  const degree = settings?.degree || siteConfig.degree;
  const academicYear = settings?.academicYear || siteConfig.academicYear;
  const [selectedCert, setSelectedCert] = useState<CertificationItem | null>(null);

  return (
    <section
      id="credentials"
      className="py-24 bg-transparent border-b border-[#1a1c2e] relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <span className="w-2 h-6 bg-[#ff003f] shadow-[0_0_8px_rgba(255,0,63,0.5)]" />
              <span className="font-mono text-xs tracking-widest text-[#ff003f] uppercase font-bold">
                EDUCATION & CREDENTIALS
              </span>
              <span className="font-mono text-xs text-[#9496a8] uppercase">
                ACADEMICS, PATENTS & CERTIFICATIONS
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f8fafc]">
              Patents, Academic Base & Certifications
            </h2>
          </div>

          <div className="font-mono text-xs text-[#10b981]">
            02 PATENTS PUBLISHED // OFFICIALLY REGISTERED
          </div>
        </div>

        {/* 1. Education Banner */}
        <div className="bg-[#050508] border border-[#1a1c2e] p-6 telemetry-bracket mb-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-[#1a1c2e] pb-4 mb-4 gap-2">
            <div>
              <span className="font-mono text-xs text-[#6366f1] font-bold uppercase tracking-wider">
                ACADEMIC FOUNDATION
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-[#f8fafc] mt-1">
                {institute}
              </h3>
            </div>
            <div className="font-mono text-xs text-right">
              <span className="text-[#f8fafc] font-semibold block">B.TECH PROGRAM</span>
              <span className="text-[#10b981] block">CURRENT: {academicYear.toUpperCase()}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-mono">
            <div>
              <span className="text-[#9496a8] uppercase block">DEGREE PROGRAM</span>
              <span className="text-sm text-[#f8fafc] font-semibold mt-1 block">
                {degree} ({academicYear})
              </span>
              <p className="text-xs text-[#9496a8] mt-2 font-sans leading-relaxed">
                Focused coursework in Data Structures, Object-Oriented Programming,
                Machine Learning, and Embedded Systems.
              </p>
            </div>
            <div>
              <span className="text-[#9496a8] uppercase block">CORE INTERESTS</span>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {[
                  "AI & Machine Learning",
                  "Software Engineering",
                  "Distributed Systems",
                  "Cybersecurity",
                  "Embedded Systems",
                  "Robotics",
                ].map((item) => (
                  <span
                    key={item}
                    className="px-2.5 py-1 bg-[#0f101a] border border-[#1a1c2e] text-[11px] text-[#f8fafc] hover:border-[#6366f1]/40 transition-colors"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 2. Published Indian Patents Showcase */}
        <div className="mb-10 space-y-4">
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="text-[#10b981] font-bold tracking-wider uppercase">
              PUBLISHED PATENTS // GOVERNMENT OF INDIA
            </span>
            <span className="text-[#9496a8]">THE PATENT OFFICE JOURNAL</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {patentCatalog.map((patent) => (
              <div
                key={patent.id}
                className="bg-[#050508] border border-[#1a1c2e] hover:border-[#10b981] transition-colors p-6 telemetry-bracket flex flex-col justify-between"
              >
                <div>
                  {/* Patent Header */}
                  <div className="flex items-center justify-between border-b border-[#1a1c2e] pb-3 mb-4 font-mono text-xs">
                    <span className="text-[#10b981] font-bold">
                      APPLICATION NO: {patent.appNo}
                    </span>
                    <span className="px-2 py-0.5 bg-[#10b981]/10 text-[#10b981] border border-[#10b981]/30 text-[10px]">
                      {patent.status}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-[#f8fafc] leading-snug">
                    {patent.title}
                  </h3>

                  <div className="mt-3 space-y-1 font-mono text-[11px] text-[#9496a8]">
                    <div>JOURNAL: {patent.journal}</div>
                    <div>PUBLICATION DATE: {patent.publicationDate}</div>
                    <div>APPLICANT: {patent.applicant}</div>
                    <div>INVENTORS: {patent.inventors.join(", ")}</div>
                  </div>

                  <p className="text-xs text-[#9496a8] mt-4 leading-relaxed font-sans border-t border-[#1a1c2e] pt-3">
                    {patent.abstract}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-[#1a1c2e] flex items-center justify-between font-mono text-[10px] text-[#9496a8]">
                  <span>JURISDICTION: INDIA</span>
                  <span className="text-[#10b981]">OFFICIALLY PUBLISHED</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Verified Certifications Grid */}
        <div className="space-y-4">
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="text-[#ff003f] font-bold tracking-wider uppercase">
              VERIFIED TECHNICAL CERTIFICATIONS
            </span>
            <span className="text-[#9496a8]">CREDENTIAL VERIFICATION</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {certificationCatalog.map((cert) => (
              <div
                key={cert.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedCert(cert)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedCert(cert);
                  }
                }}
                className="bg-[#050508] border border-[#1a1c2e] hover:border-[#6366f1]/80 focus:outline-none focus:border-[#818cf8] hover:shadow-[0_0_20px_rgba(99,102,241,0.18)] transition-all duration-200 p-5 flex flex-col justify-between font-mono telemetry-bracket cursor-pointer group"
              >
                <div>
                  {/* Certificate Document Header Banner */}
                  <div className="relative mb-3 p-2.5 bg-[#0f101a] border border-[#1a1c2e] group-hover:border-[#6366f1]/50 transition-colors flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <svg
                        className="w-4 h-4 text-[#ff003f]"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="square"
                          strokeLinejoin="miter"
                          strokeWidth={2}
                          d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
                        />
                      </svg>
                      <span className="text-[10px] text-[#f8fafc] font-bold uppercase tracking-wider">
                        CREDENTIAL SUMMARY
                      </span>
                    </div>
                    <span className="text-[9px] text-[#10b981] font-bold uppercase">
                      OPEN PREVIEW
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-[#9496a8] pb-2 border-b border-[#1a1c2e]">
                    <span>{cert.issuer}</span>
                    <span>{cert.issueDate}</span>
                  </div>

                  <h4 className="text-sm font-bold text-[#f8fafc] font-sans mt-3 group-hover:text-white transition-colors">
                    {cert.title}
                  </h4>

                  {cert.hours && (
                    <span className="inline-block mt-1 text-[11px] text-[#ff003f] font-semibold">
                      LENGTH: {cert.hours}
                    </span>
                  )}

                  <div className="mt-3 flex flex-wrap gap-1">
                    {cert.topics.map((topic) => (
                      <span
                        key={topic}
                        className="px-2 py-0.5 bg-[#0f101a] text-[10px] text-[#9496a8]"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-[#1a1c2e] flex items-center justify-between text-[11px]">
                  {cert.credentialId ? (
                    <span className="text-[#9496a8] text-[9px] truncate max-w-[120px]">
                      ID: {cert.credentialId}
                    </span>
                  ) : (
                    <span className="text-[#9496a8] text-[9px]">VERIFIED</span>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCert(cert);
                    }}
                    className="px-2.5 py-1 bg-[#6366f1]/10 hover:bg-[#6366f1] text-[#818cf8] hover:text-white border border-[#6366f1]/40 hover:border-[#6366f1] transition-all font-bold text-[10px] inline-flex items-center space-x-1"
                  >
                    <span>VIEW CERTIFICATE</span>
                    <span>&rarr;</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Direct Certificate Modal Preview */}
      <CertificateModal
        key={selectedCert?.id}
        certificate={selectedCert}
        onClose={() => setSelectedCert(null)}
      />
    </section>
  );
}
