"use client";

import { useState } from "react";
import {
  deleteMessageAction,
  updateMessageStatusAction,
} from "@/app/admin/actions";
import { ContactMessageRecord } from "@/types";

interface CmsMessagesTabProps {
  messages: ContactMessageRecord[];
  onRefresh: () => Promise<void>;
}

export function CmsMessagesTab({ messages, onRefresh }: CmsMessagesTabProps) {
  const [filter, setFilter] = useState<"ALL" | "unread" | "read" | "archived">("ALL");

  const filtered = messages.filter((m) => (filter === "ALL" ? true : m.status === filter));

  return (
    <div className="bg-[#050508] border border-[#1a1c2e] p-6 sm:p-8 telemetry-bracket space-y-6 font-mono text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1a1c2e] pb-4">
        <div>
          <span className="text-[#818cf8] font-bold uppercase tracking-wider">
            CMS // CONTACT INBOX ({messages.length})
          </span>
          <h2 className="text-xl font-bold text-[#f8fafc] mt-1 font-sans">
            Contact Form Submissions
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "unread", "read", "archived"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 border uppercase cursor-pointer ${
                filter === tab
                  ? "bg-[#6366f1] border-[#6366f1] text-white font-bold"
                  : "bg-[#0a0b12] border-[#1a1c2e] text-[#9496a8] hover:text-white"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 text-center bg-[#0a0b12] border border-[#1a1c2e] text-[#9496a8]">
          No contact messages in this view yet.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((msg) => (
            <div
              key={msg.id}
              className="p-5 bg-[#0a0b12] border border-[#1a1c2e] space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1a1c2e] pb-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 text-[10px] border uppercase font-bold ${
                      msg.status === "unread"
                        ? "border-[#ff003f]/50 text-[#ff003f]"
                        : "border-[#10b981]/40 text-[#10b981]"
                    }`}
                  >
                    {msg.status}
                  </span>
                  <span className="text-[#f8fafc] font-bold font-sans text-sm">
                    {msg.name}
                  </span>
                  <span className="text-[#818cf8]">({msg.email})</span>
                </div>
                <span className="text-[10px] text-[#9496a8]">
                  {new Date(msg.created_at).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })}
                </span>
              </div>

              <div className="text-[#cbd5e1] font-bold">Subject: {msg.subject}</div>
              <p className="text-[#9496a8] font-sans text-sm whitespace-pre-wrap leading-relaxed">
                {msg.message}
              </p>

              <div className="flex flex-wrap gap-2 pt-2">
                <a
                  href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}
                  className="px-3 py-1.5 bg-[#6366f1] text-white font-bold uppercase"
                >
                  REPLY VIA EMAIL
                </a>
                {msg.status !== "read" && (
                  <button
                    type="button"
                    onClick={async () => {
                      await updateMessageStatusAction(msg.id, "read");
                      await onRefresh();
                    }}
                    className="px-3 py-1.5 border border-[#2b2e4a] text-[#f8fafc] cursor-pointer"
                  >
                    MARK READ
                  </button>
                )}
                {msg.status !== "archived" && (
                  <button
                    type="button"
                    onClick={async () => {
                      await updateMessageStatusAction(msg.id, "archived");
                      await onRefresh();
                    }}
                    className="px-3 py-1.5 border border-[#1a1c2e] text-[#9496a8] cursor-pointer"
                  >
                    ARCHIVE
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    if (window.confirm(`Delete message from ${msg.name}?`)) {
                      await deleteMessageAction(msg.id);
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
