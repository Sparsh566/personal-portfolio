"use client";

import { useEffect } from "react";
import { trackEvent } from "@/components/telemetry/VisitorTracker";

interface CaseStudyTrackerProps {
  slug: string;
  title: string;
}

export function CaseStudyTracker({ slug, title }: CaseStudyTrackerProps) {
  useEffect(() => {
    trackEvent("project_view", title, slug);
  }, [slug, title]);

  return null;
}
