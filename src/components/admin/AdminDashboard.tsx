"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { VisitorMailCard } from "@/components/telemetry/VisitorMailCard";
import { CmsContentTab } from "@/components/admin/CmsContentTab";
import { CmsProjectsTab } from "@/components/admin/CmsProjectsTab";
import { CmsSkillsExpTab } from "@/components/admin/CmsSkillsExpTab";
import { CmsResumeCredsTab } from "@/components/admin/CmsResumeCredsTab";
import { CmsMediaTab } from "@/components/admin/CmsMediaTab";
import { CmsMessagesTab } from "@/components/admin/CmsMessagesTab";
import {
  exportPortfolioBackupAction,
  getAdminCmsSnapshotAction,
  runSeedPortfolioAction,
} from "@/app/admin/actions";
import { siteConfig } from "@/data/site";
import {
  CmsCredentialRecord,
  CmsExperienceRecord,
  CmsProjectRecord,
  CmsSkillRecord,
  ContactMessageRecord,
  MediaAssetRecord,
  ResumeVersionRecord,
  TrackedLinkRecord,
  TrackingSourceChannel,
  VisitorLogEntry,
} from "@/types";

type StorageBackend = "supabase" | "upstash-kv" | "local-file" | "memory";
type AuthMode = "supabase" | "passphrase" | "unconfigured";
type AdminTab =
  | "overview"
  | "analytics"
  | "content"
  | "projects"
  | "skills"
  | "resume"
  | "media"
  | "messages";

const CHANNEL_PRESETS: {
  id: TrackingSourceChannel;
  label: string;
  defaultMedium: string;
  defaultLabel: string;
}[] = [
  { id: "linkedin", label: "LinkedIn", defaultMedium: "social", defaultLabel: "LinkedIn Profile" },
  { id: "resume", label: "Resume", defaultMedium: "pdf", defaultLabel: "Resume PDF Link" },
  { id: "github", label: "GitHub", defaultMedium: "profile", defaultLabel: "GitHub Bio / README" },
  { id: "email", label: "Email", defaultMedium: "email", defaultLabel: "Email Signature" },
  { id: "twitter", label: "X / Twitter", defaultMedium: "social", defaultLabel: "X / Twitter Bio" },
  { id: "other", label: "Other / Custom", defaultMedium: "referral", defaultLabel: "Custom Source" },
];

const TARGET_SECTIONS = [
  { value: "", label: "Top / Hero (#hero)" },
  { value: "#featured", label: "Featured Projects (#featured)" },
  { value: "#projects", label: "Other Projects (#projects)" },
  { value: "#credentials", label: "Patents & Credentials (#credentials)" },
  { value: "#contact", label: "Contact (#contact)" },
];

export function AdminDashboard() {
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<AuthMode>("unconfigured");
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [adminDbReady, setAdminDbReady] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [seedStatus, setSeedStatus] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [visitors, setVisitors] = useState<VisitorLogEntry[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [trackedLinks, setTrackedLinks] = useState<TrackedLinkRecord[]>([]);
  const [backend, setBackend] = useState<StorageBackend>("memory");
  const [dataLoading, setDataLoading] = useState(false);

  // CMS data state
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [cmsSettings, setCmsSettings] = useState<Record<string, any> | null>(null);
  const [cmsProjects, setCmsProjects] = useState<CmsProjectRecord[]>([]);
  const [cmsSkills, setCmsSkills] = useState<CmsSkillRecord[]>([]);
  const [cmsExperience, setCmsExperience] = useState<CmsExperienceRecord[]>([]);
  const [cmsCredentials, setCmsCredentials] = useState<CmsCredentialRecord[]>([]);
  const [cmsResumes, setCmsResumes] = useState<ResumeVersionRecord[]>([]);
  const [cmsMedia, setCmsMedia] = useState<MediaAssetRecord[]>([]);
  const [cmsMessages, setCmsMessages] = useState<ContactMessageRecord[]>([]);

  // Visitor filters
  const [sourceFilter, setSourceFilter] = useState<
    "ALL" | "linkedin" | "resume" | "github" | "other" | "resume_events"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Tracked Link Builder state
  const [channel, setChannel] = useState<TrackingSourceChannel>("linkedin");
  const [customSourceSlug, setCustomSourceSlug] = useState("");
  const [linkLabel, setLinkLabel] = useState("LinkedIn Profile");
  const [campaign, setCampaign] = useState("");
  const [targetSection, setTargetSection] = useState("");
  const detectedOrigin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => siteConfig.url
  );
  const [baseOriginOverride, setBaseOriginOverride] = useState<string | null>(null);
  const baseOrigin = baseOriginOverride ?? detectedOrigin;
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savingLink, setSavingLink] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    try {
      setDataLoading(true);
      const [telemetryRes, cmsRes] = await Promise.all([
        fetch("/api/admin/telemetry", { cache: "no-store" }),
        getAdminCmsSnapshotAction(),
      ]);

      if (telemetryRes.status === 401) {
        setAuthenticated(false);
        return;
      }

      if (telemetryRes.ok) {
        const data = await telemetryRes.json();
        setVisitors(Array.isArray(data.visitors) ? data.visitors : []);
        setTotalCount(typeof data.totalCount === "number" ? data.totalCount : 0);
        setTrackedLinks(Array.isArray(data.trackedLinks) ? data.trackedLinks : []);
        if (data.backend) setBackend(data.backend);
      }

      if (cmsRes.ok) {
        setCmsSettings(cmsRes.settings);
        setCmsProjects(cmsRes.projects as CmsProjectRecord[]);
        setCmsSkills(cmsRes.skills as CmsSkillRecord[]);
        setCmsExperience(cmsRes.experience as CmsExperienceRecord[]);
        setCmsCredentials(cmsRes.credentials as CmsCredentialRecord[]);
        setCmsResumes(cmsRes.resumes as ResumeVersionRecord[]);
        setCmsMedia(cmsRes.media as MediaAssetRecord[]);
        setCmsMessages(cmsRes.messages as ContactMessageRecord[]);
      }
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/auth", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data?.mode) setAuthMode(data.mode);
        setAdminEmail(data?.adminEmail || null);
        setAdminDbReady(Boolean(data?.adminDbReady));
        setConfigured(Boolean(data?.configured));
        setAuthenticated(Boolean(data?.authenticated));
        if (data?.authenticated) {
          fetchDashboardData();
        }
      })
      .catch(() => {})
      .finally(() => setAuthLoading(false));
  }, [fetchDashboardData]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!password || (authMode === "supabase" && !loginEmail)) return;
    setLoggingIn(true);
    setAuthError("");
    try {
      const payload =
        authMode === "supabase" ? { email: loginEmail, password } : { password };
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data?.error || "Authentication failed.");
        return;
      }
      setPassword("");
      setAdminEmail(data?.adminEmail || null);
      setAuthenticated(true);
      await fetchDashboardData();
    } catch {
      setAuthError("Network error during sign-in.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleSeedDatabase = async () => {
    setSeeding(true);
    setSeedStatus(null);
    try {
      const result = await runSeedPortfolioAction();
      if (result.ok) {
        setSeedStatus(
          `Seeded idempotently: ${JSON.stringify(result.summary || {})}`
        );
        await fetchDashboardData();
      } else {
        setSeedStatus(`Seed error: ${result.error}`);
      }
    } finally {
      setSeeding(false);
    }
  };

  const handleExportBackup = async () => {
    const res = await exportPortfolioBackupAction();
    if (!res.ok) {
      setSeedStatus(`Export error: ${res.error}`);
      return;
    }
    const blob = new Blob([JSON.stringify(res.backup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setVisitors([]);
    setTrackedLinks([]);
  };

  const handleClearLogs = async () => {
    if (!window.confirm("Clear all recorded analytics events?")) return;
    const res = await fetch("/api/admin/telemetry", { method: "DELETE" });
    if (res.ok) {
      setVisitors([]);
      setTotalCount(0);
    }
  };

  const activePreset =
    CHANNEL_PRESETS.find((c) => c.id === channel) || CHANNEL_PRESETS[0];

  const generatedUrl = useMemo(() => {
    const cleanOrigin = (baseOrigin || siteConfig.url).replace(/\/+$/, "");
    const srcSlug =
      channel === "other" && customSourceSlug.trim()
        ? customSourceSlug
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, "-")
        : channel;

    const params = new URLSearchParams();
    params.set("src", srcSlug);
    params.set("utm_source", srcSlug);
    params.set("utm_medium", activePreset.defaultMedium);
    if (campaign.trim()) {
      params.set(
        "utm_campaign",
        campaign
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_-]+/g, "-")
      );
    }
    return `${cleanOrigin}/?${params.toString()}${targetSection}`;
  }, [baseOrigin, channel, customSourceSlug, activePreset.defaultMedium, campaign, targetSection]);

  const handleSelectChannel = (next: TrackingSourceChannel) => {
    setChannel(next);
    const preset = CHANNEL_PRESETS.find((c) => c.id === next);
    if (preset) {
      setLinkLabel(preset.defaultLabel);
    }
  };

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  const handleSaveLink = async () => {
    setSavingLink(true);
    try {
      const res = await fetch("/api/admin/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: linkLabel.trim() || activePreset.defaultLabel,
          channel,
          campaign: campaign.trim(),
          section: targetSection,
          url: generatedUrl,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.trackedLinks)) {
          setTrackedLinks(data.trackedLinks);
        }
        await copyText(generatedUrl, "builder");
      }
    } finally {
      setSavingLink(false);
    }
  };

  const handleDeleteLink = async (id: string) => {
    const res = await fetch(`/api/admin/links?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.trackedLinks)) {
        setTrackedLinks(data.trackedLinks);
      }
    }
  };

  const stats = useMemo(() => {
    const linkedin = visitors.filter((v) => v.sourceChannel === "linkedin").length;
    const resume = visitors.filter((v) => v.sourceChannel === "resume").length;
    const github = visitors.filter((v) => v.sourceChannel === "github").length;
    const resumeOpens = visitors.filter(
      (v) => v.event === "resume_view" || v.event === "resume_download"
    ).length;
    const unreadMessages = cmsMessages.filter((m) => m.status === "unread").length;
    return { linkedin, resume, github, resumeOpens, unreadMessages };
  }, [visitors, cmsMessages]);

  const filteredVisitors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visitors.filter((v) => {
      if (sourceFilter === "linkedin" && v.sourceChannel !== "linkedin") return false;
      if (sourceFilter === "resume" && v.sourceChannel !== "resume") return false;
      if (sourceFilter === "github" && v.sourceChannel !== "github") return false;
      if (
        sourceFilter === "other" &&
        v.sourceChannel !== "other" &&
        v.sourceChannel !== "email" &&
        v.sourceChannel !== "twitter"
      ) {
        return false;
      }
      if (
        sourceFilter === "resume_events" &&
        v.event !== "resume_view" &&
        v.event !== "resume_download"
      ) {
        return false;
      }

      if (!q) return true;
      return [
        v.location,
        v.source,
        v.utmCampaign,
        v.device,
        v.browser,
        v.os,
        v.detail,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q));
    });
  }, [visitors, sourceFilter, searchQuery]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#000000] text-[#f8fafc] flex items-center justify-center font-mono text-xs">
        <span className="text-[#818cf8] animate-pulse">VERIFYING ADMIN SESSION...</span>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#000000] text-[#f8fafc] flex items-center justify-center p-4 relative overflow-hidden">
        <div className="fixed inset-0 nocturne-grid-bg opacity-70 pointer-events-none" />
        <div className="relative z-10 w-full max-w-md bg-[#050508] border border-[#1a1c2e] p-8 telemetry-bracket shadow-2xl space-y-6">
          <div>
            <div className="flex items-center space-x-2 font-mono text-xs text-[#818cf8] uppercase font-bold">
              <span className="w-2 h-2 rounded-full bg-[#ff003f]" />
              <span>PRIVATE ADMIN & CMS CONSOLE</span>
            </div>
            <h1 className="text-2xl font-bold text-[#f8fafc] mt-2">
              Nocturne Admin Access
            </h1>
            <p className="text-xs text-[#9496a8] mt-1 font-sans">
              Manage portfolio content, resumes, analytics, and tracked URLs. Hidden from public navigation and search indexing.
            </p>
          </div>

          {!configured ? (
            <div className="p-4 bg-[#0f101a] border border-[#ff003f]/60 font-mono text-xs space-y-2">
              <div className="text-[#ff003f] font-bold uppercase">
                ADMIN AUTH NOT CONFIGURED
              </div>
              <p className="text-[#cbd5e1] leading-relaxed font-sans">
                Add <code className="text-[#818cf8]">NEXT_PUBLIC_SUPABASE_URL</code> +{" "}
                <code className="text-[#818cf8]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
                (or <code className="text-[#818cf8]">ADMIN_PASSWORD</code>) to{" "}
                <code className="text-[#818cf8]">.env.local</code> and Vercel, then restart.
              </p>
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4 font-mono text-xs">
              {authMode === "supabase" && (
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-[#9496a8] uppercase mb-1.5 font-bold"
                  >
                    OWNER EMAIL (SUPABASE AUTH)
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    autoFocus
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="owner@example.com"
                    className="w-full px-3.5 py-2.5 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] focus:border-[#6366f1] focus:outline-none text-sm font-sans"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-[#9496a8] uppercase mb-1.5 font-bold"
                >
                  {authMode === "supabase" ? "PASSWORD" : "ADMIN PASSPHRASE"}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoFocus={authMode !== "supabase"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    authMode === "supabase"
                      ? "Enter Supabase account password"
                      : "Enter ADMIN_PASSWORD"
                  }
                  className="w-full px-3.5 py-2.5 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] focus:border-[#6366f1] focus:outline-none text-sm font-sans"
                />
              </div>

              {authError && (
                <div className="p-2.5 bg-[#19080c] border border-[#ff003f] text-[#ff003f] text-xs">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full py-3 bg-[#6366f1] hover:bg-[#4f46e5] disabled:opacity-60 text-white font-bold uppercase tracking-wider transition-colors cursor-pointer shadow-lg shadow-[#6366f1]/30"
              >
                {loggingIn ? "AUTHENTICATING..." : "UNLOCK ADMIN CONSOLE"}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-[#1a1c2e] flex justify-between items-center font-mono text-[11px] text-[#9496a8]">
            <Link href="/" className="hover:text-[#818cf8] transition-colors">
              &larr; RETURN TO PORTFOLIO
            </Link>
            <span>NOINDEX // PRIVATE</span>
          </div>
        </div>
      </div>
    );
  }

  const NAV_TABS: { id: AdminTab; label: string; badge?: number }[] = [
    { id: "overview", label: "Overview" },
    { id: "analytics", label: "Analytics & Links", badge: totalCount },
    { id: "content", label: "Content" },
    { id: "projects", label: "Projects", badge: cmsProjects.length },
    { id: "skills", label: "Skills & Exp" },
    { id: "resume", label: "Resume & Creds" },
    { id: "media", label: "Media", badge: cmsMedia.length },
    { id: "messages", label: "Messages", badge: stats.unreadMessages },
  ];

  return (
    <div className="min-h-screen bg-[#000000] text-[#f8fafc] relative">
      <div className="fixed inset-0 nocturne-grid-bg opacity-60 pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Top Bar */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1a1c2e] pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#818cf8] font-bold uppercase tracking-widest">
              <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse" />
              <span>NOCTURNE // PRIVATE ADMIN CONSOLE</span>
              <span className="px-2 py-0.5 bg-[#0f101a] border border-[#1a1c2e] text-[10px] text-[#9496a8]">
                AUTH: {authMode.toUpperCase()}
              </span>
              <span
                className={`px-2 py-0.5 bg-[#0f101a] border border-[#1a1c2e] text-[10px] ${
                  backend === "supabase" ? "text-[#10b981]" : "text-[#9496a8]"
                }`}
              >
                STORE: {backend.toUpperCase()}
              </span>
              {adminEmail && (
                <span className="px-2 py-0.5 bg-[#0f101a] border border-[#1a1c2e] text-[10px] text-[#10b981] lowercase">
                  {adminEmail}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#f8fafc] mt-1">
              Portfolio Control Center
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <Link
              href="/"
              target="_blank"
              className="px-3.5 py-2 border border-[#6366f1]/60 hover:bg-[#6366f1] text-white bg-[#0a0b12] transition-colors"
            >
              VIEW WEBSITE &nearr;
            </Link>
            <button
              type="button"
              onClick={handleExportBackup}
              className="px-3.5 py-2 border border-[#1a1c2e] hover:border-[#818cf8] text-[#cbd5e1] bg-[#050508] transition-colors cursor-pointer"
            >
              EXPORT JSON
            </button>
            <button
              type="button"
              onClick={fetchDashboardData}
              disabled={dataLoading}
              className="px-3.5 py-2 border border-[#2b2e4a] hover:border-[#818cf8] text-[#f8fafc] bg-[#0a0b12] transition-colors cursor-pointer"
            >
              {dataLoading ? "REFRESHING..." : "REFRESH"}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-2 border border-[#ff003f]/50 hover:bg-[#ff003f]/15 text-[#ff003f] transition-colors cursor-pointer"
            >
              SIGN OUT
            </button>
          </div>
        </header>

        {/* Console Tab Navigation */}
        <nav className="flex flex-wrap gap-2 border-b border-[#1a1c2e] pb-4 font-mono text-xs">
          {NAV_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 border transition-colors cursor-pointer flex items-center gap-2 ${
                activeTab === tab.id
                  ? "bg-[#6366f1] border-[#6366f1] text-white font-bold shadow-md shadow-[#6366f1]/25"
                  : "bg-[#050508] border-[#1a1c2e] text-[#9496a8] hover:text-white hover:border-[#6366f1]/60"
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.badge === "number" && tab.badge > 0 && (
                <span className="px-1.5 py-0.2 bg-black/40 text-[10px]">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {seedStatus && (
          <div className="p-4 bg-[#0a0b12] border border-[#10b981]/50 font-mono text-xs text-[#10b981]">
            {seedStatus}
          </div>
        )}

        {backend === "memory" && (
          <div className="p-4 bg-[#0a0b12] border border-[#818cf8]/40 font-mono text-xs text-[#cbd5e1]">
            <span className="text-[#818cf8] font-bold">PERSISTENCE NOTE:</span>{" "}
            Supabase service-role key is missing, so telemetry is using ephemeral memory fallback.
          </div>
        )}

        {/* TAB: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 font-mono">
              <div className="bg-[#050508] border border-[#1a1c2e] p-4 telemetry-bracket">
                <span className="text-[10px] text-[#9496a8] uppercase block">Total Events</span>
                <span className="text-2xl font-bold text-[#f8fafc] mt-1 block">{totalCount}</span>
              </div>
              <div className="bg-[#050508] border border-[#1a1c2e] p-4 telemetry-bracket">
                <span className="text-[10px] text-[#9496a8] uppercase block">Via LinkedIn</span>
                <span className="text-2xl font-bold text-[#818cf8] mt-1 block">{stats.linkedin}</span>
              </div>
              <div className="bg-[#050508] border border-[#1a1c2e] p-4 telemetry-bracket">
                <span className="text-[10px] text-[#9496a8] uppercase block">Resume Opens</span>
                <span className="text-2xl font-bold text-[#10b981] mt-1 block">{stats.resumeOpens}</span>
              </div>
              <div className="bg-[#050508] border border-[#1a1c2e] p-4 telemetry-bracket">
                <span className="text-[10px] text-[#9496a8] uppercase block">Published Projects</span>
                <span className="text-2xl font-bold text-[#f8fafc] mt-1 block">
                  {cmsProjects.filter((p) => p.status === "published").length}
                </span>
              </div>
              <div className="bg-[#050508] border border-[#1a1c2e] p-4 telemetry-bracket col-span-2 sm:col-span-1">
                <span className="text-[10px] text-[#9496a8] uppercase block">Unread Messages</span>
                <span className="text-2xl font-bold text-[#ff003f] mt-1 block">{stats.unreadMessages}</span>
              </div>
            </div>

            <div className="bg-[#050508] border border-[#1a1c2e] p-6 telemetry-bracket space-y-4 font-mono text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1a1c2e] pb-3">
                <span className="text-[#818cf8] font-bold uppercase">QUICK ACTIONS</span>
                {adminDbReady && (
                  <button
                    type="button"
                    onClick={handleSeedDatabase}
                    disabled={seeding}
                    className="px-3 py-1.5 border border-[#10b981]/50 hover:bg-[#10b981]/15 text-[#10b981] cursor-pointer"
                  >
                    {seeding ? "SEEDING..." : "RE-RUN SAFE DB SEED"}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab("analytics")}
                  className="p-4 bg-[#0a0b12] border border-[#1a1c2e] hover:border-[#6366f1] text-left cursor-pointer"
                >
                  <span className="text-[#818cf8] font-bold block">TRACKED LINKS</span>
                  <span className="text-[#9496a8] text-[11px] font-sans mt-1 block">
                    Generate LinkedIn, Resume & GitHub URLs
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("projects")}
                  className="p-4 bg-[#0a0b12] border border-[#1a1c2e] hover:border-[#6366f1] text-left cursor-pointer"
                >
                  <span className="text-[#818cf8] font-bold block">PROJECTS CMS</span>
                  <span className="text-[#9496a8] text-[11px] font-sans mt-1 block">
                    Add, reorder, or draft/publish projects
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("resume")}
                  className="p-4 bg-[#0a0b12] border border-[#1a1c2e] hover:border-[#6366f1] text-left cursor-pointer"
                >
                  <span className="text-[#10b981] font-bold block">UPLOAD RESUME</span>
                  <span className="text-[#9496a8] text-[11px] font-sans mt-1 block">
                    Swap live /api/resume PDF safely
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("messages")}
                  className="p-4 bg-[#0a0b12] border border-[#1a1c2e] hover:border-[#6366f1] text-left cursor-pointer"
                >
                  <span className="text-[#ff003f] font-bold block">INBOX ({stats.unreadMessages})</span>
                  <span className="text-[#9496a8] text-[11px] font-sans mt-1 block">
                    Review contact form messages
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB: ANALYTICS & TRACKED LINKS */}
        {activeTab === "analytics" && (
          <div className="space-y-8">
            <section className="bg-[#050508] border border-[#1a1c2e] p-6 sm:p-8 telemetry-bracket space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1a1c2e] pb-4">
                <div>
                  <span className="font-mono text-xs text-[#818cf8] uppercase font-bold tracking-wider">
                    SOURCE ATTRIBUTION BUILDER
                  </span>
                  <h2 className="text-xl font-bold text-[#f8fafc] mt-1">
                    Generate Tracked Portfolio URLs
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-[#9496a8]">
                  SHARE SPECIFIC LINKS ON LINKEDIN, RESUME, GITHUB OR CUSTOM CAMPAIGNS
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-4 font-mono text-xs">
                  <div>
                    <span className="text-[#9496a8] uppercase block mb-2 font-bold">
                      1. SELECT TRAFFIC CHANNEL
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {CHANNEL_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectChannel(preset.id)}
                          className={`px-3.5 py-2 border transition-colors cursor-pointer ${
                            channel === preset.id
                              ? "bg-[#6366f1] border-[#6366f1] text-white font-bold shadow-md shadow-[#6366f1]/25"
                              : "bg-[#0a0b12] border-[#1a1c2e] text-[#9496a8] hover:text-white hover:border-[#6366f1]/60"
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {channel === "other" && (
                    <div>
                      <label htmlFor="custom-slug" className="text-[#9496a8] uppercase block mb-1.5 font-bold">
                        CUSTOM SOURCE SLUG
                      </label>
                      <input
                        id="custom-slug"
                        type="text"
                        value={customSourceSlug}
                        onChange={(e) => setCustomSourceSlug(e.target.value)}
                        placeholder="custom-source"
                        className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] focus:border-[#6366f1] focus:outline-none font-sans text-sm"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="link-label" className="text-[#9496a8] uppercase block mb-1.5 font-bold">
                        LINK LABEL
                      </label>
                      <input
                        id="link-label"
                        type="text"
                        value={linkLabel}
                        onChange={(e) => setLinkLabel(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] focus:border-[#6366f1] focus:outline-none font-sans text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="link-campaign" className="text-[#9496a8] uppercase block mb-1.5 font-bold">
                        CAMPAIGN TAG (OPTIONAL)
                      </label>
                      <input
                        id="link-campaign"
                        type="text"
                        value={campaign}
                        onChange={(e) => setCampaign(e.target.value)}
                        placeholder="e.g. summer-2027-intern"
                        className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] focus:border-[#6366f1] focus:outline-none font-sans text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="base-origin" className="text-[#9496a8] uppercase block mb-1.5 font-bold">
                        DOMAIN BASE URL
                      </label>
                      <input
                        id="base-origin"
                        type="url"
                        value={baseOrigin}
                        onChange={(e) => setBaseOriginOverride(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] focus:border-[#6366f1] focus:outline-none font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label htmlFor="target-section" className="text-[#9496a8] uppercase block mb-1.5 font-bold">
                        LANDING SECTION
                      </label>
                      <select
                        id="target-section"
                        value={targetSection}
                        onChange={(e) => setTargetSection(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] focus:border-[#6366f1] focus:outline-none font-mono text-xs"
                      >
                        {TARGET_SECTIONS.map((sec) => (
                          <option key={sec.value || "top"} value={sec.value}>
                            {sec.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 flex flex-col justify-between bg-[#0a0b12] border border-[#1a1c2e] p-5 space-y-4 font-mono text-xs">
                  <div className="space-y-3">
                    <span className="text-[#818cf8] font-bold uppercase block">
                      GENERATED TRACKABLE URL
                    </span>
                    <div className="p-3 bg-[#000000] border border-[#1a1c2e] text-[#10b981] break-all leading-relaxed select-all">
                      {generatedUrl}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={handleSaveLink}
                      disabled={savingLink}
                      className="flex-1 px-4 py-2.5 bg-[#6366f1] hover:bg-[#4f46e5] text-white font-bold uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      {savingLink
                        ? "SAVING..."
                        : copiedId === "builder"
                        ? "SAVED & COPIED!"
                        : "SAVE & COPY LINK"}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(generatedUrl, "copy-only")}
                      className="px-4 py-2.5 border border-[#2b2e4a] hover:border-[#818cf8] text-[#f8fafc] font-bold uppercase transition-colors cursor-pointer bg-[#050508]"
                    >
                      {copiedId === "copy-only" ? "COPIED!" : "COPY ONLY"}
                    </button>
                  </div>
                </div>
              </div>

              {trackedLinks.length > 0 && (
                <div className="pt-6 border-t border-[#1a1c2e] space-y-3">
                  <div className="font-mono text-xs text-[#9496a8] uppercase font-bold">
                    SAVED TRACKED LINKS ({trackedLinks.length})
                  </div>
                  <div className="space-y-2">
                    {trackedLinks.map((lnk) => {
                      const hits = visitors.filter((v) => {
                        if (lnk.campaign) {
                          return (
                            v.sourceChannel === lnk.channel &&
                            v.utmCampaign === lnk.campaign
                          );
                        }
                        return v.sourceChannel === lnk.channel;
                      }).length;

                      return (
                        <div
                          key={lnk.id}
                          className="p-3.5 bg-[#0a0b12] border border-[#1a1c2e] flex flex-col md:flex-row md:items-center justify-between gap-3 font-mono text-xs"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 bg-[#6366f1]/15 border border-[#6366f1]/40 text-[#818cf8] font-bold uppercase text-[10px]">
                                {lnk.channel}
                              </span>
                              <span className="text-[#f8fafc] font-bold">{lnk.label}</span>
                              {lnk.campaign && (
                                <span className="text-[10px] text-[#9496a8]">
                                  [{lnk.campaign}]
                                </span>
                              )}
                              <span className="text-[10px] text-[#10b981] font-bold">
                                {hits} MATCHED HITS
                              </span>
                            </div>
                            <div className="text-[11px] text-[#9496a8] truncate">{lnk.url}</div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => copyText(lnk.url, lnk.id)}
                              className="px-3 py-1.5 border border-[#2b2e4a] hover:border-[#6366f1] text-[#f8fafc] bg-[#050508] cursor-pointer"
                            >
                              {copiedId === lnk.id ? "COPIED" : "COPY"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteLink(lnk.id)}
                              className="px-3 py-1.5 border border-[#1a1c2e] hover:border-[#ff003f] text-[#9496a8] hover:text-[#ff003f] bg-[#050508] cursor-pointer"
                            >
                              DELETE
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* Visitor Log Stream */}
            <section className="bg-[#050508] border border-[#1a1c2e] p-6 sm:p-8 telemetry-bracket space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1a1c2e] pb-4">
                <div>
                  <span className="font-mono text-xs text-[#10b981] uppercase font-bold tracking-wider">
                    PRIVATE VISITOR LOG (PRIVACY-CONSCIOUS)
                  </span>
                  <h2 className="text-xl font-bold text-[#f8fafc] mt-1">
                    Recent Portfolio Events ({filteredVisitors.length})
                  </h2>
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
                    <button
                      type="button"
                      onClick={handleClearLogs}
                      className="px-3 py-1.5 border border-[#1a1c2e] hover:border-[#ff003f] text-[#9496a8] hover:text-[#ff003f] bg-[#0a0b12] cursor-pointer"
                    >
                      CLEAR LOGS
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 font-mono text-xs">
                {(
                  [
                    { id: "ALL", label: `ALL (${visitors.length})` },
                    { id: "linkedin", label: `LINKEDIN (${stats.linkedin})` },
                    { id: "resume", label: `RESUME (${stats.resume})` },
                    { id: "github", label: `GITHUB (${stats.github})` },
                    { id: "other", label: "OTHER / CUSTOM" },
                    { id: "resume_events", label: `RESUME OPENS (${stats.resumeOpens})` },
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
                  No visitor events recorded yet. Open a generated tracked link in an incognito window (not signed into admin) to test attribution.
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
        )}

        {activeTab === "content" && (
          <CmsContentTab initialSettings={cmsSettings} onSaved={fetchDashboardData} />
        )}

        {activeTab === "projects" && (
          <CmsProjectsTab projects={cmsProjects} onRefresh={fetchDashboardData} />
        )}

        {activeTab === "skills" && (
          <CmsSkillsExpTab
            skills={cmsSkills}
            experience={cmsExperience}
            onRefresh={fetchDashboardData}
          />
        )}

        {activeTab === "resume" && (
          <CmsResumeCredsTab
            resumes={cmsResumes}
            credentials={cmsCredentials}
            onRefresh={fetchDashboardData}
          />
        )}

        {activeTab === "media" && (
          <CmsMediaTab media={cmsMedia} onRefresh={fetchDashboardData} />
        )}

        {activeTab === "messages" && (
          <CmsMessagesTab messages={cmsMessages} onRefresh={fetchDashboardData} />
        )}
      </div>
    </div>
  );
}
