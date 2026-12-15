"use client";

import { useMemo, useState } from "react";
import { VisitorMailCard } from "@/components/telemetry/VisitorMailCard";
import { AnalyticsRange, AnalyticsSummary, VisitorLogEntry } from "@/types";

interface AdminAnalyticsTabProps {
  visitors: VisitorLogEntry[];
  summary: AnalyticsSummary | null;
  range: AnalyticsRange;
  loading: boolean;
  onRangeChange: (next: AnalyticsRange) => void;
  onPurgeLogs: (olderThanDays?: number) => Promise<void>;
  onNavigateLinks: () => void;
}

const RANGE_OPTIONS: { id: AnalyticsRange; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
  { id: "all", label: "All Time" },
];

function DeltaBadge({ delta }: { delta: number | null | undefined }) {
  if (delta === null || delta === undefined) {
    return (
      <span className="text-[10px] text-[#9496a8] font-mono block mt-1">
        No baseline yet
      </span>
    );
  }
  const positive = delta >= 0;
  return (
    <span
      className={`text-[10px] font-mono font-bold block mt-1 ${
        positive ? "text-[#10b981]" : "text-[#ff003f]"
      }`}
    >
      {positive ? `+${delta}%` : `${delta}%`} vs prev period
    </span>
  );
}

export function AdminAnalyticsTab({
  visitors,
  summary,
  range,
  loading,
  onRangeChange,
  onPurgeLogs,
  onNavigateLinks,
}: AdminAnalyticsTabProps) {
  const [sourceFilter, setSourceFilter] = useState<
    "ALL" | "linkedin" | "resume" | "github" | "other" | "resume_events" | "project_views"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [purging, setPurging] = useState(false);

  const eventStats = useMemo(() => {
    const linkedin = visitors.filter((v) => v.sourceChannel === "linkedin").length;
    const resume = visitors.filter((v) => v.sourceChannel === "resume").length;
    const github = visitors.filter((v) => v.sourceChannel === "github").length;
    const resumeEvents = visitors.filter(
      (v) => v.event === "resume_view" || v.event === "resume_download"
    ).length;
    const projectViews = visitors.filter((v) => v.event === "project_view").length;
    return { linkedin, resume, github, resumeEvents, projectViews };
  }, [visitors]);

  const filteredVisitors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visitors.filter((v) => {
      if (sourceFilter === "resume_events") {
        if (v.event !== "resume_view" && v.event !== "resume_download") return false;
      } else if (sourceFilter === "project_views") {
        if (v.event !== "project_view") return false;
      } else if (sourceFilter === "other") {
        if (
          v.sourceChannel === "linkedin" ||
          v.sourceChannel === "resume" ||
          v.sourceChannel === "github"
        ) {
          return false;
        }
      } else if (sourceFilter !== "ALL") {
        if (v.sourceChannel !== sourceFilter) return false;
      }

      if (!q) return true;
      return (
        (v.location || "").toLowerCase().includes(q) ||
        (v.country || "").toLowerCase().includes(q) ||
        (v.sourceChannel || "").toLowerCase().includes(q) ||
        (v.utmCampaign || "").toLowerCase().includes(q) ||
        (v.detail || "").toLowerCase().includes(q) ||
        (v.browser || "").toLowerCase().includes(q)
      );
    });
  }, [visitors, sourceFilter, searchQuery]);

  const handlePurge = async (olderThanDays?: number) => {
    const promptMsg = olderThanDays
      ? `Delete analytics events older than ${olderThanDays} days?`
      : "Delete ALL recorded analytics events? Tracking links will remain.";
    if (!window.confirm(promptMsg)) return;
    setPurging(true);
    try {
      await onPurgeLogs(olderThanDays);
    } finally {
      setPurging(false);
    }
  };

  const funnel = summary?.funnel ?? {
    visits: summary?.pageViews ?? visitors.length,
    projectViews: eventStats.projectViews,
    resumeInteractions: eventStats.resumeEvents,
    contacts: visitors.filter((v) => v.event === "contact_submit").length,
  };
  const funnelMax = Math.max(funnel.visits, 1);

  const funnelSteps = [
    { label: "Portfolio Visits", value: funnel.visits, color: "#6366f1" },
    { label: "Project Inspections", value: funnel.projectViews, color: "#818cf8" },
    { label: "Resume Opens / Downloads", value: funnel.resumeInteractions, color: "#10b981" },
    { label: "Contact Submissions", value: funnel.contacts, color: "#ff003f" },
  ];

  return (
    <div className="space-y-8">
      {/* Header & Range Controls */}
      <section className="bg-[#050508] border border-[#1a1c2e] p-6 telemetry-bracket space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#1a1c2e] pb-4">
          <div>
            <span className="font-mono text-xs text-[#10b981] uppercase font-bold tracking-wider">
              PRIVACY-CONSCIOUS ANALYTICS (ASIA/KOLKATA)
            </span>
            <h2 className="text-xl font-bold text-[#f8fafc] mt-1">
              Traffic, Attribution &amp; Conversion Overview
            </h2>
            <p className="text-xs text-[#9496a8] mt-1">
              Estimated metrics exclude bots, link previews, ?test=1 checks, and signed-in admin activity. No raw IPs or ISP logs stored.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={loading}
                onClick={() => onRangeChange(opt.id)}
                className={`px-3 py-1.5 border cursor-pointer transition-colors ${
                  range === opt.id
                    ? "bg-[#6366f1] border-[#6366f1] text-white font-bold"
                    : "bg-[#0a0b12] border-[#1a1c2e] text-[#9496a8] hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Period KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 font-mono">
          <div className="bg-[#0a0b12] border border-[#1a1c2e] p-4">
            <span className="text-[10px] text-[#9496a8] uppercase block">Page Views</span>
            <span className="text-2xl font-bold text-[#f8fafc] mt-1 block">
              {summary?.pageViews ?? 0}
            </span>
            <DeltaBadge delta={summary?.pageViewsDeltaPct} />
          </div>
          <div className="bg-[#0a0b12] border border-[#1a1c2e] p-4">
            <span className="text-[10px] text-[#9496a8] uppercase block">Est. Sessions</span>
            <span className="text-2xl font-bold text-[#818cf8] mt-1 block">
              {summary?.uniqueSessions ?? 0}
            </span>
            <DeltaBadge delta={summary?.uniqueSessionsDeltaPct} />
          </div>
          <div className="bg-[#0a0b12] border border-[#1a1c2e] p-4">
            <span className="text-[10px] text-[#9496a8] uppercase block">Redirect Clicks</span>
            <span className="text-2xl font-bold text-[#cbd5e1] mt-1 block">
              {summary?.redirectClicks ?? 0}
            </span>
            <DeltaBadge delta={summary?.redirectClicksDeltaPct} />
          </div>
          <div className="bg-[#0a0b12] border border-[#1a1c2e] p-4">
            <span className="text-[10px] text-[#9496a8] uppercase block">Resume Actions</span>
            <span className="text-2xl font-bold text-[#10b981] mt-1 block">
              {summary?.resumeInteractions ?? 0}
            </span>
            <DeltaBadge delta={summary?.resumeInteractionsDeltaPct} />
          </div>
          <div className="bg-[#0a0b12] border border-[#1a1c2e] p-4 col-span-2 sm:col-span-1">
            <span className="text-[10px] text-[#9496a8] uppercase block">Contacts Sent</span>
            <span className="text-2xl font-bold text-[#ff003f] mt-1 block">
              {summary?.contactSubmissions ?? 0}
            </span>
            <button
              type="button"
              onClick={onNavigateLinks}
              className="text-[10px] text-[#818cf8] hover:underline mt-1 block cursor-pointer"
            >
              Manage /r/ Links &rarr;
            </button>
          </div>
        </div>

        {/* Conversion Funnel */}
        <div className="bg-[#0a0b12] border border-[#1a1c2e] p-5 space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#818cf8] font-bold uppercase">
              VISITOR CONVERSION FUNNEL ({range.toUpperCase()})
            </span>
            <span className="text-[10px] text-[#9496a8]">
              Ratio relative to page views
            </span>
          </div>
          <div className="space-y-2.5">
            {funnelSteps.map((step) => {
              const pct = Math.min(100, Math.round((step.value / funnelMax) * 100));
              return (
                <div key={step.label} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#cbd5e1]">{step.label}</span>
                    <span className="text-[#f8fafc] font-bold">
                      {step.value} ({funnel.visits > 0 ? pct : 0}%)
                    </span>
                  </div>
                  <div className="h-2 bg-[#000000] border border-[#1a1c2e] overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${funnel.visits > 0 ? Math.max(pct, step.value > 0 ? 3 : 0) : 0}%`,
                        backgroundColor: step.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Breakdown Panels */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
          <div className="bg-[#0a0b12] border border-[#1a1c2e] p-4 space-y-2.5">
            <span className="text-[#818cf8] font-bold uppercase block">
              TOP TRAFFIC SOURCES
            </span>
            {(summary?.topSources?.length ?? 0) === 0 ? (
              <p className="text-[11px] text-[#9496a8]">No attributed visits in range.</p>
            ) : (
              <ul className="space-y-1.5">
                {summary?.topSources.map((src) => (
                  <li key={src.channel} className="flex justify-between text-[11px]">
                    <span className="text-[#cbd5e1] uppercase">{src.channel}</span>
                    <span className="text-[#10b981] font-bold">{src.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-[#0a0b12] border border-[#1a1c2e] p-4 space-y-2.5">
            <span className="text-[#818cf8] font-bold uppercase block">
              APPROX. COUNTRIES
            </span>
            {(summary?.topCountries?.length ?? 0) === 0 ? (
              <p className="text-[11px] text-[#9496a8]">No country headers recorded yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {summary?.topCountries.map((geo) => (
                  <li key={geo.country} className="flex justify-between text-[11px]">
                    <span className="text-[#cbd5e1]">{geo.country}</span>
                    <span className="text-[#818cf8] font-bold">{geo.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-[#0a0b12] border border-[#1a1c2e] p-4 space-y-2.5">
            <span className="text-[#818cf8] font-bold uppercase block">
              MOST VIEWED PROJECTS
            </span>
            {(summary?.topProjects?.length ?? 0) === 0 ? (
              <p className="text-[11px] text-[#9496a8]">No project inspection events yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {summary?.topProjects.map((proj) => (
                  <li key={proj.name} className="flex justify-between gap-2 text-[11px]">
                    <span className="text-[#cbd5e1] truncate">{proj.name}</span>
                    <span className="text-[#ff003f] font-bold shrink-0">{proj.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Event Stream & Data Retention */}
      <section className="bg-[#050508] border border-[#1a1c2e] p-6 sm:p-8 telemetry-bracket space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#1a1c2e] pb-4">
          <div>
            <span className="font-mono text-xs text-[#10b981] uppercase font-bold tracking-wider">
              RECENT PORTFOLIO EVENTS ({filteredVisitors.length})
            </span>
            <h3 className="text-xl font-bold text-[#f8fafc] mt-1">
              Event Stream &amp; Data Retention
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search country, source, campaign..."
              className="px-3 py-1.5 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] focus:border-[#6366f1] focus:outline-none text-xs font-sans"
            />
            {visitors.length > 0 && (
              <>
                <button
                  type="button"
                  disabled={purging}
                  onClick={() => handlePurge(90)}
                  className="px-2.5 py-1.5 border border-[#1a1c2e] hover:border-[#818cf8] text-[#9496a8] hover:text-white bg-[#0a0b12] cursor-pointer"
                >
                  PURGE &gt; 90D
                </button>
                <button
                  type="button"
                  disabled={purging}
                  onClick={() => handlePurge(30)}
                  className="px-2.5 py-1.5 border border-[#1a1c2e] hover:border-[#818cf8] text-[#9496a8] hover:text-white bg-[#0a0b12] cursor-pointer"
                >
                  PURGE &gt; 30D
                </button>
                <button
                  type="button"
                  disabled={purging}
                  onClick={() => handlePurge()}
                  className="px-2.5 py-1.5 border border-[#1a1c2e] hover:border-[#ff003f] text-[#9496a8] hover:text-[#ff003f] bg-[#0a0b12] cursor-pointer"
                >
                  CLEAR ALL
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 font-mono text-xs">
          {(
            [
              { id: "ALL", label: `ALL (${visitors.length})` },
              { id: "linkedin", label: `LINKEDIN (${eventStats.linkedin})` },
              { id: "resume", label: `RESUME SRC (${eventStats.resume})` },
              { id: "github", label: `GITHUB (${eventStats.github})` },
              { id: "other", label: "OTHER / DIRECT" },
              { id: "project_views", label: `PROJECT VIEWS (${eventStats.projectViews})` },
              { id: "resume_events", label: `RESUME OPENS (${eventStats.resumeEvents})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSourceFilter(tab.id)}
              className={`px-3 py-1.5 border transition-colors cursor-pointer ${
                sourceFilter === tab.id
                  ? "bg-[#6366f1] border-[#6366f1] text-white font-bold"
                  : "bg-[#0a0b12] border-[#1a1c2e] text-[#9496a8] hover:text-white hover:border-[#6366f1]/60"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filteredVisitors.length === 0 ? (
          <div className="p-10 text-center border border-[#1a1c2e] bg-[#0a0b12] font-mono text-xs text-[#9496a8]">
            No visitor events recorded in this filter. Open a generated /r/[slug] link in an incognito window (not signed into admin) to verify end-to-end attribution.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredVisitors.map((entry) => (
              <VisitorMailCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
