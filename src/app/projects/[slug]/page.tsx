import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CaseStudyTracker } from "@/components/projects/CaseStudyTracker";
import { InteractiveArchitectureDiagram } from "@/components/projects/InteractiveArchitectureDiagram";
import { F1TelemetryViewer } from "@/components/garage/F1TelemetryViewer";
import {
  getAllPublishedProjectSlugs,
  getPublishedProjectCaseStudy,
} from "@/lib/portfolio-data";
import { getSiteUrl } from "@/lib/site-url";

interface PageProps {
  params: Promise<{ slug: string }>;
}

const STATUS_LABEL: Record<string, { text: string; color: string }> = {
  deployed: { text: "DEPLOYED / PRODUCTION", color: "#10b981" },
  in_development: { text: "IN DEVELOPMENT", color: "#818cf8" },
  prototype: { text: "PROTOTYPE", color: "#f59e0b" },
};

export async function generateStaticParams() {
  const slugs = await getAllPublishedProjectSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublishedProjectCaseStudy(slug);
  if (!result) {
    return {
      title: "Project Not Found | Sparsh Goswami",
    };
  }

  const { project } = result;
  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/projects/${project.slug}`;

  return {
    title: `${project.title} | Sparsh Goswami Case Study`,
    description: project.tagline || project.summary,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${project.title} | Case Study`,
      description: project.tagline || project.summary,
      url: canonicalUrl,
      type: "article",
    },
  };
}

export default async function ProjectCaseStudyPage({ params }: PageProps) {
  const { slug } = await params;
  const result = await getPublishedProjectCaseStudy(slug);
  if (!result) {
    notFound();
  }

  const { project, relatedProjects, resumeUrl } = result;
  const statusMeta = STATUS_LABEL[project.projectStatus] || STATUS_LABEL.deployed;

  return (
    <div className="min-h-screen bg-[#000000] text-[#f8fafc] relative">
      <div className="fixed inset-0 nocturne-grid-bg opacity-65 pointer-events-none" />
      <CaseStudyTracker slug={project.slug} title={project.title} />

      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-30 bg-[#000000]/85 backdrop-blur-md border-b border-[#1a1c2e]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 font-mono text-xs">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/#featured"
              className="text-[#9496a8] hover:text-[#f8fafc] transition-colors shrink-0"
            >
              &larr; PORTFOLIO
            </Link>
            <span className="text-[#2b2e4a]">/</span>
            <span className="text-[#818cf8] font-bold truncate">
              {project.title}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 border border-[#1a1c2e] hover:border-[#6366f1] text-[#cbd5e1] hover:text-white bg-[#050508] transition-colors"
            >
              RESUME PDF
            </a>
            {project.links.github && (
              <a
                href={project.links.github}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 border border-[#1a1c2e] hover:border-[#818cf8] text-[#cbd5e1] hover:text-white bg-[#050508] transition-colors hidden sm:inline-block"
              >
                GITHUB &#8599;
              </a>
            )}
            {project.links.demo && (
              <a
                href={project.links.demo}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 bg-[#6366f1] hover:bg-[#4f46e5] text-white font-bold transition-colors"
              >
                LIVE DEMO &#8599;
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
        {/* Hero Case Study Header */}
        <section className="space-y-6 border-b border-[#1a1c2e] pb-10">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="px-2.5 py-1 bg-[#ff003f]/15 border border-[#ff003f]/50 text-[#ff003f] font-bold uppercase">
              {project.category}
            </span>
            <span
              className="px-2.5 py-1 bg-[#050508] border font-bold uppercase"
              style={{
                color: statusMeta.color,
                borderColor: `${statusMeta.color}55`,
              }}
            >
              {statusMeta.text}
            </span>
            {project.patentId && (
              <span className="px-2.5 py-1 bg-[#10b981]/10 border border-[#10b981]/40 text-[#10b981] font-bold uppercase">
                PATENT APP: {project.patentId}
              </span>
            )}
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#f8fafc]">
              {project.title}
            </h1>
            <p className="text-base sm:text-lg font-mono text-[#818cf8] leading-relaxed">
              {project.tagline}
            </p>
          </div>

          {project.achievement && (
            <div className="p-4 bg-[#050508] border-l-2 border-[#10b981] border-y border-r border-y-[#1a1c2e] border-r-[#1a1c2e] font-mono text-xs text-[#10b981]">
              RECOGNITION: {project.achievement}
            </div>
          )}

          <p className="text-base text-[#cbd5e1] leading-relaxed max-w-4xl">
            {project.summary}
          </p>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2 font-mono text-xs">
            {project.links.demo && (
              <a
                href={project.links.demo}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 bg-[#6366f1] hover:bg-[#4f46e5] text-white font-bold uppercase tracking-wider transition-colors shadow-md shadow-[#6366f1]/25"
              >
                OPEN LIVE DEPLOYMENT &#8599;
              </a>
            )}
            {project.links.github && (
              <a
                href={project.links.github}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 border border-[#2b2e4a] hover:border-[#6366f1] text-[#f8fafc] bg-[#050508] font-bold uppercase tracking-wider transition-colors"
              >
                VIEW SOURCE ON GITHUB &#8599;
              </a>
            )}
            <Link
              href="/#contact"
              className="px-5 py-2.5 border border-[#1a1c2e] hover:border-[#818cf8] text-[#9496a8] hover:text-white bg-[#050508] uppercase tracking-wider transition-colors"
            >
              DISCUSS THIS ARCHITECTURE
            </Link>
          </div>
        </section>

        {/* Key Project Specifications / Verified Metrics */}
        {project.metrics.length > 0 && (
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono">
            {project.metrics.map((metric) => (
              <div
                key={metric.label}
                className="bg-[#050508] border border-[#1a1c2e] p-4 telemetry-bracket"
              >
                <span className="text-[10px] text-[#9496a8] uppercase block">
                  {metric.label}
                </span>
                <span className="text-sm font-bold text-[#f8fafc] mt-1 block">
                  {metric.value}
                </span>
              </div>
            ))}
          </section>
        )}

        {/* Problem / Solution / Contribution Breakdown */}
        {(project.problemStatement || project.solutionSummary || project.contribution) && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {project.problemStatement && (
              <article className="bg-[#050508] border border-[#1a1c2e] p-6 telemetry-bracket space-y-3">
                <span className="font-mono text-xs text-[#ff003f] font-bold uppercase tracking-wider block">
                  01 // PROBLEM STATEMENT
                </span>
                <p className="text-sm text-[#cbd5e1] leading-relaxed">
                  {project.problemStatement}
                </p>
              </article>
            )}

            {project.solutionSummary && (
              <article className="bg-[#050508] border border-[#1a1c2e] p-6 telemetry-bracket space-y-3">
                <span className="font-mono text-xs text-[#818cf8] font-bold uppercase tracking-wider block">
                  02 // SOLUTION &amp; DESIGN
                </span>
                <p className="text-sm text-[#cbd5e1] leading-relaxed">
                  {project.solutionSummary}
                </p>
              </article>
            )}

            {project.contribution && (
              <article className="bg-[#050508] border border-[#1a1c2e] p-6 telemetry-bracket space-y-3">
                <span className="font-mono text-xs text-[#10b981] font-bold uppercase tracking-wider block">
                  03 // INDIVIDUAL CONTRIBUTION
                </span>
                <p className="text-sm text-[#cbd5e1] leading-relaxed">
                  {project.contribution}
                </p>
              </article>
            )}
          </section>
        )}

        {/* Interactive System Architecture Diagram */}
        {project.architectureDiagram && project.architectureDiagram.nodes.length > 0 && (
          <InteractiveArchitectureDiagram
            projectTitle={project.title}
            diagram={project.architectureDiagram}
          />
        )}

        {/* Simulated F1 Telemetry Viewer for F1 project */}
        {project.specialType === "f1-telemetry" && (
          <section className="bg-[#050508] border border-[#1a1c2e] p-6 telemetry-bracket space-y-3">
            <span className="font-mono text-xs tracking-wider text-[#ff003f] uppercase block font-bold">
              INTERACTIVE TELEMETRY MODULE (SIMULATED SAMPLE DATA)
            </span>
            <F1TelemetryViewer />
          </section>
        )}

        {/* Screenshots Gallery (Only when real screenshots exist) */}
        {project.screenshots.length > 0 && (
          <section className="space-y-4">
            <div>
              <span className="font-mono text-xs text-[#818cf8] uppercase font-bold tracking-wider">
                SYSTEM SCREENSHOTS
              </span>
              <h2 className="text-xl font-bold text-[#f8fafc] mt-1">
                Verified Application Captures
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {project.screenshots.map((shot, idx) => (
                <figure
                  key={`${shot.url}-${idx}`}
                  className="bg-[#050508] border border-[#1a1c2e] overflow-hidden"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={shot.url}
                    alt={shot.caption || `${project.title} screenshot ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-auto object-cover border-b border-[#1a1c2e]"
                  />
                  {shot.caption && (
                    <figcaption className="p-3 font-mono text-xs text-[#9496a8]">
                      {shot.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* Features & Tech Stack */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {project.features.length > 0 && (
            <div className="lg:col-span-7 bg-[#050508] border border-[#1a1c2e] p-6 telemetry-bracket space-y-4">
              <span className="font-mono text-xs text-[#818cf8] font-bold uppercase tracking-wider block">
                KEY CAPABILITIES &amp; IMPLEMENTATION DETAILS
              </span>
              <ul className="space-y-2.5">
                {project.features.map((feature) => (
                  <li
                    key={feature}
                    className="text-sm text-[#cbd5e1] flex items-start space-x-2.5"
                  >
                    <span className="text-[#ff003f] font-mono mt-0.5">/</span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div
            className={`${
              project.features.length > 0 ? "lg:col-span-5" : "lg:col-span-12"
            } bg-[#050508] border border-[#1a1c2e] p-6 telemetry-bracket space-y-4`}
          >
            <span className="font-mono text-xs text-[#9496a8] font-bold uppercase tracking-wider block">
              TECHNOLOGY STACK
            </span>
            <div className="flex flex-wrap gap-2">
              {project.techStack.map((tech) => (
                <span
                  key={tech}
                  className="px-3 py-1.5 bg-[#0a0b12] border border-[#1a1c2e] text-xs font-mono text-[#cbd5e1]"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Related Projects */}
        {relatedProjects.length > 0 && (
          <section className="pt-6 border-t border-[#1a1c2e] space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono text-xs text-[#818cf8] font-bold uppercase tracking-wider">
                  CONTINUE EXPLORING
                </span>
                <h2 className="text-xl font-bold text-[#f8fafc] mt-1">
                  Related Case Studies
                </h2>
              </div>
              <Link
                href="/#projects"
                className="font-mono text-xs text-[#9496a8] hover:text-white transition-colors"
              >
                ALL PROJECTS &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {relatedProjects.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/projects/${rel.slug}`}
                  className="group bg-[#050508] border border-[#1a1c2e] hover:border-[#6366f1] p-5 transition-colors flex flex-col justify-between telemetry-bracket"
                >
                  <div className="space-y-2">
                    <span className="font-mono text-[10px] text-[#ff003f] uppercase font-bold block">
                      {rel.category}
                    </span>
                    <h3 className="text-lg font-bold text-[#f8fafc] group-hover:text-white">
                      {rel.title}
                    </h3>
                    <p className="text-xs text-[#9496a8] line-clamp-2 leading-relaxed">
                      {rel.tagline}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#818cf8] mt-4 inline-block font-bold">
                    READ CASE STUDY &rarr;
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
