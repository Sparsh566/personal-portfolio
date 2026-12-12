"use client";

import { useState } from "react";
import { skillCategories as defaultSkillCategories } from "@/data/skills";
import { SkillCategory } from "@/types";

interface TelemetrySectionProps {
  categories?: SkillCategory[];
}

export function TelemetrySection({ categories }: TelemetrySectionProps = {}) {
  const skillCategories =
    categories && categories.length > 0 ? categories : defaultSkillCategories;
  const [selectedCluster, setSelectedCluster] = useState<string>("ALL");

  const filteredClusters =
    selectedCluster === "ALL"
      ? skillCategories
      : skillCategories.filter((cat) => cat.cluster === selectedCluster);

  return (
    <section
      id="skills"
      className="py-24 bg-transparent border-b border-[#1a1c2e] relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <span className="w-2 h-6 bg-[#ff003f] shadow-[0_0_8px_rgba(255,0,63,0.5)]" />
              <span className="font-mono text-xs tracking-widest text-[#ff003f] uppercase font-bold">
                SKILLS & TOOLING
              </span>
              <span className="font-mono text-xs text-[#9496a8] uppercase">
                TECHNICAL MATRIX
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f8fafc]">
              Core Competencies & Stack
            </h2>
          </div>

          <span className="font-mono text-xs text-[#9496a8]">
            {skillCategories.length} TECHNICAL DOMAINS
          </span>
        </div>

        {/* Cluster Selector Tabs */}
        <div className="flex flex-wrap gap-2 mb-8 font-mono text-xs">
          <button
            type="button"
            onClick={() => setSelectedCluster("ALL")}
            className={`px-3.5 py-1.5 border transition-colors cursor-pointer ${
              selectedCluster === "ALL"
                ? "border-[#6366f1] bg-[#6366f1] text-white font-bold shadow-sm shadow-[#6366f1]/30"
                : "border-[#1a1c2e] text-[#9496a8] hover:text-[#f8fafc] hover:border-[#6366f1]/60 bg-[#050508]"
            }`}
          >
            ALL SKILLS
          </button>
          {skillCategories.map((cat) => {
            const isSelected = selectedCluster === cat.cluster;
            return (
              <button
                key={cat.cluster}
                type="button"
                onClick={() => setSelectedCluster(cat.cluster)}
                className={`px-3.5 py-1.5 border transition-colors cursor-pointer ${
                  isSelected
                    ? "border-[#6366f1] bg-[#6366f1] text-white font-bold shadow-sm shadow-[#6366f1]/30"
                    : "border-[#1a1c2e] text-[#9496a8] hover:text-[#f8fafc] hover:border-[#6366f1]/60 bg-[#050508]"
                }`}
              >
                {cat.cluster}
              </button>
            );
          })}
        </div>

        {/* Skills Clusters Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredClusters.map((category) => (
            <div
              key={category.cluster}
              className="bg-[#050508]/90 border border-[#1a1c2e] p-5 telemetry-bracket flex flex-col justify-between hover:border-[#6366f1]/60 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[#1a1c2e] pb-2.5 mb-4 font-mono text-[11px]">
                  <span className="text-[#9496a8] uppercase">
                    {category.subsystem}
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6366f1]" />
                </div>

                <h3 className="font-mono text-sm font-bold text-[#f8fafc] tracking-wide mb-4">
                  {category.cluster}
                </h3>

                <div className="flex flex-wrap gap-1.5">
                  {category.items.map((skill) => (
                    <span
                      key={skill}
                      className="px-2.5 py-1 bg-[#0f101a] border border-[#1a1c2e] text-xs font-mono text-[#f8fafc] hover:border-[#6366f1] hover:text-[#818cf8] transition-colors"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-4 mt-6 border-t border-[#1a1c2e] flex items-center justify-between font-mono text-[10px] text-[#9496a8]">
                <span>{category.items.length} TECHNOLOGIES</span>
                <span className="text-[#818cf8]">ACTIVE</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
