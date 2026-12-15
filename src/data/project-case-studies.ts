import { ArchitectureDiagramData } from "@/types";

export interface ProjectCaseStudyEnrichment {
  problemStatement: string;
  solutionSummary: string;
  contribution: string;
  architectureDiagram: ArchitectureDiagramData;
}

export const PROJECT_CASE_STUDY_DEFAULTS: Record<string, ProjectCaseStudyEnrichment> = {
  nivaas: {
    problemStatement:
      "Traditional real-estate search relies on rigid dropdown filters that fail when users describe budget flexibility, commute trade-offs, or neighborhood preferences in natural language.",
    solutionSummary:
      "Designed an agentic FastAPI pipeline powered by Groq LLMs to translate conversational constraints into structured SQL queries, RapidFuzz locality normalization, real-time Tavily neighborhood enrichment, and deterministic Scikit-learn / Pandas multi-criteria ranking with EMI estimation.",
    contribution:
      "Architected the end-to-end backend inference orchestration, natural-language-to-SQL constraint extraction, locality fuzzy-matching pipeline, multi-turn session tracking, and scoring heuristics.",
    architectureDiagram: {
      nodes: [
        {
          id: "client",
          label: "User Query UI",
          layer: "client",
          tech: "Web Client",
          summary: "Captures natural-language property requirements and multi-turn conversational refinements.",
        },
        {
          id: "api",
          label: "FastAPI Orchestrator",
          layer: "api",
          tech: "FastAPI / Python",
          summary: "Coordinates intent parsing, conversation state, filter validation, and weighted property scoring.",
        },
        {
          id: "llm",
          label: "Intent Parser",
          layer: "ai",
          tech: "Groq LLM",
          summary: "Extracts structured price, BHK, amenity, and location constraints from unstructured prose.",
        },
        {
          id: "search",
          label: "Neighborhood Context",
          layer: "external",
          tech: "Tavily Search API",
          summary: "Fetches live neighborhood context such as nearby transit and locality highlights.",
        },
        {
          id: "ranker",
          label: "Fuzzy Match & Ranker",
          layer: "ai",
          tech: "RapidFuzz + Scikit-learn",
          summary: "Resolves locality spelling variants and computes ranked scores alongside EMI estimates.",
        },
        {
          id: "db",
          label: "Property Store",
          layer: "data",
          tech: "PostgreSQL",
          summary: "Stores normalized property listings and executes filtered SQL candidate queries.",
        },
      ],
      edges: [
        { from: "client", to: "api", label: "Natural-language prompt" },
        { from: "api", to: "llm", label: "Parse constraints" },
        { from: "api", to: "db", label: "Structured SQL query" },
        { from: "api", to: "search", label: "Locality intel" },
        { from: "db", to: "ranker", label: "Candidate rows" },
        { from: "ranker", to: "client", label: "Ranked listings + EMI" },
      ],
    },
  },
  taskflow: {
    problemStatement:
      "Engineering status updates often rely on self-reported checkboxes or rubber-stamped pull requests without verifying whether actual code diffs satisfy ticket acceptance criteria.",
    solutionSummary:
      "Built an automated engineering verification system that extracts Git commit diffs, parses individual code hunks, and evaluates implementation changes directly against structured issue acceptance criteria with persistent audit logs.",
    contribution:
      "Engineered the Git CLI diff ingestion and hunk parser, FastAPI asynchronous verification pipeline, SQLAlchemy relational audit models, and React verification dashboard.",
    architectureDiagram: {
      nodes: [
        {
          id: "ui",
          label: "Verification Console",
          layer: "client",
          tech: "React",
          summary: "Displays pull request progress scores, diff breakdowns, and acceptance criteria checks.",
        },
        {
          id: "git",
          label: "Git Diff Extractor",
          layer: "external",
          tech: "Git CLI",
          summary: "Reads commit ranges and extracts file-level diff hunks for semantic inspection.",
        },
        {
          id: "backend",
          label: "Verification API",
          layer: "api",
          tech: "FastAPI / Python",
          summary: "Manages asynchronous verification queues and validates code changes against issue specs.",
        },
        {
          id: "evaluator",
          label: "Criteria Evaluation Pipeline",
          layer: "ai",
          tech: "Hunk Analysis",
          summary: "Maps parsed diff hunks to acceptance criteria to detect gaps or unverified claims.",
        },
        {
          id: "orm",
          label: "Audit Persistence",
          layer: "data",
          tech: "SQLAlchemy + PostgreSQL",
          summary: "Stores task specifications, commit audit trails, and verification states.",
        },
      ],
      edges: [
        { from: "git", to: "backend", label: "Commit diff hunks" },
        { from: "ui", to: "backend", label: "Submit ticket / review" },
        { from: "backend", to: "evaluator", label: "Hunks + criteria" },
        { from: "evaluator", to: "orm", label: "Persist audit result" },
        { from: "orm", to: "ui", label: "Verification report" },
      ],
    },
  },
  customerpulse: {
    problemStatement:
      "Large financial institutions receive high-volume customer complaints scattered across emails, web portals, and data lakes, slowing department routing and resolution drafting.",
    solutionSummary:
      "Built an enterprise complaint intelligence pipeline ingesting records from Amazon S3 via Athena, email, and web forms into PostgreSQL + pgvector, combined with Amazon Bedrock RAG retrieval over precedent resolutions.",
    contribution:
      "Built the data ingestion layer importing records from Amazon S3 via Athena into PostgreSQL, integrated email and web intake feeds into the triage workflow, and contributed to the pgvector RAG resolution flow (Top 30 National Finalist, Union Bank of India IDEA 2.0).",
    architectureDiagram: {
      nodes: [
        {
          id: "intake",
          label: "Intake Channels",
          layer: "client",
          tech: "Next.js + Email",
          summary: "Collects structured customer complaints from web portals and inbound email streams.",
        },
        {
          id: "lake",
          label: "Batch Data Ingestion",
          layer: "infra",
          tech: "Amazon S3 + Athena",
          summary: "Queries historical and bulk complaint datasets directly from S3 object storage.",
        },
        {
          id: "triage",
          label: "Triage & Classification API",
          layer: "api",
          tech: "FastAPI / Python",
          summary: "Normalizes complaints, classifies target departments, and orchestrates RAG lookups.",
        },
        {
          id: "rag",
          label: "Precedent RAG Engine",
          layer: "ai",
          tech: "Amazon Bedrock",
          summary: "Synthesizes resolution drafts grounded in retrieved precedent cases.",
        },
        {
          id: "vectors",
          label: "Complaint & Vector Store",
          layer: "data",
          tech: "PostgreSQL + pgvector",
          summary: "Indexes complaint embeddings and structured triage records for semantic similarity search.",
        },
      ],
      edges: [
        { from: "intake", to: "triage", label: "Live complaints" },
        { from: "lake", to: "vectors", label: "Historical S3 import" },
        { from: "triage", to: "vectors", label: "Similarity retrieval" },
        { from: "vectors", to: "rag", label: "Precedent context" },
        { from: "rag", to: "triage", label: "Drafted resolution" },
      ],
    },
  },
  "f1-telemetry": {
    problemStatement:
      "Understanding lap-time deltas across tyre compounds, fuel burn, and braking zones requires aligning high-frequency telemetry channels across laps and sessions.",
    solutionSummary:
      "Created a Python race telemetry pipeline powered by FastF1, NumPy, and Pandas to extract Grand Prix traces and model tyre degradation, fuel-load curves, and safety-car pit window trade-offs.",
    contribution:
      "Developed the FastF1 session extraction workflow, telemetry normalization scripts, strategy simulation logic, and visual trace charts.",
    architectureDiagram: {
      nodes: [
        {
          id: "fastf1",
          label: "Session Telemetry Feed",
          layer: "external",
          tech: "FastF1 API",
          summary: "Provides historical Grand Prix lap timing, speed, throttle, brake, and DRS streams.",
        },
        {
          id: "prep",
          label: "Signal Normalization",
          layer: "api",
          tech: "Python / Pandas",
          summary: "Aligns distance-indexed lap arrays and removes outlier in/out laps.",
        },
        {
          id: "model",
          label: "Degradation & Strategy Engine",
          layer: "ai",
          tech: "NumPy + Scikit-learn",
          summary: "Models compound thermal decay, fuel penalty deltas, and pit-stop crossover windows.",
        },
        {
          id: "viz",
          label: "Telemetry Trace Output",
          layer: "client",
          tech: "Matplotlib / Web UI",
          summary: "Renders interactive lap comparison traces and strategy curves.",
        },
      ],
      edges: [
        { from: "fastf1", to: "prep", label: "Raw session laps" },
        { from: "prep", to: "model", label: "Clean telemetry matrix" },
        { from: "model", to: "viz", label: "Stint & trace curves" },
      ],
    },
  },
  memorylens: {
    problemStatement:
      "Keyword filenames fail when trying to locate personal documents or photos remembered only by visual traits or fuzzy context such as 'last quarter budget sheet'.",
    solutionSummary:
      "Built a privacy-preserving local multimodal retrieval system indexing text and face/image embeddings inside FAISS without uploading personal files to external cloud APIs.",
    contribution:
      "Implemented the local background file indexer, FAISS vector search endpoints in FastAPI, computer vision face-matching integration, and React search interface.",
    architectureDiagram: {
      nodes: [
        {
          id: "react",
          label: "Search Interface",
          layer: "client",
          tech: "React",
          summary: "Accepts natural-language memory cues or reference images for visual matching.",
        },
        {
          id: "fastapi",
          label: "Retrieval API",
          layer: "api",
          tech: "FastAPI / Python",
          summary: "Routes text and image queries to embedding models and merges ranked matches.",
        },
        {
          id: "cv",
          label: "Embedding Pipeline",
          layer: "ai",
          tech: "Text + CV Embeddings",
          summary: "Encodes documents and faces locally into dense vector representations.",
        },
        {
          id: "faiss",
          label: "Local Vector Index",
          layer: "data",
          tech: "FAISS",
          summary: "Performs fast nearest-neighbor similarity lookup entirely on local disk/memory.",
        },
      ],
      edges: [
        { from: "react", to: "fastapi", label: "Text cue or reference photo" },
        { from: "fastapi", to: "cv", label: "Generate query vector" },
        { from: "cv", to: "faiss", label: "Nearest-neighbor lookup" },
        { from: "faiss", to: "react", label: "Matched files" },
      ],
    },
  },
  "gas-rover": {
    problemStatement:
      "Industrial chemical and gas leaks pose severe risks to human inspectors entering confined environments before leak boundaries are verified.",
    solutionSummary:
      "Engineered an autonomous ESP32 robotic rover integrating multi-channel gas and IR flame sensors with hardware motion interlock shutdown and isolated dual-voltage power rails (Indian Patent App. 202521125538 A).",
    contribution:
      "Co-invented the autonomous hazard-detection rover architecture, wrote the ESP32 Embedded C/C++ sensor polling and fail-safe shutdown firmware, and integrated dual-voltage circuit isolation.",
    architectureDiagram: {
      nodes: [
        {
          id: "sensors",
          label: "Gas & IR Flame Sensors",
          layer: "external",
          tech: "Analog ADC Array",
          summary: "Continuously samples combustible gas concentration and infrared flame signatures.",
        },
        {
          id: "mcu",
          label: "ESP32 Control Node",
          layer: "api",
          tech: "ESP32 / Embedded C++",
          summary: "Runs real-time threshold calibration and triggers hazard containment routines.",
        },
        {
          id: "power",
          label: "Isolated Dual-Voltage Rail",
          layer: "infra",
          tech: "Circuit Isolation",
          summary: "Separates noisy motor drive loads from sensitive analog sensing and MCU logic.",
        },
        {
          id: "actuators",
          label: "Drive & Safety Interlock",
          layer: "client",
          tech: "Motor + Alert Telemetry",
          summary: "Executes emergency motion cutoff and triggers acoustic/visual hazard alerts.",
        },
      ],
      edges: [
        { from: "sensors", to: "mcu", label: "Calibrated ADC readings" },
        { from: "power", to: "mcu", label: "Regulated clean rail" },
        { from: "mcu", to: "actuators", label: "Interlock & telemetry" },
      ],
    },
  },
  tenderblock: {
    problemStatement:
      "Conventional public tender portals are vulnerable to bid tampering, opaque evaluation trails, and post-award dispute over selection records.",
    solutionSummary:
      "Built a hybrid Web3 procurement system combining Cadence reverse-auction smart contracts and non-transferable NFT award certificates on Flow with IPFS document anchoring and an off-chain MySQL query indexer (Indian Patent App. 202621072831 A).",
    contribution:
      "Co-invented the tamper-proof procurement design, implemented Flow Cadence smart contracts and Node.js event indexer, and connected React wallet workflows.",
    architectureDiagram: {
      nodes: [
        {
          id: "portal",
          label: "Bidder & Authority UI",
          layer: "client",
          tech: "React + Wallet Auth",
          summary: "Authenticates participants via cryptographic wallets and displays indexed tenders.",
        },
        {
          id: "flow",
          label: "Reverse Auction Contracts",
          layer: "ai",
          tech: "Flow / Cadence",
          summary: "Enforces on-chain bid rules and mints non-transferable award proof NFTs.",
        },
        {
          id: "ipfs",
          label: "Document Anchoring",
          layer: "infra",
          tech: "IPFS",
          summary: "Stores immutable content-addressed tender specifications and bid attachments.",
        },
        {
          id: "indexer",
          label: "Event Indexer & API",
          layer: "api",
          tech: "Node.js",
          summary: "Listens to blockchain events and syncs searchable procurement state off-chain.",
        },
        {
          id: "mysql",
          label: "Relational Read Store",
          layer: "data",
          tech: "MySQL",
          summary: "Serves fast web queries across active tenders and historical award records.",
        },
      ],
      edges: [
        { from: "portal", to: "flow", label: "Signed bids" },
        { from: "portal", to: "ipfs", label: "Upload tender PDF" },
        { from: "flow", to: "indexer", label: "Contract events" },
        { from: "indexer", to: "mysql", label: "Sync indexed state" },
        { from: "mysql", to: "portal", label: "Fast read queries" },
      ],
    },
  },
  "retail-analytics": {
    problemStatement:
      "Physical retail aisles lack granular footfall and zone dwell-time analytics without requiring expensive proprietary camera hardware.",
    solutionSummary:
      "Built an edge-capable vision pipeline using YOLOv8 detection and SORT/DeepSORT multi-object tracking to compute zone occupancy, boundary crossings, and dwell-time analytics with a synthetic camera fallback simulator.",
    contribution:
      "Implemented detection-to-tracker integration, zone boundary geometry checks, dwell-time aggregation, and the Tkinter live monitoring console during the CodeAlpha AI internship.",
    architectureDiagram: {
      nodes: [
        {
          id: "cam",
          label: "Video / Simulator Feed",
          layer: "external",
          tech: "OpenCV Stream",
          summary: "Captures live webcam frames or falls back to recorded simulator footage.",
        },
        {
          id: "yolo",
          label: "Detector & Tracker",
          layer: "ai",
          tech: "YOLOv8 + DeepSORT",
          summary: "Assigns persistent IDs across frames to track trajectories accurately.",
        },
        {
          id: "analytics",
          label: "Zone & Dwell Engine",
          layer: "api",
          tech: "Python Analytics",
          summary: "Computes boundary crossings, occupancy counts, and per-zone dwell duration.",
        },
        {
          id: "console",
          label: "Desktop Monitor & Logs",
          layer: "client",
          tech: "Tkinter + Exports",
          summary: "Displays real-time overlays and exports structured session CSV metrics.",
        },
      ],
      edges: [
        { from: "cam", to: "yolo", label: "Video frames" },
        { from: "yolo", to: "analytics", label: "Tracked ID trajectories" },
        { from: "analytics", to: "console", label: "Footfall & dwell metrics" },
      ],
    },
  },
  linguify: {
    problemStatement:
      "Quick multilingual workflows often require switching between separate tools for language detection, translation, audio pronunciation, and file batching.",
    solutionSummary:
      "Built a unified Streamlit application supporting 90+ languages with automatic language detection, gTTS audio synthesis, .txt file ingestion, and rollback translation history.",
    contribution:
      "Created the full Streamlit interface, translation and speech synthesis wrappers, text file parser, and session history rollback log.",
    architectureDiagram: {
      nodes: [
        {
          id: "ui",
          label: "Streamlit Workspace",
          layer: "client",
          tech: "Streamlit",
          summary: "Handles text input, .txt uploads, target language choice, and audio playback.",
        },
        {
          id: "proc",
          label: "Detection & Translation Core",
          layer: "api",
          tech: "Python + Translation API",
          summary: "Detects source language across 90+ locales and performs translation.",
        },
        {
          id: "tts",
          label: "Speech Renderer",
          layer: "external",
          tech: "gTTS",
          summary: "Synthesizes spoken pronunciation audio for translated text.",
        },
      ],
      edges: [
        { from: "ui", to: "proc", label: "Raw text or .txt file" },
        { from: "proc", to: "tts", label: "Translated output" },
        { from: "tts", to: "ui", label: "Audio stream + history" },
      ],
    },
  },
  codehunt: {
    problemStatement:
      "Maritime decision training benefits from strict deterministic safety checks paired with adaptive explanations when trainees violate operational rules.",
    solutionSummary:
      "Developed an interactive maritime decision simulator combining deterministic navigation safety rule checks with AI-assisted contextual debriefing and hint generation.",
    contribution:
      "Built the branching scenario engine, safety protocol rule evaluator, REST API integration, and trainee debrief reporting.",
    architectureDiagram: {
      nodes: [
        {
          id: "sim",
          label: "Scenario Interface",
          layer: "client",
          tech: "Web UI",
          summary: "Presents branching maritime scenarios and receives trainee navigation choices.",
        },
        {
          id: "rules",
          label: "Safety Rule Engine",
          layer: "api",
          tech: "Python Logic",
          summary: "Evaluates decisions against deterministic maritime operational boundaries.",
        },
        {
          id: "debrief",
          label: "AI Debrief Assistant",
          layer: "ai",
          tech: "REST AI Layer",
          summary: "Generates contextual explanations and feedback tailored to trainee mistakes.",
        },
      ],
      edges: [
        { from: "sim", to: "rules", label: "Trainee decision" },
        { from: "rules", to: "debrief", label: "Safety validation state" },
        { from: "debrief", to: "sim", label: "Hints & debrief report" },
      ],
    },
  },
  "iot-firewall": {
    problemStatement:
      "Resource-constrained local IoT networks often lack lightweight packet inspection and anomaly alerting at the edge.",
    solutionSummary:
      "Engineered an ESP32 embedded network monitor inspecting TCP/IP traffic payloads, enforcing rate limits against traffic spikes, and streaming logs over WebSockets to a web console.",
    contribution:
      "Wrote the Embedded C/C++ packet inspection and rate-limiting routines on ESP32 and built the live WebSocket event streaming console.",
    architectureDiagram: {
      nodes: [
        {
          id: "net",
          label: "Local TCP/IP Traffic",
          layer: "external",
          tech: "Network Interface",
          summary: "Inbound/outbound edge packets routed across the monitored local segment.",
        },
        {
          id: "esp",
          label: "ESP32 Firewall Node",
          layer: "api",
          tech: "Embedded C++",
          summary: "Inspects headers, detects anomalous burst rates, and applies filtering rules.",
        },
        {
          id: "ws",
          label: "Web Monitoring Console",
          layer: "client",
          tech: "WebSockets UI",
          summary: "Displays real-time security telemetry and anomaly alerts for review.",
        },
      ],
      edges: [
        { from: "net", to: "esp", label: "Packet stream" },
        { from: "esp", to: "ws", label: "Filtered event alerts" },
      ],
    },
  },
  "ai-resume-builder": {
    problemStatement:
      "Early-career engineers frequently submit resumes with inconsistent formatting and weak bullet phrasing that obscure technical impact.",
    solutionSummary:
      "Created an interactive web resume builder with ATS-friendly section templates and automated skill/bullet phrasing recommendations matched to target roles.",
    contribution:
      "Built the multi-section frontend form state, formatting validation rules, and REST API recommendation endpoint.",
    architectureDiagram: {
      nodes: [
        {
          id: "editor",
          label: "Interactive Resume UI",
          layer: "client",
          tech: "HTML / CSS / JS",
          summary: "Structured section editor with live preview and ATS layout presets.",
        },
        {
          id: "advisor",
          label: "Recommendation API",
          layer: "api",
          tech: "Python REST",
          summary: "Analyzes target role inputs to suggest skill keywords and bullet refinements.",
        },
      ],
      edges: [
        { from: "editor", to: "advisor", label: "Candidate bullets + role" },
        { from: "advisor", to: "editor", label: "Phrasing suggestions" },
      ],
    },
  },
};
