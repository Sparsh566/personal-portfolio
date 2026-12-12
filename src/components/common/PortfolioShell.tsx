"use client";

import { useEffect, useState } from "react";
import { useLenis } from "@/hooks/useLenis";
import { Navigation } from "@/components/common/Navigation";
import { HeroSection } from "@/components/hero/HeroSection";
import { DriverProfile } from "@/components/profile/DriverProfile";
import { RaceEngineeringSection } from "@/components/race-engineering/RaceEngineeringSection";
import { GarageSection } from "@/components/garage/GarageSection";
import { TelemetrySection } from "@/components/telemetry/TelemetrySection";
import { RaceLogSection } from "@/components/race-log/RaceLogSection";
import { GridSection } from "@/components/grid/GridSection";
import { RadioContactSection } from "@/components/radio/RadioContactSection";
import { Footer } from "@/components/common/Footer";
import { ResumeModal } from "@/components/common/ResumeModal";
import { PublicPortfolioData } from "@/types";

const SECTION_IDS = [
  "hero",
  "about",
  "featured",
  "projects",
  "skills",
  "experience",
  "credentials",
  "contact",
];

interface PortfolioShellProps {
  data: PublicPortfolioData;
}

export function PortfolioShell({ data }: PortfolioShellProps) {
  useLenis();

  const [activeSection, setActiveSection] = useState("hero");
  const [isResumeOpen, setIsResumeOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
      if (atBottom) {
        setActiveSection("contact");
        return;
      }

      const scrollPosition = window.scrollY + 200;

      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          const top = rect.top + window.scrollY;
          const height = rect.height;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(id);
            break;
          }
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-[#000000] text-[#f8fafc] relative">
      {/* Nocturne Background Grid & Ambient Lighting */}
      <div className="fixed inset-0 pointer-events-none z-0" aria-hidden="true">
        <div className="absolute inset-0 nocturne-grid-bg opacity-80" />
        <div className="absolute top-[20%] -left-32 w-[650px] h-[650px] rounded-full bg-[radial-gradient(ellipse_at_center,_rgba(99,102,241,0.08),transparent_70%)] blur-[120px]" />
        <div className="absolute top-[50%] -right-32 w-[700px] h-[700px] rounded-full bg-[radial-gradient(ellipse_at_center,_rgba(255,0,63,0.05),transparent_70%)] blur-[130px]" />
        <div className="absolute top-[75%] left-1/4 w-[750px] h-[750px] rounded-full bg-[radial-gradient(ellipse_at_center,_rgba(99,102,241,0.07),transparent_70%)] blur-[140px]" />
      </div>

      {/* Top Navigation */}
      <Navigation
        activeSection={activeSection}
        settings={data.settings}
        onOpenResume={() => setIsResumeOpen(true)}
      />

      {/* Main Content */}
      <main className="relative z-10">
        <HeroSection
          settings={data.settings}
          onOpenResume={() => setIsResumeOpen(true)}
        />
        <DriverProfile settings={data.settings} />
        <RaceEngineeringSection projects={data.featuredProjects} />
        <GarageSection projects={data.otherProjects} />
        <TelemetrySection categories={data.skillCategories} />
        <RaceLogSection
          internships={data.internships}
          leadership={data.leadership}
          achievements={data.achievements}
        />
        <GridSection
          settings={data.settings}
          patents={data.patents}
          certifications={data.certifications}
        />
        <RadioContactSection settings={data.settings} />
      </main>

      {/* Footer */}
      <div className="relative z-10">
        <Footer settings={data.settings} />
      </div>

      {/* Interactive Resume Preview & Download Modal */}
      {isResumeOpen && (
        <ResumeModal
          isOpen={isResumeOpen}
          settings={data.settings}
          onClose={() => setIsResumeOpen(false)}
        />
      )}
    </div>
  );
}
