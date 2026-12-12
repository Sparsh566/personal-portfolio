"use client";

import { useEffect } from "react";
import { TelemetryEventType } from "@/types";

export function trackEvent(
  eventName: TelemetryEventType,
  detail?: string
) {
  if (typeof window === "undefined") return;

  try {
    const urlParams = new URLSearchParams(window.location.search);
    const src = urlParams.get("src") || urlParams.get("ref") || "";
    const utmSource = urlParams.get("utm_source") || "";
    const utmMedium = urlParams.get("utm_medium") || "";
    const utmCampaign = urlParams.get("utm_campaign") || "";

    const payload = {
      event: eventName,
      detail: detail || "",
      referrer: document.referrer || "Direct",
      screen: `${window.screen.width}x${window.screen.height}`,
      language: navigator.language || "en",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Unknown",
      path: window.location.pathname,
      url: window.location.href,
      src,
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign,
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
    const urlParams = new URLSearchParams(window.location.search);
    const sourceKey =
      urlParams.get("src") ||
      urlParams.get("utm_source") ||
      urlParams.get("ref") ||
      "direct";
    const storageKey = `nocturne_telemetry_logged_${sourceKey}`;
    const hasLogged = sessionStorage.getItem(storageKey);

    if (!hasLogged) {
      trackEvent("page_view");
      sessionStorage.setItem(storageKey, "true");
    }
  }, []);

  return null;
}
