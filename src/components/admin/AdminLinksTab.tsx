"use client";

import { useMemo, useState } from "react";
import QRCode from "qrcode";
import { normalizeTrackingSlug, validateInternalDestination } from "@/lib/tracking-links";
import { siteConfig } from "@/data/site";
import { TrackedLinkRecord, TrackingSourceChannel } from "@/types";

interface AdminLinksTabProps {
  trackedLinks: TrackedLinkRecord[];
  baseOrigin: string;
  onBaseOriginChange: (origin: string) => void;
  onLinksUpdated: (links: TrackedLinkRecord[]) => void;
}

const CHANNEL_PRESETS: {
  id: TrackingSourceChannel;
  label: string;
  defaultMedium: string;
  defaultLabel: string;
  defaultSlug: string;
}[] = [
  {
    id: "linkedin",
    label: "LinkedIn",
    defaultMedium: "social",
    defaultLabel: "LinkedIn Profile",
    defaultSlug: "linkedin",
  },
  {
    id: "resume",
    label: "Resume",
    defaultMedium: "pdf",
    defaultLabel: "Resume Link",
    defaultSlug: "resume",
  },
  {
    id: "github",
    label: "GitHub",
    defaultMedium: "profile",
    defaultLabel: "GitHub Bio",
    defaultSlug: "github",
  },
  {
    id: "email",
    label: "Email",
    defaultMedium: "email",
    defaultLabel: "Email Signature",
    defaultSlug: "email",
  },
  {
    id: "twitter",
    label: "X / Twitter",
    defaultMedium: "social",
    defaultLabel: "X / Twitter Bio",
    defaultSlug: "twitter",
  },
  {
    id: "other",
    label: "Other / Custom",
    defaultMedium: "referral",
    defaultLabel: "Custom Campaign",
    defaultSlug: "custom-link",
  },
];

const DESTINATION_PRESETS = [
  { value: "/", label: "Homepage (/)" },
  { value: "/#featured", label: "Featured Projects (/#featured)" },
  { value: "/projects/nivaas", label: "Case Study: Nivaas (/projects/nivaas)" },
  { value: "/projects/taskflow", label: "Case Study: TaskFlow (/projects/taskflow)" },
  { value: "/projects/customerpulse", label: "Case Study: CustomerPulse (/projects/customerpulse)" },
  { value: "/#projects", label: "Projects Archive (/#projects)" },
  { value: "/#experience", label: "Experience (/#experience)" },
  { value: "/#credentials", label: "Patents & Credentials (/#credentials)" },
  { value: "/#contact", label: "Contact Section (/#contact)" },
  { value: "/api/resume", label: "Direct Resume PDF (/api/resume)" },
  { value: "__custom__", label: "Custom Internal Path (e.g. /projects/memorylens)" },
];

function formatShortDate(ts?: number | null): string {
  if (!ts) return "-";
  return new Date(ts).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
  });
}

function isLinkExpired(expiresAt?: string | null): boolean {
  if (!expiresAt) return false;
  const parsed = Date.parse(expiresAt);
  return Number.isFinite(parsed) && parsed < Date.now();
}

export function AdminLinksTab({
  trackedLinks,
  baseOrigin,
  onBaseOriginChange,
  onLinksUpdated,
}: AdminLinksTabProps) {
  const [channel, setChannel] = useState<TrackingSourceChannel>("linkedin");
  const [linkLabel, setLinkLabel] = useState("LinkedIn Profile");
  const [customSlug, setCustomSlug] = useState("");
  const [company, setCompany] = useState("");
  const [campaign, setCampaign] = useState("");
  const [destinationPreset, setDestinationPreset] = useState("/");
  const [customDestination, setCustomDestination] = useState("/projects/");
  const [expiryDate, setExpiryDate] = useState("");
  const [notes, setNotes] = useState("");

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [linkFilter, setLinkFilter] = useState<"all" | "active" | "paused" | "expired">("all");
  const [linkSearch, setLinkSearch] = useState("");

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDestination, setEditDestination] = useState("/");
  const [editCompany, setEditCompany] = useState("");
  const [editExpiryDate, setEditExpiryDate] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // QR Modal state
  const [qrLink, setQrLink] = useState<TrackedLinkRecord | null>(null);
  const [qrPngUrl, setQrPngUrl] = useState<string | null>(null);
  const [qrSvgMarkup, setQrSvgMarkup] = useState<string | null>(null);

  const activePreset =
    CHANNEL_PRESETS.find((c) => c.id === channel) || CHANNEL_PRESETS[0];

  const cleanOrigin = useMemo(
    () => (baseOrigin || siteConfig.url).replace(/\/+$/, ""),
    [baseOrigin]
  );

  const suggestedSlug = useMemo(() => {
    const parts = [
      company.trim(),
      campaign.trim(),
      !company.trim() && !campaign.trim() ? activePreset.defaultSlug : channel,
    ]
      .filter(Boolean)
      .join("-");
    return normalizeTrackingSlug(parts) || activePreset.defaultSlug;
  }, [company, campaign, channel, activePreset.defaultSlug]);

  const effectiveSlug = normalizeTrackingSlug(customSlug) || suggestedSlug;

  const resolvedDestination = useMemo(() => {
    if (destinationPreset === "__custom__") {
      return customDestination.trim() || "/";
    }
    return destinationPreset;
  }, [destinationPreset, customDestination]);

  const destinationError = useMemo(() => {
    if (destinationPreset !== "__custom__") return null;
    return validateInternalDestination(customDestination)
      ? null
      : "Destination must be an internal path starting with / (not /admin or //).";
  }, [destinationPreset, customDestination]);

  const previewShortUrl = `${cleanOrigin}/r/${effectiveSlug}`;
  const previewTestUrl = `${cleanOrigin}/r/${effectiveSlug}?test=1`;

  const previewUtmUrl = useMemo(() => {
    const safeDest = validateInternalDestination(resolvedDestination) || "/";
    if (safeDest.startsWith("/api/resume")) {
      return `${cleanOrigin}${safeDest}`;
    }
    try {
      const target = new URL(`${cleanOrigin}${safeDest}`);
      target.searchParams.set("src", channel);
      target.searchParams.set("utm_source", channel);
      target.searchParams.set("utm_medium", activePreset.defaultMedium);
      if (campaign.trim()) {
        target.searchParams.set(
          "utm_campaign",
          normalizeTrackingSlug(campaign)
        );
      }
      target.searchParams.set("tl", effectiveSlug);
      return target.toString();
    } catch {
      return `${cleanOrigin}/`;
    }
  }, [cleanOrigin, resolvedDestination, channel, activePreset.defaultMedium, campaign, effectiveSlug]);

  const openQrModal = (lnk: TrackedLinkRecord) => {
    setQrLink(lnk);
    setQrPngUrl(null);
    setQrSvgMarkup(null);
    const targetUrl =
      lnk.shortUrl || (lnk.slug ? `${cleanOrigin}/r/${lnk.slug}` : lnk.url);
    void Promise.all([
      QRCode.toDataURL(targetUrl, {
        width: 512,
        margin: 2,
        color: { dark: "#0a0b12", light: "#ffffff" },
      }),
      QRCode.toString(targetUrl, {
        type: "svg",
        margin: 2,
        color: { dark: "#0a0b12", light: "#ffffff" },
      }),
    ])
      .then(([png, svg]) => {
        setQrPngUrl(png);
        setQrSvgMarkup(svg);
      })
      .catch(() => {});
  };

  const closeQrModal = () => {
    setQrLink(null);
    setQrPngUrl(null);
    setQrSvgMarkup(null);
  };

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSelectChannel = (next: TrackingSourceChannel) => {
    setChannel(next);
    const preset = CHANNEL_PRESETS.find((c) => c.id === next);
    if (preset) {
      setLinkLabel(preset.defaultLabel);
    }
    setFormError(null);
  };

  const handleCreateLink = async () => {
    setFormError(null);
    const safeDest = validateInternalDestination(resolvedDestination);
    if (!safeDest) {
      setFormError("Destination must be a valid internal path starting with /.");
      return;
    }
    if (!effectiveSlug || effectiveSlug.length < 2) {
      setFormError("Slug must be at least 2 alphanumeric characters.");
      return;
    }

    setSaving(true);
    try {
      const expiresAtIso = expiryDate
        ? new Date(`${expiryDate}T23:59:59.000Z`).toISOString()
        : null;

      const res = await fetch("/api/admin/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: effectiveSlug,
          label: linkLabel.trim() || activePreset.defaultLabel,
          channel,
          campaign: campaign.trim(),
          company: company.trim(),
          medium: activePreset.defaultMedium,
          destination: safeDest,
          notes: notes.trim(),
          expiresAt: expiresAtIso,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data?.error || "Failed to save tracking link.");
        return;
      }

      if (Array.isArray(data.trackedLinks)) {
        onLinksUpdated(data.trackedLinks);
      }
      await copyText(previewShortUrl, "builder");
      setCustomSlug("");
    } catch {
      setFormError("Network error saving tracking link.");
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (lnk: TrackedLinkRecord) => {
    setEditingId(lnk.id);
    setEditDestination(lnk.destination || "/");
    setEditCompany(lnk.company || "");
    setEditExpiryDate(lnk.expiresAt ? lnk.expiresAt.slice(0, 10) : "");
    setEditNotes(lnk.notes || "");
    setEditError(null);
  };

  const handleSaveEdit = async (id: string) => {
    setEditError(null);
    const safeDest = validateInternalDestination(editDestination);
    if (!safeDest) {
      setEditError("Invalid internal destination path.");
      return;
    }

    setEditSaving(true);
    try {
      const expiresAtIso = editExpiryDate
        ? new Date(`${editExpiryDate}T23:59:59.000Z`).toISOString()
        : null;
      const res = await fetch("/api/admin/links", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          destination: safeDest,
          company: editCompany.trim(),
          expiresAt: expiresAtIso,
          notes: editNotes.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEditError(data?.error || "Failed to update tracking link.");
        return;
      }
      if (Array.isArray(data.trackedLinks)) {
        onLinksUpdated(data.trackedLinks);
      }
      setEditingId(null);
    } finally {
      setEditSaving(false);
    }
  };

  const handleToggleActive = async (lnk: TrackedLinkRecord) => {
    const nextActive = lnk.isActive === false;
    const res = await fetch("/api/admin/links", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: lnk.id, isActive: nextActive }),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.trackedLinks)) {
        onLinksUpdated(data.trackedLinks);
      }
    }
  };

  const handleDuplicate = (lnk: TrackedLinkRecord) => {
    setChannel(lnk.channel);
    setLinkLabel(`${lnk.label} Copy`);
    setCompany(lnk.company || "");
    setCampaign(lnk.campaign || "");
    setCustomSlug(`${lnk.slug || lnk.channel}-copy`);
    const dest = lnk.destination || "/";
    const isPreset = DESTINATION_PRESETS.some((p) => p.value === dest);
    if (isPreset) {
      setDestinationPreset(dest);
    } else {
      setDestinationPreset("__custom__");
      setCustomDestination(dest);
    }
    setNotes(lnk.notes || "");
    setFormError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteLink = async (lnk: TrackedLinkRecord) => {
    if (!window.confirm(`Delete tracking link "${lnk.label}" (/r/${lnk.slug || lnk.id})?`)) {
      return;
    }
    const res = await fetch(`/api/admin/links?id=${encodeURIComponent(lnk.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.trackedLinks)) {
        onLinksUpdated(data.trackedLinks);
      }
    }
  };

  const downloadQrPng = () => {
    if (!qrPngUrl || !qrLink) return;
    const a = document.createElement("a");
    a.href = qrPngUrl;
    a.download = `qr-${qrLink.slug || qrLink.id}.png`;
    a.click();
  };

  const downloadQrSvg = () => {
    if (!qrSvgMarkup || !qrLink) return;
    const blob = new Blob([qrSvgMarkup], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qr-${qrLink.slug || qrLink.id}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredLinks = useMemo(() => {
    const q = linkSearch.trim().toLowerCase();
    return trackedLinks.filter((lnk) => {
      const expired = isLinkExpired(lnk.expiresAt);
      const paused = lnk.isActive === false;

      if (linkFilter === "active" && (paused || expired)) return false;
      if (linkFilter === "paused" && !paused) return false;
      if (linkFilter === "expired" && !expired) return false;

      if (!q) return true;
      return (
        lnk.label.toLowerCase().includes(q) ||
        (lnk.slug || "").toLowerCase().includes(q) ||
        (lnk.company || "").toLowerCase().includes(q) ||
        (lnk.campaign || "").toLowerCase().includes(q) ||
        (lnk.destination || "").toLowerCase().includes(q)
      );
    });
  }, [trackedLinks, linkFilter, linkSearch]);

  return (
    <div className="space-y-8">
      {/* Builder Card */}
      <section className="bg-[#050508] border border-[#1a1c2e] p-6 sm:p-8 telemetry-bracket space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1a1c2e] pb-4">
          <div>
            <span className="font-mono text-xs text-[#818cf8] uppercase font-bold tracking-wider">
              BRANDED SHORT REDIRECTS &amp; QR STUDIO
            </span>
            <h2 className="text-xl font-bold text-[#f8fafc] mt-1">
              Create Custom Tracking URL (/r/[slug])
            </h2>
          </div>
          <span className="font-mono text-[11px] text-[#9496a8]">
            REDIRECTS PRESERVE CAMPAIGN ATTRIBUTION ACROSS VISITS &amp; CONTACTS
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4 font-mono text-xs">
            <div>
              <span className="text-[#9496a8] uppercase block mb-2 font-bold">
                1. TRAFFIC SOURCE CHANNEL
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="tl-label" className="text-[#9496a8] uppercase block mb-1.5 font-bold">
                  LINK LABEL
                </label>
                <input
                  id="tl-label"
                  type="text"
                  value={linkLabel}
                  onChange={(e) => setLinkLabel(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] focus:border-[#6366f1] focus:outline-none font-sans text-sm"
                />
              </div>
              <div>
                <label htmlFor="tl-slug" className="text-[#9496a8] uppercase block mb-1.5 font-bold">
                  SHORT SLUG (/r/...)
                </label>
                <input
                  id="tl-slug"
                  type="text"
                  value={customSlug}
                  onChange={(e) => setCustomSlug(e.target.value)}
                  placeholder={suggestedSlug}
                  className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#10b981] focus:border-[#6366f1] focus:outline-none font-mono text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="tl-company" className="text-[#9496a8] uppercase block mb-1.5 font-bold">
                  COMPANY / CONTEXT (OPTIONAL)
                </label>
                <input
                  id="tl-company"
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Stripe, Google, Hackathon"
                  className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] focus:border-[#6366f1] focus:outline-none font-sans text-sm"
                />
              </div>
              <div>
                <label htmlFor="tl-campaign" className="text-[#9496a8] uppercase block mb-1.5 font-bold">
                  CAMPAIGN TAG (OPTIONAL)
                </label>
                <input
                  id="tl-campaign"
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
                <label htmlFor="tl-destination" className="text-[#9496a8] uppercase block mb-1.5 font-bold">
                  DESTINATION ROUTE
                </label>
                <select
                  id="tl-destination"
                  value={destinationPreset}
                  onChange={(e) => setDestinationPreset(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] focus:border-[#6366f1] focus:outline-none font-mono text-xs"
                >
                  {DESTINATION_PRESETS.map((dest) => (
                    <option key={dest.value} value={dest.value}>
                      {dest.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="tl-expiry" className="text-[#9496a8] uppercase block mb-1.5 font-bold">
                  EXPIRY DATE (OPTIONAL)
                </label>
                <input
                  id="tl-expiry"
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] focus:border-[#6366f1] focus:outline-none font-mono text-xs"
                />
              </div>
            </div>

            {destinationPreset === "__custom__" && (
              <div>
                <label htmlFor="tl-custom-dest" className="text-[#9496a8] uppercase block mb-1.5 font-bold">
                  CUSTOM INTERNAL PATH
                </label>
                <input
                  id="tl-custom-dest"
                  type="text"
                  value={customDestination}
                  onChange={(e) => setCustomDestination(e.target.value)}
                  placeholder="/projects/nivaas"
                  className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] focus:border-[#6366f1] focus:outline-none font-mono text-xs"
                />
                {destinationError && (
                  <p className="text-[11px] text-[#ff003f] mt-1">{destinationError}</p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="tl-origin" className="text-[#9496a8] uppercase block mb-1.5 font-bold">
                  PRODUCTION ORIGIN URL
                </label>
                <input
                  id="tl-origin"
                  type="url"
                  value={baseOrigin}
                  onChange={(e) => onBaseOriginChange(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] focus:border-[#6366f1] focus:outline-none font-mono text-xs"
                />
              </div>
              <div>
                <label htmlFor="tl-notes" className="text-[#9496a8] uppercase block mb-1.5 font-bold">
                  PRIVATE NOTES (OPTIONAL)
                </label>
                <input
                  id="tl-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Where this link is shared"
                  className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] focus:border-[#6366f1] focus:outline-none font-sans text-sm"
                />
              </div>
            </div>
          </div>

          {/* Right Column Live Preview */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-[#0a0b12] border border-[#1a1c2e] p-5 space-y-4 font-mono text-xs">
            <div className="space-y-4">
              <div>
                <span className="text-[#818cf8] font-bold uppercase block mb-1.5">
                  BRANDED SHORT LINK (RECOMMENDED)
                </span>
                <div className="p-3 bg-[#000000] border border-[#1a1c2e] text-[#10b981] break-all leading-relaxed select-all">
                  {previewShortUrl}
                </div>
              </div>

              <div>
                <span className="text-[#9496a8] font-bold uppercase block mb-1.5 text-[10px]">
                  DIRECT UTM URL PREVIEW
                </span>
                <div className="p-2.5 bg-[#000000] border border-[#1a1c2e] text-[#9496a8] break-all text-[11px] leading-relaxed">
                  {previewUtmUrl}
                </div>
              </div>

              {formError && (
                <div className="p-3 bg-[#ff003f]/10 border border-[#ff003f]/50 text-[#ff003f] text-[11px]">
                  {formError}
                </div>
              )}
            </div>

            <div className="space-y-2 pt-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCreateLink}
                  disabled={saving || Boolean(destinationError)}
                  className="flex-1 px-4 py-2.5 bg-[#6366f1] hover:bg-[#4f46e5] disabled:opacity-50 text-white font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  {saving
                    ? "SAVING..."
                    : copiedId === "builder"
                    ? "SAVED & COPIED!"
                    : "CREATE & COPY /r/ LINK"}
                </button>
                <button
                  type="button"
                  onClick={() => copyText(previewShortUrl, "copy-short")}
                  className="px-3.5 py-2.5 border border-[#2b2e4a] hover:border-[#818cf8] text-[#f8fafc] font-bold uppercase transition-colors cursor-pointer bg-[#050508]"
                >
                  {copiedId === "copy-short" ? "COPIED" : "COPY"}
                </button>
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#9496a8] pt-1">
                <a
                  href={previewTestUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#10b981] underline underline-offset-4"
                >
                  Test route before saving (?test=1) &#8599;
                </a>
                <span>Bot &amp; admin filtered</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Saved Links Table */}
      <section className="bg-[#050508] border border-[#1a1c2e] p-6 sm:p-8 telemetry-bracket space-y-5 font-mono text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1a1c2e] pb-4">
          <div>
            <span className="text-[#818cf8] uppercase font-bold tracking-wider block">
              ACTIVE CAMPAIGNS &amp; SHORT REDIRECTS ({filteredLinks.length})
            </span>
            <p className="text-[11px] text-[#9496a8] font-sans mt-1">
              Click stats separate raw redirect clicks from attributed sessions and conversions. Updating a destination keeps existing shared URLs intact.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={linkSearch}
              onChange={(e) => setLinkSearch(e.target.value)}
              placeholder="Search slug, label, company..."
              className="px-3 py-1.5 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] focus:border-[#6366f1] focus:outline-none text-xs font-sans"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["all", "active", "paused", "expired"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setLinkFilter(status)}
              className={`px-3 py-1.5 border uppercase cursor-pointer transition-colors ${
                linkFilter === status
                  ? "bg-[#6366f1] border-[#6366f1] text-white font-bold"
                  : "bg-[#0a0b12] border-[#1a1c2e] text-[#9496a8] hover:text-white"
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        {filteredLinks.length === 0 ? (
          <div className="p-8 text-center border border-[#1a1c2e] bg-[#0a0b12] text-[#9496a8]">
            No tracking links match this filter yet.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLinks.map((lnk) => {
              const expired = isLinkExpired(lnk.expiresAt);
              const paused = lnk.isActive === false;
              const shortHref = lnk.slug ? `/r/${lnk.slug}` : lnk.url;
              const fullShortUrl =
                lnk.shortUrl || (lnk.slug ? `${cleanOrigin}/r/${lnk.slug}` : lnk.url);
              const testHref = lnk.slug ? `/r/${lnk.slug}?test=1` : lnk.url;

              return (
                <div
                  key={lnk.id}
                  className="p-4 bg-[#0a0b12] border border-[#1a1c2e] space-y-3"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 bg-[#6366f1]/15 border border-[#6366f1]/40 text-[#818cf8] font-bold uppercase text-[10px]">
                          {lnk.channel}
                        </span>
                        <span className="text-[#f8fafc] font-bold text-sm font-sans">
                          {lnk.label}
                        </span>
                        {lnk.company && (
                          <span className="px-2 py-0.5 bg-[#1a1c2e] text-[#cbd5e1] text-[10px]">
                            {lnk.company}
                          </span>
                        )}
                        {lnk.campaign && (
                          <span className="text-[10px] text-[#9496a8]">
                            [{lnk.campaign}]
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold border ${
                            expired
                              ? "border-[#ff003f]/40 text-[#ff003f] bg-[#ff003f]/10"
                              : paused
                              ? "border-[#9496a8]/40 text-[#9496a8] bg-[#1a1c2e]/40"
                              : "border-[#10b981]/40 text-[#10b981] bg-[#10b981]/10"
                          }`}
                        >
                          {expired ? "EXPIRED" : paused ? "PAUSED" : "ACTIVE"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="text-[#10b981] select-all">{fullShortUrl}</span>
                        <span className="text-[#9496a8]">&rarr;</span>
                        <span className="text-[#cbd5e1]">{lnk.destination || "/"}</span>
                        {lnk.expiresAt && (
                          <span className="text-[#9496a8]">
                            (Expires {lnk.expiresAt.slice(0, 10)})
                          </span>
                        )}
                      </div>

                      {lnk.notes && (
                        <p className="text-[11px] text-[#9496a8] font-sans">{lnk.notes}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => copyText(fullShortUrl, lnk.id)}
                        className="px-2.5 py-1.5 border border-[#2b2e4a] hover:border-[#6366f1] text-[#f8fafc] bg-[#050508] cursor-pointer"
                      >
                        {copiedId === lnk.id ? "COPIED" : "COPY /r/"}
                      </button>
                      <button
                        type="button"
                        onClick={() => copyText(lnk.url, `utm-${lnk.id}`)}
                        className="px-2.5 py-1.5 border border-[#1a1c2e] hover:border-[#818cf8] text-[#9496a8] hover:text-white bg-[#050508] cursor-pointer"
                      >
                        {copiedId === `utm-${lnk.id}` ? "COPIED" : "COPY UTM"}
                      </button>
                      {lnk.slug && (
                        <a
                          href={testHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open redirect without recording analytics"
                          className="px-2.5 py-1.5 border border-[#1a1c2e] hover:border-[#10b981] text-[#9496a8] hover:text-[#10b981] bg-[#050508]"
                        >
                          TEST (?test=1)
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openQrModal(lnk)}
                        className="px-2.5 py-1.5 border border-[#6366f1]/40 hover:bg-[#6366f1]/20 text-[#818cf8] bg-[#050508] cursor-pointer"
                      >
                        QR CODE
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          editingId === lnk.id ? setEditingId(null) : startEditing(lnk)
                        }
                        className="px-2.5 py-1.5 border border-[#1a1c2e] hover:border-[#818cf8] text-[#cbd5e1] bg-[#050508] cursor-pointer"
                      >
                        {editingId === lnk.id ? "CLOSE" : "EDIT"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(lnk)}
                        className="px-2.5 py-1.5 border border-[#1a1c2e] hover:border-[#818cf8] text-[#9496a8] hover:text-white bg-[#050508] cursor-pointer"
                      >
                        DUPLICATE
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(lnk)}
                        className="px-2.5 py-1.5 border border-[#1a1c2e] hover:border-[#10b981] text-[#9496a8] hover:text-[#10b981] bg-[#050508] cursor-pointer"
                      >
                        {paused ? "ACTIVATE" : "PAUSE"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLink(lnk)}
                        className="px-2.5 py-1.5 border border-[#1a1c2e] hover:border-[#ff003f] text-[#9496a8] hover:text-[#ff003f] bg-[#050508] cursor-pointer"
                      >
                        DELETE
                      </button>
                    </div>
                  </div>

                  {/* Per-Link Performance Metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-2 border-t border-[#1a1c2e]/70 text-[11px]">
                    <div className="bg-[#050508] px-2.5 py-1.5 border border-[#1a1c2e]">
                      <span className="text-[#9496a8] block text-[9px]">REDIRECT CLICKS</span>
                      <span className="text-[#f8fafc] font-bold">{lnk.clicks ?? 0}</span>
                    </div>
                    <div className="bg-[#050508] px-2.5 py-1.5 border border-[#1a1c2e]">
                      <span className="text-[#9496a8] block text-[9px]">SESSIONS</span>
                      <span className="text-[#818cf8] font-bold">{lnk.sessions ?? 0}</span>
                    </div>
                    <div className="bg-[#050508] px-2.5 py-1.5 border border-[#1a1c2e]">
                      <span className="text-[#9496a8] block text-[9px]">RESUME</span>
                      <span className="text-[#10b981] font-bold">
                        {lnk.resumeInteractions ?? 0}
                      </span>
                    </div>
                    <div className="bg-[#050508] px-2.5 py-1.5 border border-[#1a1c2e]">
                      <span className="text-[#9496a8] block text-[9px]">CONTACTS</span>
                      <span className="text-[#ff003f] font-bold">{lnk.contacts ?? 0}</span>
                    </div>
                    <div className="bg-[#050508] px-2.5 py-1.5 border border-[#1a1c2e]">
                      <span className="text-[#9496a8] block text-[9px]">FIRST SEEN</span>
                      <span className="text-[#cbd5e1]">{formatShortDate(lnk.firstSeen)}</span>
                    </div>
                    <div className="bg-[#050508] px-2.5 py-1.5 border border-[#1a1c2e]">
                      <span className="text-[#9496a8] block text-[9px]">LAST SEEN</span>
                      <span className="text-[#cbd5e1]">{formatShortDate(lnk.lastSeen)}</span>
                    </div>
                  </div>

                  {/* Inline Edit Form */}
                  {editingId === lnk.id && (
                    <div className="pt-3 border-t border-[#1a1c2e] bg-[#050508] p-4 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="text-[10px] text-[#9496a8] block mb-1">
                            DESTINATION
                          </label>
                          <input
                            type="text"
                            value={editDestination}
                            onChange={(e) => setEditDestination(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-[#9496a8] block mb-1">
                            COMPANY
                          </label>
                          <input
                            type="text"
                            value={editCompany}
                            onChange={(e) => setEditCompany(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-[#9496a8] block mb-1">
                            EXPIRY DATE
                          </label>
                          <input
                            type="date"
                            value={editExpiryDate}
                            onChange={(e) => setEditExpiryDate(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-[#9496a8] block mb-1">
                            NOTES
                          </label>
                          <input
                            type="text"
                            value={editNotes}
                            onChange={(e) => setEditNotes(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] text-xs"
                          />
                        </div>
                      </div>
                      {editError && (
                        <div className="text-[11px] text-[#ff003f]">{editError}</div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-[#9496a8]">
                          Public route: {shortHref}
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1.5 border border-[#1a1c2e] text-[#9496a8] cursor-pointer"
                          >
                            CANCEL
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(lnk.id)}
                            disabled={editSaving}
                            className="px-3.5 py-1.5 bg-[#6366f1] hover:bg-[#4f46e5] text-white font-bold cursor-pointer"
                          >
                            {editSaving ? "SAVING..." : "SAVE CHANGES"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* QR Code Modal */}
      {qrLink && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`QR Code for ${qrLink.label}`}
        >
          <div className="w-full max-w-md bg-[#050508] border border-[#1a1c2e] p-6 space-y-5 font-mono text-xs telemetry-bracket">
            <div className="flex items-start justify-between gap-2 border-b border-[#1a1c2e] pb-3">
              <div>
                <span className="text-[#818cf8] font-bold uppercase block text-[10px]">
                  TRACKING QR CODE
                </span>
                <h3 className="text-lg font-bold text-[#f8fafc] font-sans mt-0.5">
                  {qrLink.label}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeQrModal}
                className="px-2.5 py-1 border border-[#1a1c2e] hover:border-[#ff003f] text-[#9496a8] hover:text-white cursor-pointer"
              >
                ESC / CLOSE
              </button>
            </div>

            <div className="flex flex-col items-center justify-center bg-[#0a0b12] border border-[#1a1c2e] p-6 space-y-3">
              {qrPngUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrPngUrl}
                  alt={`QR code pointing to ${qrLink.shortUrl || qrLink.url}`}
                  className="w-56 h-56 border border-[#1a1c2e] bg-white p-2"
                />
              ) : (
                <div className="w-56 h-56 flex items-center justify-center text-[#9496a8]">
                  GENERATING QR...
                </div>
              )}
              <div className="text-[11px] text-[#10b981] text-center break-all select-all">
                {qrLink.shortUrl ||
                  (qrLink.slug ? `${cleanOrigin}/r/${qrLink.slug}` : qrLink.url)}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={downloadQrPng}
                disabled={!qrPngUrl}
                className="px-3 py-2 bg-[#6366f1] hover:bg-[#4f46e5] disabled:opacity-50 text-white font-bold uppercase cursor-pointer"
              >
                PNG
              </button>
              <button
                type="button"
                onClick={downloadQrSvg}
                disabled={!qrSvgMarkup}
                className="px-3 py-2 border border-[#2b2e4a] hover:border-[#818cf8] text-[#f8fafc] bg-[#0a0b12] font-bold uppercase cursor-pointer"
              >
                SVG
              </button>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    qrLink.shortUrl ||
                      (qrLink.slug ? `${cleanOrigin}/r/${qrLink.slug}` : qrLink.url),
                    "qr-modal"
                  )
                }
                className="px-3 py-2 border border-[#2b2e4a] hover:border-[#10b981] text-[#10b981] bg-[#0a0b12] font-bold uppercase cursor-pointer"
              >
                {copiedId === "qr-modal" ? "COPIED!" : "COPY URL"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
