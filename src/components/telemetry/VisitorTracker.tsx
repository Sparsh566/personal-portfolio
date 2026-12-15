"use client";

import { useEffect } from "react";
import { TelemetryEventType } from "@/types";

export interface SessionAttribution {
  sessionId: string;
  src: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  trackingSlug: string;
  isTest: boolean;
}

function getSessionId(): string {
  try {
    const key = "nocturne_session_id";
    let id = sessionStorage.getItem(key);
    if (!id) {
      id =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(key, id);
    }
    return id;
  } catch {
    return "";
  }
}

export function getAttributionContext(): SessionAttribution {
  const empty: SessionAttribution = {
    sessionId: "",
    src: "",
    utmSource: "",
    utmMedium: "",
    utmCampaign: "",
    trackingSlug: "",
    isTest: false,
  };
  if (typeof window === "undefined") return empty;

  try {
    const sessionId = getSessionId();
    const urlParams = new URLSearchParams(window.location.search);
    const urlSrc = urlParams.get("src") || urlParams.get("ref") || "";
    const urlUtmSource = urlParams.get("utm_source") || "";
    const urlUtmMedium = urlParams.get("utm_medium") || "";
    const urlUtmCampaign = urlParams.get("utm_campaign") || "";
    const urlTl = urlParams.get("tl") || "";
    const isTest = urlParams.get("test") === "1";

    const attrKey = "nocturne_attribution";
    let stored: Partial<SessionAttribution> = {};
    try {
      const raw = sessionStorage.getItem(attrKey);
      if (raw) stored = JSON.parse(raw);
    } catch {
      stored = {};
    }

    const merged: SessionAttribution = {
      sessionId,
      src: urlSrc || stored.src || "",
      utmSource: urlUtmSource || stored.utmSource || "",
      utmMedium: urlUtmMedium || stored.utmMedium || "",
      utmCampaign: urlUtmCampaign || stored.utmCampaign || "",
      trackingSlug: urlTl || stored.trackingSlug || "",
      isTest: isTest || Boolean(stored.isTest),
    };

    if (urlSrc || urlUtmSource || urlTl || isTest) {
      sessionStorage.setItem(attrKey, JSON.stringify(merged));
    }

    return merged;
  } catch {
    return empty;
  }
}

export function trackEvent(
  eventName: TelemetryEventType,
  detail?: string,
  projectSlug?: string
) {
  if (typeof window === "undefined") return;

  try {
    const attr = getAttributionContext();
    if (attr.isTest) return;

    const payload = {
      event: eventName,
      detail: detail || "",
      projectSlug,
      trackingSlug: attr.trackingSlug || undefined,
      sessionId: attr.sessionId,
      referrer: document.referrer || "Direct",
      screen: `${window.screen.width}x${window.screen.height}`,
      language: navigator.language || "en",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Unknown",
      path: window.location.pathname,
      url: window.location.href,
      src: attr.src,
      utm_source: attr.utmSource,
      utm_medium: attr.utmMedium,
      utm_campaign: attr.utmCampaign,
    };

    fetch("/api/telemetry/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // silent background failure
    });
  } catch {
    // silent
  }
}

export function VisitorTracker() {
  useEffect(() => {
    const attr = getAttributionContext();
    if (attr.isTest) return;

    const sourceKey =
      attr.trackingSlug || attr.src || attr.utmSource || "direct";
    const storageKey = `nocturne_telemetry_logged_${sourceKey}`;
    const hasLogged = sessionStorage.getItem(storageKey);

    if (!hasLogged) {
      trackEvent("page_view");
      sessionStorage.setItem(storageKey, "true");
    }
  }, []);

  return null;
}
