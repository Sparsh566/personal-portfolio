"use client";

import { FormEvent, useState } from "react";
import {
  deleteProjectAction,
  saveProjectAction,
  swapProjectOrderAction,
} from "@/app/admin/actions";
import { CmsProjectRecord } from "@/types";

interface CmsProjectsTabProps {
  projects: CmsProjectRecord[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM = {
  id: undefined as string | undefined,
  slug: "",
  title: "",
  category: "",
  tagline: "",
  summary: "",
  techStackText: "",
  featuresText: "",
  github_url: "",
  demo_url: "",
  patent_id: "",
  achievement: "",
  special_type: "standard" as "standard" | "patent" | "f1-telemetry",
  project_status: "deployed" as "prototype" | "in_development" | "deployed",
  is_featured: false,
  display_order: 0,
  status: "published" as "draft" | "published" | "archived",
};

export function CmsProjectsTab({ projects, onRefresh }: CmsProjectsTabProps) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const startCreate = () => {
    setForm({ ...EMPTY_FORM, display_order: projects.length });
    setEditing(true);
    setFeedback(null);
  };

  const startEdit = (p: CmsProjectRecord) => {
    setForm({
      id: p.id,
      slug: p.slug,
      title: p.title,
      category: p.category,
      tagline: p.tagline,
      summary: p.summary,
      techStackText: (p.tech_stack || []).join(", "),
      featuresText: (p.features || []).join("\n"),
      github_url: p.links?.github || "",
      demo_url: p.links?.demo || "",
      patent_id: p.patent_id || "",
      achievement: p.achievement || "",
      special_type: p.special_type || "standard",
      project_status: p.project_status || "deployed",
      is_featured: Boolean(p.is_featured),
      display_order: p.display_order || 0,
      status: p.status || "published",
    });
    setEditing(true);
    setFeedback(null);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const slug =
      form.slug.trim() ||
      form.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

    const res = await saveProjectAction({
      id: form.id,
      slug,
      title: form.title,
      category: form.category,
      tagline: form.tagline,
      summary: form.summary,
      tech_stack: form.techStackText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      features: form.featuresText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      metrics: [],
      github_url: form.github_url,
      demo_url: form.demo_url,
      patent_id: form.patent_id,
      achievement: form.achievement,
      special_type: form.special_type,
      project_status: form.project_status,
      is_featured: form.is_featured,
      display_order: Number(form.display_order) || 0,
      status: form.status,
    });

    setSaving(false);
    if (res.ok) {
      setEditing(false);
      setFeedback("Project saved & published.");
      await onRefresh();
    } else {
      setFeedback(`Error: ${res.error}`);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Delete project "${title}"?`)) return;
    const res = await deleteProjectAction(id);
    if (res.ok) {
      setFeedback(`Deleted "${title}".`);
      await onRefresh();
    } else {
      setFeedback(`Error: ${res.error}`);
    }
  };

  const handleMove = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= projects.length) return;
    const a = projects[index];
    const b = projects[target];
    await swapProjectOrderAction(a.id, a.display_order, b.id, b.display_order);
    await onRefresh();
  };

  return (
    <div className="bg-[#050508] border border-[#1a1c2e] p-6 sm:p-8 telemetry-bracket space-y-6 font-mono text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1a1c2e] pb-4">
        <div>
          <span className="text-[#818cf8] font-bold uppercase tracking-wider">
            CMS // PORTFOLIO PROJECTS ({projects.length})
          </span>
          <h2 className="text-xl font-bold text-[#f8fafc] mt-1 font-sans">
            Manage Featured & Other Projects
          </h2>
        </div>

        <button
          type="button"
          onClick={editing ? () => setEditing(false) : startCreate}
          className="px-4 py-2 bg-[#6366f1] hover:bg-[#4f46e5] text-white font-bold uppercase cursor-pointer"
        >
          {editing ? "BACK TO LIST" : "+ ADD PROJECT"}
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3 border ${
            feedback.startsWith("Error:")
              ? "border-[#ff003f] bg-[#19080c] text-[#ff003f]"
              : "border-[#10b981] bg-[#0a0b12] text-[#10b981]"
          }`}
        >
          {feedback}
        </div>
      )}

      {editing ? (
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-[#9496a8] uppercase font-bold">Title *</span>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#9496a8] uppercase font-bold">Slug (lowercase-hyphens) *</span>
              <input
                type="text"
                required
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="e.g. nivaas"
                className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#9496a8] uppercase font-bold">Category *</span>
              <input
                type="text"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="AGENTIC AI / FULL STACK"
                className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#9496a8] uppercase font-bold">Publication Status</span>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as "draft" | "published" | "archived",
                  })
                }
                className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              >
                <option value="published">Published (Visible on site)</option>
                <option value="draft">Draft (Hidden)</option>
                <option value="archived">Archived (Hidden)</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-[#9496a8] uppercase font-bold">Tagline *</span>
            <input
              type="text"
              required
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-[#9496a8] uppercase font-bold">Summary *</span>
            <textarea
              rows={3}
              required
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-[#9496a8] uppercase font-bold">Tech Stack (comma separated)</span>
              <input
                type="text"
                value={form.techStackText}
                onChange={(e) => setForm({ ...form, techStackText: e.target.value })}
                placeholder="FastAPI, Python, PostgreSQL"
                className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#9496a8] uppercase font-bold">GitHub URL</span>
              <input
                type="url"
                value={form.github_url}
                onChange={(e) => setForm({ ...form, github_url: e.target.value })}
                className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#9496a8] uppercase font-bold">Live Demo URL</span>
              <input
                type="url"
                value={form.demo_url}
                onChange={(e) => setForm({ ...form, demo_url: e.target.value })}
                className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              />
            </label>
            <label className="flex items-center space-x-2 pt-6 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
              />
              <span className="text-[#f8fafc] font-bold">FEATURED (TOP 3 SECTION)</span>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-[#9496a8] uppercase font-bold">Key Features (one per line)</span>
            <textarea
              rows={4}
              value={form.featuresText}
              onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
              className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
            />
          </label>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-[#6366f1] hover:bg-[#4f46e5] text-white font-bold uppercase cursor-pointer"
            >
              {saving ? "SAVING..." : "SAVE PROJECT"}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-5 py-2.5 border border-[#1a1c2e] text-[#9496a8] hover:text-white cursor-pointer"
            >
              CANCEL
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-2.5">
          {projects.map((p, idx) => (
            <div
              key={p.id}
              className="p-4 bg-[#0a0b12] border border-[#1a1c2e] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {p.is_featured && (
                    <span className="px-2 py-0.5 bg-[#ff003f]/15 border border-[#ff003f]/40 text-[#ff003f] text-[10px] font-bold">
                      FEATURED
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 text-[10px] border ${
                      p.status === "published"
                        ? "border-[#10b981]/40 text-[#10b981]"
                        : "border-[#9496a8]/40 text-[#9496a8]"
                    }`}
                  >
                    {p.status.toUpperCase()}
                  </span>
                  <span className="text-[#f8fafc] font-bold text-sm font-sans">{p.title}</span>
                  <span className="text-[#9496a8] text-[10px]">({p.slug})</span>
                </div>
                <div className="text-[#9496a8] truncate">{p.tagline}</div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleMove(idx, -1)}
                  disabled={idx === 0}
                  className="px-2 py-1 border border-[#1a1c2e] text-[#9496a8] hover:text-white disabled:opacity-30 cursor-pointer"
                  title="Move Up"
                >
                  &uarr;
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(idx, 1)}
                  disabled={idx === projects.length - 1}
                  className="px-2 py-1 border border-[#1a1c2e] text-[#9496a8] hover:text-white disabled:opacity-30 cursor-pointer"
                  title="Move Down"
                >
                  &darr;
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(p)}
                  className="px-3 py-1 border border-[#2b2e4a] hover:border-[#6366f1] text-[#f8fafc] cursor-pointer"
                >
                  EDIT
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id, p.title)}
                  className="px-3 py-1 border border-[#1a1c2e] hover:border-[#ff003f] text-[#9496a8] hover:text-[#ff003f] cursor-pointer"
                >
                  DELETE
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
