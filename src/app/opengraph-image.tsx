import { ImageResponse } from "next/og";

export const alt = "Sparsh Goswami - AI, Software and Systems Engineering";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#000000",
          backgroundImage:
            "radial-gradient(circle at 85% 35%, rgba(99, 102, 241, 0.28), transparent 50%), radial-gradient(circle at 20% 75%, rgba(255, 34, 56, 0.2), transparent 45%)",
          border: "2px solid #1a1c2e",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Metadata Strip */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid #1a1c2e",
            paddingBottom: "20px",
            fontSize: 20,
            fontFamily: "monospace",
            color: "#818cf8",
          }}
        >
          <span>SG // ENGINEERING PORTFOLIO</span>
          <span style={{ color: "#9496a8" }}>NAGPUR, INDIA</span>
        </div>

        {/* Main Identity */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: 88,
              fontWeight: 900,
              lineHeight: 0.92,
              letterSpacing: -3,
              color: "#ff2238",
              textTransform: "uppercase",
            }}
          >
            SPARSH GOSWAMI
          </div>
          <div
            style={{
              fontSize: 28,
              fontWeight: 700,
              fontFamily: "monospace",
              color: "#818cf8",
              letterSpacing: 3,
            }}
          >
            AI // SOFTWARE // SYSTEMS ENGINEERING
          </div>
          <div
            style={{
              fontSize: 24,
              color: "#cbd5e1",
              maxWidth: "820px",
              lineHeight: 1.4,
            }}
          >
            Building intelligent software, agentic AI systems, full-stack
            architectures, and applied machine learning pipelines.
          </div>
        </div>

        {/* Bottom Credentials Strip */}
        <div
          style={{
            display: "flex",
            gap: "24px",
            borderTop: "1px solid #1a1c2e",
            paddingTop: "24px",
            fontFamily: "monospace",
            fontSize: 18,
            color: "#9496a8",
          }}
        >
          <span style={{ color: "#ff2238", fontWeight: 700 }}>02 PUBLISHED PATENTS</span>
          <span>|</span>
          <span style={{ color: "#f8fafc" }}>TOP 30 NATIONAL HACKATHON FINALIST</span>
          <span>|</span>
          <span style={{ color: "#10b981" }}>B.TECH CSE (AI &amp; ML)</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
