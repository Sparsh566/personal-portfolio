"use client";

import { FormEvent, useState } from "react";
import { saveSiteSettingsAction } from "@/app/admin/actions";

interface CmsContentTabProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialSettings: Record<string, any> | null;
  onSaved: () => Promise<void>;
}

export function CmsContentTab({ initialSettings, onSaved }: CmsContentTabProps) {
  const hero = (initialSettings?.hero_config as Record<string, string>) || {};
  const about = (initialSettings?.about_config as Record<string, string>) || {};
  const statsObj = (initialSettings?.stats as Record<string, string>) || {};

  const [form, setForm] = useState({
    site_name: initialSettings?.site_name || "Sparsh Goswami",
    site_title:
      initialSettings?.site_title ||
      "Sparsh Goswami | AI, Software and Systems Engineering",
    site_description:
      initialSettings?.site_description ||
      "Computer Science student (3rd Year) building intelligent software, AI-powered systems, and experimental technology.",
    location: initialSettings?.location || "Nagpur, India",
    availability_status: initialSettings?.availability_status || "BUILDING",
    education_institute:
      initialSettings?.education_institute ||
      "Symbiosis Institute of Technology, Nagpur",
    degree:
      initialSettings?.degree ||
      "B.Tech in Computer Science and Engineering (AI & ML)",
    academic_year: initialSettings?.academic_year || "3rd Year",
    class_of: initialSettings?.class_of || "Class of 2028",
    email: initialSettings?.email || "1774.sparsh@gmail.com",
    github_url: initialSettings?.github_url || "https://github.com/Sparsh566",
    linkedin_url:
      initialSettings?.linkedin_url || "https://linkedin.com/in/sparshgoswami",
    repo_url:
      initialSettings?.repo_url ||
      "https://github.com/Sparsh566/personal-portfolio",
    hero_headline: hero.headline || "SPARSH GOSWAMI",
    hero_subtitle: hero.subtitle || "AI // SOFTWARE // SYSTEMS ENGINEERING",
    hero_bio:
      hero.bio ||
      "3rd Year Computer Science student building intelligent software, AI-powered systems, and experimental technology. Working across full stack web development, applied machine learning, hardware telemetry, and distributed architectures.",
    hero_cta_label: hero.primaryCtaLabel || "EXPLORE PROJECTS",
    hero_cta_href: hero.primaryCtaHref || "#featured",
    about_statement: about.statement || "Building systems, not just projects.",
    projectsCount: statsObj.projectsCount || "10+",
    patentsCount: statsObj.patentsCount || "02",
    internshipsCount: statsObj.internshipsCount || "02",
    hackathonFinalist: statsObj.hackathonFinalist || "TOP 30",
  });

  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    const res = await saveSiteSettingsAction({
      site_name: form.site_name,
      site_title: form.site_title,
      site_description: form.site_description,
      location: form.location,
      availability_status: form.availability_status,
      education_institute: form.education_institute,
      degree: form.degree,
      academic_year: form.academic_year,
      class_of: form.class_of,
      email: form.email,
      github_url: form.github_url,
      linkedin_url: form.linkedin_url,
      repo_url: form.repo_url,
      hero_headline: form.hero_headline,
      hero_subtitle: form.hero_subtitle,
      hero_bio: form.hero_bio,
      hero_cta_label: form.hero_cta_label,
      hero_cta_href: form.hero_cta_href,
      about_statement: form.about_statement,
      stats: {
        projectsCount: form.projectsCount,
        patentsCount: form.patentsCount,
        internshipsCount: form.internshipsCount,
        hackathonFinalist: form.hackathonFinalist,
      },
    });
    setSaving(false);
    if (res.ok) {
      setStatus("Saved & published to live portfolio.");
      await onSaved();
    } else {
      setStatus(`Error: ${res.error}`);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-[#050508] border border-[#1a1c2e] p-6 sm:p-8 telemetry-bracket space-y-6 font-mono text-xs"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1a1c2e] pb-4">
        <div>
          <span className="text-[#818cf8] font-bold uppercase tracking-wider">
            CMS // PROFILE, HERO & SITE SETTINGS
          </span>
          <h2 className="text-xl font-bold text-[#f8fafc] mt-1 font-sans">
            Personal Info, Hero & Academic Details
          </h2>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-[#6366f1] hover:bg-[#4f46e5] disabled:opacity-60 text-white font-bold uppercase cursor-pointer"
        >
          {saving ? "PUBLISHING..." : "SAVE & PUBLISH"}
        </button>
      </div>

      {status && (
        <div
          className={`p-3 border ${
            status.startsWith("Error:")
              ? "border-[#ff003f] bg-[#19080c] text-[#ff003f]"
              : "border-[#10b981] bg-[#0a0b12] text-[#10b981]"
          }`}
        >
          {status}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="block space-y-1.5">
          <span className="text-[#9496a8] uppercase font-bold">Display Name</span>
          <input
            type="text"
            value={form.site_name}
            onChange={(e) => setForm({ ...form, site_name: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[#9496a8] uppercase font-bold">Hero Headline</span>
          <input
            type="text"
            value={form.hero_headline}
            onChange={(e) => setForm({ ...form, hero_headline: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
          />
        </label>
        <label className="block space-y-1.5 md:col-span-2">
          <span className="text-[#9496a8] uppercase font-bold">Hero Subtitle</span>
          <input
            type="text"
            value={form.hero_subtitle}
            onChange={(e) => setForm({ ...form, hero_subtitle: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
          />
        </label>
        <label className="block space-y-1.5 md:col-span-2">
          <span className="text-[#9496a8] uppercase font-bold">Hero Bio</span>
          <textarea
            rows={3}
            value={form.hero_bio}
            onChange={(e) => setForm({ ...form, hero_bio: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[#9496a8] uppercase font-bold">About Statement</span>
          <input
            type="text"
            value={form.about_statement}
            onChange={(e) => setForm({ ...form, about_statement: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[#9496a8] uppercase font-bold">Hero CTA Label</span>
          <input
            type="text"
            value={form.hero_cta_label}
            onChange={(e) => setForm({ ...form, hero_cta_label: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
          />
        </label>
      </div>

      <div className="border-t border-[#1a1c2e] pt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="block space-y-1.5">
          <span className="text-[#9496a8] uppercase font-bold">Institute</span>
          <input
            type="text"
            value={form.education_institute}
            onChange={(e) => setForm({ ...form, education_institute: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[#9496a8] uppercase font-bold">Degree</span>
          <input
            type="text"
            value={form.degree}
            onChange={(e) => setForm({ ...form, degree: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[#9496a8] uppercase font-bold">Academic Year</span>
          <input
            type="text"
            value={form.academic_year}
            onChange={(e) => setForm({ ...form, academic_year: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[#9496a8] uppercase font-bold">Class Of</span>
          <input
            type="text"
            value={form.class_of}
            onChange={(e) => setForm({ ...form, class_of: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[#9496a8] uppercase font-bold">Contact Email</span>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[#9496a8] uppercase font-bold">Location</span>
          <input
            type="text"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[#9496a8] uppercase font-bold">GitHub URL</span>
          <input
            type="url"
            value={form.github_url}
            onChange={(e) => setForm({ ...form, github_url: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[#9496a8] uppercase font-bold">LinkedIn URL</span>
          <input
            type="url"
            value={form.linkedin_url}
            onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
          />
        </label>
      </div>

      <div className="border-t border-[#1a1c2e] pt-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
        <label className="block space-y-1.5">
          <span className="text-[#9496a8] uppercase font-bold">Projects Stat</span>
          <input
            type="text"
            value={form.projectsCount}
            onChange={(e) => setForm({ ...form, projectsCount: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[#9496a8] uppercase font-bold">Patents Stat</span>
          <input
            type="text"
            value={form.patentsCount}
            onChange={(e) => setForm({ ...form, patentsCount: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[#9496a8] uppercase font-bold">Internships Stat</span>
          <input
            type="text"
            value={form.internshipsCount}
            onChange={(e) => setForm({ ...form, internshipsCount: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[#9496a8] uppercase font-bold">Hackathon Stat</span>
          <input
            type="text"
            value={form.hackathonFinalist}
            onChange={(e) => setForm({ ...form, hackathonFinalist: e.target.value })}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
          />
        </label>
      </div>
    </form>
  );
}
