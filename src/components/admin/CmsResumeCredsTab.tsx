"use client";

import { FormEvent, useState } from "react";
import {
  deleteCredentialAction,
  deleteResumeAction,
  saveCredentialAction,
  setActiveResumeAction,
} from "@/app/admin/actions";
import { CmsCredentialRecord, ResumeVersionRecord } from "@/types";

interface CmsResumeCredsTabProps {
  resumes: ResumeVersionRecord[];
  credentials: CmsCredentialRecord[];
  onRefresh: () => Promise<void>;
}

export function CmsResumeCredsTab({
  resumes,
  credentials,
  onRefresh,
}: CmsResumeCredsTabProps) {
  const [resumeLabel, setResumeLabel] = useState("");
  const [resumeVariant, setResumeVariant] = useState("general");
  const [makeActive, setMakeActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editingCred, setEditingCred] = useState(false);
  const [credForm, setCredForm] = useState({
    id: undefined as string | undefined,
    slug: "",
    kind: "certification" as "patent" | "certification",
    title: "",
    issuer: "",
    issue_date: "",
    credential_id: "",
    verify_url: "",
    topicsText: "",
    display_order: 0,
    status: "published" as "draft" | "published" | "archived",
  });

  const handleUploadResume = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const fileInput = formEl.elements.namedItem("resumeFile") as HTMLInputElement;
    const file = fileInput?.files?.[0];
    if (!file) {
      setFeedback("Error: Select a PDF file first.");
      return;
    }

    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("kind", "resume");
      fd.append("file", file);
      fd.append("label", resumeLabel.trim() || file.name);
      fd.append("variant", resumeVariant);
      fd.append("makeActive", String(makeActive));

      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback(`Error: ${data?.error || "Upload failed."}`);
        return;
      }

      formEl.reset();
      setResumeLabel("");
      setFeedback("Resume PDF uploaded to Supabase Storage.");
      await onRefresh();
    } finally {
      setUploading(false);
    }
  };

  const handleSaveCred = async (e: FormEvent) => {
    e.preventDefault();
    const slug =
      credForm.slug.trim() ||
      credForm.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 60);

    const res = await saveCredentialAction({
      id: credForm.id,
      slug,
      kind: credForm.kind,
      title: credForm.title,
      issuer: credForm.issuer,
      issue_date: credForm.issue_date,
      credential_id: credForm.credential_id,
      verify_url: credForm.verify_url,
      topics: credForm.topicsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      display_order: Number(credForm.display_order) || 0,
      status: credForm.status,
    });
    if (res.ok) {
      setEditingCred(false);
      setFeedback("Credential saved.");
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

      {/* Resume Versioning & Upload */}
      <div className="bg-[#050508] border border-[#1a1c2e] p-6 telemetry-bracket space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1a1c2e] pb-3">
          <div>
            <span className="text-[#10b981] font-bold uppercase">
              PERMANENT RESUME ENDPOINT: /api/resume
            </span>
            <h3 className="text-lg font-bold text-[#f8fafc] font-sans mt-0.5">
              Resume PDF Versions ({resumes.length})
            </h3>
          </div>
          <a
            href="/api/resume"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-1.5 border border-[#2b2e4a] hover:border-[#6366f1] text-[#f8fafc]"
          >
            OPEN LIVE RESUME &rarr;
          </a>
        </div>

        <form onSubmit={handleUploadResume} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <label className="block space-y-1">
            <span className="text-[#9496a8] uppercase">PDF File (max 10 MB)</span>
            <input
              name="resumeFile"
              type="file"
              accept="application/pdf"
              required
              className="w-full text-[#cbd5e1] bg-[#0a0b12] border border-[#1a1c2e] p-2"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[#9496a8] uppercase">Version Label</span>
            <input
              type="text"
              value={resumeLabel}
              onChange={(e) => setResumeLabel(e.target.value)}
              placeholder="e.g. SWE Intern v3 (Dec 2026)"
              className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[#9496a8] uppercase">Variant</span>
            <select
              value={resumeVariant}
              onChange={(e) => setResumeVariant(e.target.value)}
              className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
            >
              <option value="general">General</option>
              <option value="ai-ml">AI / ML Engineer</option>
              <option value="swe">Software Engineer</option>
              <option value="backend">Backend Engineer</option>
            </select>
          </label>
          <div className="flex items-center gap-3">
            <label className="flex items-center space-x-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={makeActive}
                onChange={(e) => setMakeActive(e.target.checked)}
              />
              <span className="text-[#cbd5e1]">PUBLISH NOW</span>
            </label>
            <button
              type="submit"
              disabled={uploading}
              className="px-4 py-2 bg-[#6366f1] hover:bg-[#4f46e5] text-white font-bold uppercase cursor-pointer"
            >
              {uploading ? "UPLOADING..." : "UPLOAD PDF"}
            </button>
          </div>
        </form>

        <div className="space-y-2 pt-2">
          {resumes.length === 0 ? (
            <div className="p-4 bg-[#0a0b12] border border-[#1a1c2e] text-[#9496a8]">
              No uploaded PDFs in Supabase Storage yet — `/api/resume` is currently serving the bundled `public/resume.pdf`.
            </div>
          ) : (
            resumes.map((r) => (
              <div
                key={r.id}
                className="p-3.5 bg-[#0a0b12] border border-[#1a1c2e] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {r.is_active && (
                    <span className="px-2 py-0.5 bg-[#10b981]/15 border border-[#10b981]/40 text-[#10b981] text-[10px] font-bold">
                      ACTIVE PUBLIC
                    </span>
                  )}
                  <span className="text-[#f8fafc] font-bold font-sans text-sm">
                    {r.label}
                  </span>
                  <span className="text-[#818cf8] text-[10px] uppercase">[{r.variant}]</span>
                  {r.file_size_bytes && (
                    <span className="text-[#9496a8] text-[10px]">
                      {(r.file_size_bytes / 1024).toFixed(0)} KB
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  {!r.is_active && (
                    <button
                      type="button"
                      onClick={async () => {
                        await setActiveResumeAction(r.id);
                        await onRefresh();
                      }}
                      className="px-3 py-1 border border-[#10b981]/50 text-[#10b981] cursor-pointer"
                    >
                      SET ACTIVE
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm(`Delete resume version "${r.label}"?`)) {
                        await deleteResumeAction(r.id, r.storage_path);
                        await onRefresh();
                      }
                    }}
                    className="px-3 py-1 border border-[#1a1c2e] text-[#9496a8] hover:text-[#ff003f] cursor-pointer"
                  >
                    DELETE
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Patents & Certifications */}
      <div className="bg-[#050508] border border-[#1a1c2e] p-6 telemetry-bracket space-y-4">
        <div className="flex items-center justify-between border-b border-[#1a1c2e] pb-3">
          <h3 className="text-lg font-bold text-[#f8fafc] font-sans">
            Patents & Certifications ({credentials.length})
          </h3>
          <button
            type="button"
            onClick={() => {
              setCredForm({
                id: undefined,
                slug: "",
                kind: "certification",
                title: "",
                issuer: "",
                issue_date: "",
                credential_id: "",
                verify_url: "",
                topicsText: "",
                display_order: credentials.length,
                status: "published",
              });
              setEditingCred(!editingCred);
            }}
            className="px-3.5 py-1.5 bg-[#6366f1] text-white font-bold uppercase cursor-pointer"
          >
            {editingCred ? "CANCEL" : "+ ADD CREDENTIAL"}
          </button>
        </div>

        {editingCred ? (
          <form onSubmit={handleSaveCred} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={credForm.kind}
                onChange={(e) =>
                  setCredForm({
                    ...credForm,
                    kind: e.target.value as "patent" | "certification",
                  })
                }
                className="px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              >
                <option value="certification">Certification</option>
                <option value="patent">Patent Application</option>
              </select>
              <input
                type="text"
                required
                placeholder="Issuer / Journal"
                value={credForm.issuer}
                onChange={(e) => setCredForm({ ...credForm, issuer: e.target.value })}
                className="px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              />
              <input
                type="text"
                required
                placeholder="Issue / Publication Date"
                value={credForm.issue_date}
                onChange={(e) =>
                  setCredForm({ ...credForm, issue_date: e.target.value })
                }
                className="px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Credential / Patent Title"
              value={credForm.title}
              onChange={(e) => setCredForm({ ...credForm, title: e.target.value })}
              className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Credential / Application ID"
                value={credForm.credential_id}
                onChange={(e) =>
                  setCredForm({ ...credForm, credential_id: e.target.value })
                }
                className="px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              />
              <input
                type="url"
                placeholder="Verification URL"
                value={credForm.verify_url}
                onChange={(e) =>
                  setCredForm({ ...credForm, verify_url: e.target.value })
                }
                className="px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
              />
            </div>
            <input
              type="text"
              placeholder="Topics or Inventors (comma separated)"
              value={credForm.topicsText}
              onChange={(e) =>
                setCredForm({ ...credForm, topicsText: e.target.value })
              }
              className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#6366f1] text-white font-bold uppercase cursor-pointer"
            >
              SAVE CREDENTIAL
            </button>
          </form>
        ) : (
          <div className="space-y-2">
            {credentials.map((c) => (
              <div
                key={c.id}
                className="p-3.5 bg-[#0a0b12] border border-[#1a1c2e] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="text-[#818cf8] text-[10px] uppercase mr-2">
                    [{c.kind}]
                  </span>
                  <span className="text-[#f8fafc] font-bold font-sans text-sm">
                    {c.title}
                  </span>
                  <span className="text-[#9496a8] ml-2">({c.issuer})</span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCredForm({
                        id: c.id,
                        slug: c.slug,
                        kind: c.kind,
                        title: c.title,
                        issuer: c.issuer,
                        issue_date: c.issue_date,
                        credential_id: c.credential_id || "",
                        verify_url: c.verify_url || "",
                        topicsText: (c.topics || []).join(", "),
                        display_order: c.display_order,
                        status: c.status,
                      });
                      setEditingCred(true);
                    }}
                    className="px-2.5 py-1 border border-[#2b2e4a] text-[#f8fafc] cursor-pointer"
                  >
                    EDIT
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm(`Delete "${c.title}"?`)) {
                        await deleteCredentialAction(c.id);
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
