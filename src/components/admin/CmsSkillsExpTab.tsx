"use client";

import { FormEvent, useState } from "react";
import {
  deleteExperienceAction,
  deleteSkillCategoryAction,
  saveExperienceAction,
  saveSkillCategoryAction,
} from "@/app/admin/actions";
import { CmsExperienceRecord, CmsSkillRecord } from "@/types";

interface CmsSkillsExpTabProps {
  skills: CmsSkillRecord[];
  experience: CmsExperienceRecord[];
  onRefresh: () => Promise<void>;
}

export function CmsSkillsExpTab({
  skills,
  experience,
  onRefresh,
}: CmsSkillsExpTabProps) {
  const [skillForm, setSkillForm] = useState({
    id: undefined as string | undefined,
    slug: "",
    cluster: "",
    subsystem: "",
    itemsText: "",
    display_order: 0,
    status: "published" as "draft" | "published" | "archived",
  });
  const [editingSkill, setEditingSkill] = useState(false);

  const [expForm, setExpForm] = useState({
    id: undefined as string | undefined,
    slug: "",
    section_group: "internship" as "internship" | "leadership" | "achievement",
    role: "",
    organization: "",
    period: "",
    entry_type: "",
    location: "",
    summary: "",
    bulletsText: "",
    tagsText: "",
    display_order: 0,
    status: "published" as "draft" | "published" | "archived",
  });
  const [editingExp, setEditingExp] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSaveSkill = async (e: FormEvent) => {
    e.preventDefault();
    const slug =
      skillForm.slug.trim() ||
      skillForm.cluster.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const res = await saveSkillCategoryAction({
      id: skillForm.id,
      slug,
      cluster: skillForm.cluster,
      subsystem: skillForm.subsystem,
      items: skillForm.itemsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      display_order: Number(skillForm.display_order) || 0,
      status: skillForm.status,
    });
    if (res.ok) {
      setEditingSkill(false);
      setFeedback("Skill category saved.");
      await onRefresh();
    } else {
      setFeedback(`Error: ${res.error}`);
    }
  };

  const handleSaveExp = async (e: FormEvent) => {
    e.preventDefault();
    const slug =
      expForm.slug.trim() ||
      `${expForm.organization}-${expForm.role}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 60);

    const res = await saveExperienceAction({
      id: expForm.id,
      slug,
      section_group: expForm.section_group,
      role: expForm.role,
      organization: expForm.organization,
      period: expForm.period,
      entry_type: expForm.entry_type,
      location: expForm.location,
      summary: expForm.summary,
      bullets: expForm.bulletsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      tags: expForm.tagsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      display_order: Number(expForm.display_order) || 0,
      status: expForm.status,
    });
    if (res.ok) {
      setEditingExp(false);
      setFeedback("Experience entry saved.");
      await onRefresh();
    } else {
      setFeedback(`Error: ${res.error}`);
    }
  };

  return (
    <div className="space-y-8 font-mono text-xs">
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

      {/* Skills Section */}
      <div className="bg-[#050508] border border-[#1a1c2e] p-6 telemetry-bracket space-y-4">
        <div className="flex items-center justify-between border-b border-[#1a1c2e] pb-3">
          <h3 className="text-lg font-bold text-[#f8fafc] font-sans">
            Technical Skill Categories ({skills.length})
          </h3>
          <button
            type="button"
            onClick={() => {
              setSkillForm({
                id: undefined,
                slug: "",
                cluster: "",
                subsystem: "",
                itemsText: "",
                display_order: skills.length,
                status: "published",
              });
              setEditingSkill(!editingSkill);
            }}
            className="px-3.5 py-1.5 bg-[#6366f1] text-white font-bold uppercase cursor-pointer"
          >
            {editingSkill ? "CANCEL" : "+ ADD CATEGORY"}
          </button>
        </div>

        {editingSkill ? (
          <form onSubmit={handleSaveSkill} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Cluster Name (e.g. AI & MACHINE LEARNING)"
                value={skillForm.cluster}
                onChange={(e) => setSkillForm({ ...skillForm, cluster: e.target.value })}
                className="px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              />
              <input
                type="text"
                required
                placeholder="Subsystem Label"
                value={skillForm.subsystem}
                onChange={(e) => setSkillForm({ ...skillForm, subsystem: e.target.value })}
                className="px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Skills (comma separated: Python, FastAPI, PostgreSQL)"
              value={skillForm.itemsText}
              onChange={(e) => setSkillForm({ ...skillForm, itemsText: e.target.value })}
              className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#6366f1] text-white font-bold uppercase cursor-pointer"
            >
              SAVE SKILL CATEGORY
            </button>
          </form>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {skills.map((cat) => (
              <div
                key={cat.id}
                className="p-4 bg-[#0a0b12] border border-[#1a1c2e] flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-[#f8fafc] font-bold">{cat.cluster}</div>
                  <div className="text-[#9496a8] mt-1 font-sans">
                    {(cat.items || []).join(", ")}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSkillForm({
                        id: cat.id,
                        slug: cat.slug,
                        cluster: cat.cluster,
                        subsystem: cat.subsystem,
                        itemsText: (cat.items || []).join(", "),
                        display_order: cat.display_order,
                        status: cat.status,
                      });
                      setEditingSkill(true);
                    }}
                    className="px-2.5 py-1 border border-[#2b2e4a] text-[#f8fafc] cursor-pointer"
                  >
                    EDIT
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm(`Delete ${cat.cluster}?`)) {
                        await deleteSkillCategoryAction(cat.id);
                        await onRefresh();
                      }
                    }}
                    className="px-2.5 py-1 border border-[#1a1c2e] text-[#9496a8] hover:text-[#ff003f] cursor-pointer"
                  >
                    DELETE
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Experience Section */}
      <div className="bg-[#050508] border border-[#1a1c2e] p-6 telemetry-bracket space-y-4">
        <div className="flex items-center justify-between border-b border-[#1a1c2e] pb-3">
          <h3 className="text-lg font-bold text-[#f8fafc] font-sans">
            Experience, Leadership & Achievements ({experience.length})
          </h3>
          <button
            type="button"
            onClick={() => {
              setExpForm({
                id: undefined,
                slug: "",
                section_group: "internship",
                role: "",
                organization: "",
                period: "",
                entry_type: "INTERNSHIP",
                location: "Remote",
                summary: "",
                bulletsText: "",
                tagsText: "",
                display_order: experience.length,
                status: "published",
              });
              setEditingExp(!editingExp);
            }}
            className="px-3.5 py-1.5 bg-[#6366f1] text-white font-bold uppercase cursor-pointer"
          >
            {editingExp ? "CANCEL" : "+ ADD ENTRY"}
          </button>
        </div>

        {editingExp ? (
          <form onSubmit={handleSaveExp} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={expForm.section_group}
                onChange={(e) =>
                  setExpForm({
                    ...expForm,
                    section_group: e.target.value as
                      | "internship"
                      | "leadership"
                      | "achievement",
                  })
                }
                className="px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              >
                <option value="internship">Internship</option>
                <option value="leadership">Leadership & Volunteer</option>
                <option value="achievement">Achievement</option>
              </select>
              <input
                type="text"
                required
                placeholder="Role"
                value={expForm.role}
                onChange={(e) => setExpForm({ ...expForm, role: e.target.value })}
                className="px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              />
              <input
                type="text"
                required
                placeholder="Organization"
                value={expForm.organization}
                onChange={(e) =>
                  setExpForm({ ...expForm, organization: e.target.value })
                }
                className="px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              />
              <input
                type="text"
                required
                placeholder="Period (e.g. May 2026 - Jun 2026)"
                value={expForm.period}
                onChange={(e) => setExpForm({ ...expForm, period: e.target.value })}
                className="px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              />
              <input
                type="text"
                required
                placeholder="Badge Type (e.g. INTERNSHIP)"
                value={expForm.entry_type}
                onChange={(e) =>
                  setExpForm({ ...expForm, entry_type: e.target.value })
                }
                className="px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              />
              <input
                type="text"
                required
                placeholder="Location"
                value={expForm.location}
                onChange={(e) => setExpForm({ ...expForm, location: e.target.value })}
                className="px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Summary"
              value={expForm.summary}
              onChange={(e) => setExpForm({ ...expForm, summary: e.target.value })}
              className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
            />
            <textarea
              rows={3}
              placeholder="Bullets (one per line)"
              value={expForm.bulletsText}
              onChange={(e) => setExpForm({ ...expForm, bulletsText: e.target.value })}
              className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
            />
            <input
              type="text"
              placeholder="Tags (comma separated)"
              value={expForm.tagsText}
              onChange={(e) => setExpForm({ ...expForm, tagsText: e.target.value })}
              className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#6366f1] text-white font-bold uppercase cursor-pointer"
            >
              SAVE EXPERIENCE ENTRY
            </button>
          </form>
        ) : (
          <div className="space-y-2">
            {experience.map((item) => (
              <div
                key={item.id}
                className="p-3.5 bg-[#0a0b12] border border-[#1a1c2e] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="text-[#818cf8] text-[10px] uppercase mr-2">
                    [{item.section_group}]
                  </span>
                  <span className="text-[#f8fafc] font-bold font-sans text-sm">
                    {item.role} - {item.organization}
                  </span>
                  <span className="text-[#9496a8] ml-2">({item.period})</span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setExpForm({
                        id: item.id,
                        slug: item.slug,
                        section_group: item.section_group,
                        role: item.role,
                        organization: item.organization,
                        period: item.period,
                        entry_type: item.entry_type,
                        location: item.location,
                        summary: item.summary,
                        bulletsText: (item.bullets || []).join("\n"),
                        tagsText: (item.tags || []).join(", "),
                        display_order: item.display_order,
                        status: item.status,
                      });
                      setEditingExp(true);
                    }}
                    className="px-2.5 py-1 border border-[#2b2e4a] text-[#f8fafc] cursor-pointer"
                  >
                    EDIT
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm(`Delete ${item.role}?`)) {
                        await deleteExperienceAction(item.id);
                        await onRefresh();
                      }
                    }}
                    className="px-2.5 py-1 border border-[#1a1c2e] text-[#9496a8] hover:text-[#ff003f] cursor-pointer"
                  >
                    DELETE
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
