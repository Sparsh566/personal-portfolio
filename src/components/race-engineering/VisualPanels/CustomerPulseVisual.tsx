export function CustomerPulseVisual() {
  return (
    <div className="bg-[#050508] border border-[#1a1c2e] p-4 text-xs font-mono rounded-none">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#1a1c2e] text-[#9496a8]">
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-[#6366f1] shadow-[0_0_6px_rgba(99,102,241,0.8)]" />
          <span className="text-[#f8fafc] font-semibold">COMPLAINT TRIAGE PIPELINE</span>
        </div>
        <span className="text-[#818cf8] font-bold">SAMPLE WORKFLOW</span>
      </div>

      {/* Main Command Center Stream */}
      <div className="py-4 space-y-3">
        {/* National Hackathon Badge */}
        <div className="p-2.5 bg-[#6366f1]/10 border border-[#6366f1]/40 flex items-center justify-between">
          <span className="text-[11px] font-bold text-[#818cf8]">
            TOP 30 FINALIST // NATIONAL HACKATHON
          </span>
          <span className="text-[10px] text-[#f8fafc]">
            UNION BANK OF INDIA IDEA 2.0
          </span>
        </div>

        {/* Complaint Intake Card */}
        <div className="p-3 bg-[#0f101a] border border-[#1a1c2e]">
          <div className="flex justify-between items-start text-[11px]">
            <div>
              <span className="text-[#9496a8] block text-[10px]">MULTI-SOURCE INTAKE</span>
              <span className="font-semibold text-[#f8fafc]">S3 + Athena, Email & Web Channels</span>
            </div>
            <span className="px-2 py-0.5 bg-[#ff003f]/10 text-[#ff003f] border border-[#ff003f]/30 font-bold text-[10px]">
              AUTO-TRIAGE
            </span>
          </div>

          {/* RAG Vector Precedent Match */}
          <div className="mt-3 p-2 bg-[#0a0b12] border border-[#1a1c2e]">
            <span className="text-[10px] text-[#9496a8] uppercase block">
              AMAZON BEDROCK + PGVECTOR RAG
            </span>
            <div className="flex justify-between items-center text-[11px] text-[#f8fafc] mt-0.5">
              <span>Retrieves similar precedent complaints</span>
              <span className="text-[#10b981] font-bold">RESOLUTION DRAFT</span>
            </div>
            <p className="text-[10px] text-[#9496a8] mt-1 font-sans">
              Classifies department routing, surfaces historical context, and prepares analyst-ready export summaries.
            </p>
          </div>
        </div>

        {/* Architecture Grid */}
        <div className="grid grid-cols-3 gap-2 text-[10px]">
          <div className="p-2 bg-[#0f101a] border border-[#1a1c2e]">
            <span className="text-[#9496a8] block">INGESTION</span>
            <span className="text-[#10b981] font-semibold">S3 + ATHENA</span>
          </div>
          <div className="p-2 bg-[#0f101a] border border-[#1a1c2e]">
            <span className="text-[#9496a8] block">VECTOR STORE</span>
            <span className="text-[#f8fafc] font-semibold">PGVECTOR</span>
          </div>
          <div className="p-2 bg-[#0f101a] border border-[#1a1c2e]">
            <span className="text-[#9496a8] block">AI ENGINE</span>
            <span className="text-[#818cf8] font-semibold">BEDROCK RAG</span>
          </div>
        </div>
      </div>

      {/* Footer Status */}
      <div className="pt-2 border-t border-[#1a1c2e] flex justify-between text-[10px] text-[#9496a8]">
        <span>AMAZON BEDROCK + NEXT.JS + FASTAPI</span>
        <span className="text-[#818cf8]">ILLUSTRATIVE ARCHITECTURE VIEW</span>
      </div>
    </div>
  );
}
