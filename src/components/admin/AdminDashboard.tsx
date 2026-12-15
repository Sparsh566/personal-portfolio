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
import { CmsContentTab } from "@/components/admin/CmsContentTab";
import { CmsProjectsTab } from "@/components/admin/CmsProjectsTab";
import { CmsSkillsExpTab } from "@/components/admin/CmsSkillsExpTab";
import { CmsResumeCredsTab } from "@/components/admin/CmsResumeCredsTab";
import { CmsMediaTab } from "@/components/admin/CmsMediaTab";
import { CmsMessagesTab } from "@/components/admin/CmsMessagesTab";
import { AdminAnalyticsTab } from "@/components/admin/AdminAnalyticsTab";
import { AdminLinksTab } from "@/components/admin/AdminLinksTab";
import {
  exportPortfolioBackupAction,
  getAdminCmsSnapshotAction,
  runSeedPortfolioAction,
} from "@/app/admin/actions";
import { siteConfig } from "@/data/site";
import {
  AnalyticsRange,
  AnalyticsSummary,
  CmsCredentialRecord,
  CmsExperienceRecord,
  CmsProjectRecord,
  CmsSkillRecord,
  ContactMessageRecord,
  MediaAssetRecord,
  ResumeVersionRecord,
  TrackedLinkRecord,
  VisitorLogEntry,
} from "@/types";

type StorageBackend = "supabase" | "upstash-kv" | "local-file" | "memory";
type AuthMode = "supabase" | "passphrase" | "unconfigured";
type AdminTab =
  | "overview"
  | "analytics"
  | "links"
  | "content"
  | "projects"
  | "skills"
  | "resume"
  | "media"
  | "messages";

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
  const [analyticsRange, setAnalyticsRange] = useState<AnalyticsRange>("all");
  const [analyticsSummary, setAnalyticsSummary] = useState<AnalyticsSummary | null>(null);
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

  const detectedOrigin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => siteConfig.url
  );
  const [baseOriginOverride, setBaseOriginOverride] = useState<string | null>(null);
  const baseOrigin = baseOriginOverride ?? detectedOrigin;

  const fetchDashboardData = useCallback(async (rangeOverride?: AnalyticsRange) => {
    const activeRange = rangeOverride ?? analyticsRange;
    try {
      setDataLoading(true);
      const [telemetryRes, cmsRes] = await Promise.all([
        fetch(`/api/admin/telemetry?range=${encodeURIComponent(activeRange)}`, {
          cache: "no-store",
        }),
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
        setAnalyticsSummary(data.summary ?? null);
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
  }, [analyticsRange]);

  const handleRangeChange = async (next: AnalyticsRange) => {
    setAnalyticsRange(next);
    await fetchDashboardData(next);
  };

  const handlePurgeLogs = async (olderThanDays?: number) => {
    const query =
      typeof olderThanDays === "number"
        ? `?olderThanDays=${encodeURIComponent(olderThanDays)}`
        : "";
    const res = await fetch(`/api/admin/telemetry${query}`, { method: "DELETE" });
    if (res.ok) {
      await fetchDashboardData(analyticsRange);
    }
  };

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
    { id: "analytics", label: "Analytics", badge: totalCount },
    { id: "links", label: "Tracking Links", badge: trackedLinks.length },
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
              VIEW WEBSITE &#8599;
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
              onClick={() => fetchDashboardData()}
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
                  onClick={() => setActiveTab("links")}
                  className="p-4 bg-[#0a0b12] border border-[#1a1c2e] hover:border-[#6366f1] text-left cursor-pointer"
                >
                  <span className="text-[#818cf8] font-bold block">TRACKED LINKS &amp; QR</span>
                  <span className="text-[#9496a8] text-[11px] font-sans mt-1 block">
                    Generate /r/[slug] redirects &amp; QR codes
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

        {/* TAB: ANALYTICS */}
        {activeTab === "analytics" && (
          <AdminAnalyticsTab
            visitors={visitors}
            summary={analyticsSummary}
            range={analyticsRange}
            loading={dataLoading}
            onRangeChange={handleRangeChange}
            onPurgeLogs={handlePurgeLogs}
            onNavigateLinks={() => setActiveTab("links")}
          />
        )}

        {/* TAB: TRACKING LINKS */}
        {activeTab === "links" && (
          <AdminLinksTab
            trackedLinks={trackedLinks}
            baseOrigin={baseOrigin}
            onBaseOriginChange={setBaseOriginOverride}
            onLinksUpdated={setTrackedLinks}
          />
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
