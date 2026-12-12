"use client";

import { FormEvent, useState } from "react";
import { deleteMediaAssetAction } from "@/app/admin/actions";
import { MediaAssetRecord } from "@/types";

interface CmsMediaTabProps {
  media: MediaAssetRecord[];
  onRefresh: () => Promise<void>;
}

export function CmsMediaTab({ media, onRefresh }: CmsMediaTabProps) {
  const [category, setCategory] = useState("project");
  const [altText, setAltText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleUpload = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const fileInput = formEl.elements.namedItem("mediaFile") as HTMLInputElement;
    const file = fileInput?.files?.[0];
    if (!file) return;

    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("kind", "media");
      fd.append("file", file);
      fd.append("category", category);
      fd.append("altText", altText.trim());

      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback(`Error: ${data?.error || "Upload failed."}`);
        return;
      }

      formEl.reset();
      setAltText("");
      setFeedback("Image uploaded to Supabase Storage.");
      await onRefresh();
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="bg-[#050508] border border-[#1a1c2e] p-6 sm:p-8 telemetry-bracket space-y-6 font-mono text-xs">
      <div className="border-b border-[#1a1c2e] pb-4">
        <span className="text-[#818cf8] font-bold uppercase tracking-wider">
          CMS // MEDIA LIBRARY ({media.length})
        </span>
        <h2 className="text-xl font-bold text-[#f8fafc] mt-1 font-sans">
          Project Screenshots, Certificates & Assets
        </h2>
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

      <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <label className="block space-y-1">
          <span className="text-[#9496a8] uppercase">Image (JPEG/PNG/WEBP, 5 MB)</span>
          <input
            name="mediaFile"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            required
            className="w-full text-[#cbd5e1] bg-[#0a0b12] border border-[#1a1c2e] p-2"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[#9496a8] uppercase">Category</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc]"
          >
            <option value="project">Project Screenshot</option>
            <option value="certificate">Certificate Scan</option>
            <option value="hero">Hero / Brand</option>
            <option value="general">General</option>
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-[#9496a8] uppercase">Alt Text</span>
          <input
            type="text"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Descriptive alt text"
            className="w-full px-3 py-2 bg-[#0a0b12] border border-[#1a1c2e] text-[#f8fafc] font-sans text-sm"
          />
        </label>
        <button
          type="submit"
          disabled={uploading}
          className="px-4 py-2.5 bg-[#6366f1] hover:bg-[#4f46e5] text-white font-bold uppercase cursor-pointer"
        >
          {uploading ? "UPLOADING..." : "UPLOAD IMAGE"}
        </button>
      </form>

      {media.length === 0 ? (
        <div className="p-8 text-center bg-[#0a0b12] border border-[#1a1c2e] text-[#9496a8]">
          No media assets uploaded yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {media.map((item) => (
            <div
              key={item.id}
              className="bg-[#0a0b12] border border-[#1a1c2e] p-3 space-y-2 flex flex-col justify-between"
            >
              {item.public_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.public_url}
                  alt={item.alt_text || item.filename}
                  className="w-full h-40 object-cover border border-[#1a1c2e]"
                />
              )}
              <div className="space-y-1">
                <div className="text-[#f8fafc] font-bold truncate">{item.filename}</div>
                <div className="text-[10px] text-[#9496a8]">
                  [{item.category}] {(item.size_bytes / 1024).toFixed(0)} KB
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                {item.public_url && (
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(item.public_url || "");
                      setCopiedId(item.id);
                      setTimeout(() => setCopiedId(null), 2000);
                    }}
                    className="flex-1 py-1.5 border border-[#2b2e4a] text-[#f8fafc] cursor-pointer"
                  >
                    {copiedId === item.id ? "COPIED URL" : "COPY URL"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    if (window.confirm(`Delete ${item.filename}?`)) {
                      await deleteMediaAssetAction(item.id, item.storage_path, item.bucket);
                      await onRefresh();
                    }
                  }}
                  className="px-3 py-1.5 border border-[#1a1c2e] text-[#9496a8] hover:text-[#ff003f] cursor-pointer"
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
