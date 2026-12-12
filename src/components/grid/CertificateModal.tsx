"use client";

import { useEffect, useState } from "react";
import { CertificationItem } from "@/types";
import { trackEvent } from "@/components/telemetry/VisitorTracker";

interface CertificateModalProps {
  certificate: CertificationItem | null;
  onClose: () => void;
}

export function CertificateModal({ certificate, onClose }: CertificateModalProps) {
  const [activeTab, setActiveTab] = useState<"certificate" | "syllabus">("certificate");

  useEffect(() => {
    if (!certificate) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    trackEvent("cert_view", `${certificate.issuer}: ${certificate.title}`);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [certificate, onClose]);

  if (!certificate) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={certificate.title}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-8 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-[#050508] border-2 border-[#1a1c2e] p-4 sm:p-6 md:p-8 telemetry-bracket shadow-2xl max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Control Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#1a1c2e] pb-4 mb-4 gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <span className="w-2 h-4 bg-[#ff003f]" />
              <span className="font-mono text-[10px] sm:text-xs text-[#ff003f] font-bold uppercase tracking-widest">
                CREDENTIAL RECORD // {certificate.issuer.toUpperCase()}
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-[#f8fafc] mt-1 font-sans">
              {certificate.title}
            </h3>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs">
            {certificate.verifyUrl && (
              <a
                href={certificate.verifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 bg-[#6366f1] hover:bg-[#4f46e5] text-white font-bold transition-colors inline-flex items-center space-x-1 border border-[#6366f1] shadow-md shadow-[#6366f1]/25"
              >
                <span>VERIFY ONLINE</span>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 border border-[#1a1c2e] hover:border-[#6366f1] text-[#9496a8] hover:text-white transition-colors bg-[#0a0b12] cursor-pointer"
              aria-label="Close modal"
            >
              ESC &times;
            </button>
          </div>
        </div>

        {/* View Switcher */}
        <div className="flex border-b border-[#1a1c2e] mb-4 font-mono text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("certificate")}
            className={`px-4 py-2 font-bold transition-colors border-b-2 -mb-[1px] cursor-pointer ${
              activeTab === "certificate"
                ? "border-[#6366f1] text-white bg-[#0a0b12]"
                : "border-transparent text-[#9496a8] hover:text-[#f8fafc]"
            }`}
          >
            CREDENTIAL DETAILS
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("syllabus")}
            className={`px-4 py-2 font-bold transition-colors border-b-2 -mb-[1px] cursor-pointer ${
              activeTab === "syllabus"
                ? "border-[#6366f1] text-white bg-[#0a0b12]"
                : "border-transparent text-[#9496a8] hover:text-[#f8fafc]"
            }`}
          >
            TOPICS & SYLLABUS
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto min-h-0 bg-[#000000] border border-[#1a1c2e] p-5 sm:p-7">
          {activeTab === "certificate" ? (
            <div className="space-y-6 font-mono text-xs">
              <div className="p-5 bg-[#0a0b12] border border-[#1a1c2e] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1a1c2e] pb-3">
                  <span className="text-[#818cf8] font-bold uppercase tracking-wider">
                    ISSUING ORGANIZATION: {certificate.issuer}
                  </span>
                  <span className="px-2 py-0.5 bg-[#10b981]/10 text-[#10b981] border border-[#10b981]/30 text-[10px]">
                    COMPLETED
                  </span>
                </div>

                <div>
                  <span className="text-[#9496a8] uppercase text-[10px] block">RECIPIENT</span>
                  <span className="text-lg font-bold text-[#f8fafc] font-sans">
                    Sparsh Goswami
                  </span>
                </div>

                <div>
                  <span className="text-[#9496a8] uppercase text-[10px] block">CREDENTIAL TITLE</span>
                  <span className="text-base font-bold text-[#f8fafc] font-sans">
                    {certificate.title}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 bg-[#0a0b12] border border-[#1a1c2e]">
                  <span className="text-[10px] text-[#9496a8] uppercase block">ISSUE DATE</span>
                  <span className="text-[#f8fafc] font-bold mt-0.5 block">
                    {certificate.issuedOnDetailed || certificate.issueDate}
                  </span>
                </div>

                {certificate.credentialId && (
                  <div className="p-3.5 bg-[#0a0b12] border border-[#1a1c2e]">
                    <span className="text-[10px] text-[#9496a8] uppercase block">CREDENTIAL / COURSE ID</span>
                    <span className="text-[#818cf8] font-bold mt-0.5 block break-all">
                      {certificate.credentialId}
                    </span>
                  </div>
                )}

                {certificate.hours && (
                  <div className="p-3.5 bg-[#0a0b12] border border-[#1a1c2e]">
                    <span className="text-[10px] text-[#9496a8] uppercase block">DURATION</span>
                    <span className="text-[#f8fafc] font-bold mt-0.5 block">
                      {certificate.hours}
                    </span>
                  </div>
                )}

                {certificate.instructor && (
                  <div className="p-3.5 bg-[#0a0b12] border border-[#1a1c2e]">
                    <span className="text-[10px] text-[#9496a8] uppercase block">INSTRUCTOR</span>
                    <span className="text-[#f8fafc] font-bold mt-0.5 block">
                      {certificate.instructor}
                    </span>
                  </div>
                )}

                {certificate.institution && (
                  <div className="p-3.5 bg-[#0a0b12] border border-[#1a1c2e]">
                    <span className="text-[10px] text-[#9496a8] uppercase block">ACADEMY / INSTITUTION</span>
                    <span className="text-[#f8fafc] font-bold mt-0.5 block">
                      {certificate.institution}
                    </span>
                  </div>
                )}

                {certificate.signatory && (
                  <div className="p-3.5 bg-[#0a0b12] border border-[#1a1c2e] sm:col-span-2">
                    <span className="text-[10px] text-[#9496a8] uppercase block">ISSUING AUTHORITY</span>
                    <span className="text-[#f8fafc] font-bold mt-0.5 block">
                      {certificate.signatory.name}
                    </span>
                    <span className="text-[11px] text-[#9496a8] font-sans block">
                      {certificate.signatory.title}, {certificate.signatory.organization}
                    </span>
                  </div>
                )}
              </div>

              {certificate.verifyUrl && (
                <div className="pt-4 border-t border-[#1a1c2e] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-[#9496a8]">
                    Issuer verification portal available online.
                  </span>
                  <a
                    href={certificate.verifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-[#ff003f] hover:bg-[#ff2a5b] text-white font-bold uppercase transition-colors shadow-md shadow-[#ff003f]/20 text-center"
                  >
                    OPEN VERIFICATION URL &rarr;
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6 text-xs sm:text-sm font-mono text-[#9496a8]">
              <div className="p-4 bg-[#0a0b12] border border-[#1a1c2e] space-y-2">
                <span className="text-[#ff003f] font-bold uppercase block">
                  CURRICULUM SPECIFICATION
                </span>
                <h4 className="text-base font-bold text-[#f8fafc]">
                  {certificate.title}
                </h4>
                <div className="text-xs text-[#9496a8]">
                  Issued by: <span className="text-[#f8fafc]">{certificate.issuer}</span> {"//"} Date: <span className="text-[#10b981]">{certificate.issueDate}</span>
                </div>
                {certificate.hours && (
                  <div className="text-xs text-[#818cf8]">
                    Verified Hours: {certificate.hours}
                  </div>
                )}
              </div>

              <div>
                <span className="text-[#f8fafc] font-bold uppercase block mb-3">
                  COVERED TOPICS & COMPETENCIES:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {certificate.topics.map((topic, i) => (
                    <div
                      key={topic}
                      className="p-3 bg-[#0f101a] border border-[#1a1c2e] flex items-center space-x-2"
                    >
                      <span className="text-[#818cf8] font-bold">0{i + 1}.</span>
                      <span className="text-[#f8fafc] font-sans">{topic}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Bottom Bar */}
        <div className="flex items-center justify-between pt-3 font-mono text-[10px] sm:text-xs text-[#9496a8]">
          <span>
            SPARSH GOSWAMI // {certificate.credentialId || "CREDENTIAL"}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-[#ff003f] hover:underline uppercase font-bold cursor-pointer"
          >
            CLOSE PREVIEW
          </button>
        </div>
      </div>
    </div>
  );
}
