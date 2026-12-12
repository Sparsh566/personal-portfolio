export function NivaasVisual() {
  return (
    <div className="bg-[#050508] border border-[#1a1c2e] p-4 text-xs font-mono rounded-none">
      {/* Top Architecture Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#1a1c2e] text-[#9496a8]">
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-[#10b981]" />
          <span className="text-[#f8fafc] font-semibold">AGENT REASONING PIPELINE</span>
        </div>
        <span>SAMPLE QUERY WALKTHROUGH</span>
      </div>

      {/* Interactive Step Decomposition */}
      <div className="py-4 space-y-3">
        {/* Step 1: Query Extraction */}
        <div className="p-2.5 bg-[#0f101a] border-l-2 border-[#ff003f]">
          <div className="flex justify-between text-[11px] text-[#9496a8]">
            <span className="text-[#ff003f] font-bold">STAGE 01: INTENT EXTRACTION</span>
            <span>GROQ LLM</span>
          </div>
          <div className="text-[11px] text-[#f8fafc] mt-1">
            Query: &quot;3BHK near IT park under 85L&quot; &rarr; Structured SQL + Vector Filters
          </div>
        </div>

        {/* Step 2: Scoring & Search */}
        <div className="p-2.5 bg-[#0f101a] border-l-2 border-[#6366f1]">
          <div className="flex justify-between text-[11px] text-[#9496a8]">
            <span className="text-[#818cf8] font-bold">STAGE 02: SCORING & RETRIEVAL</span>
            <span>RAPIDFUZZ + SCIKIT-LEARN</span>
          </div>
          <div className="text-[11px] text-[#9496a8] mt-1">
            Fuzzy locality resolution combined with weighted multi-criteria property scoring.
          </div>
        </div>

        {/* Step 3: Ranked Output Preview */}
        <div className="p-3 bg-[#0a0b12] border border-[#2b2e4a]">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-sm font-bold text-[#f8fafc]">Ranked Property Output</span>
              <span className="text-[10px] text-[#9496a8] block">Locality Match + Neighborhood Web Intel</span>
            </div>
            <span className="text-xs font-bold text-[#10b981] bg-[#10b981]/10 px-2 py-0.5 border border-[#10b981]/30">
              RANK #01
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-3 pt-2 border-t border-[#1a1c2e] text-[10px]">
            <div>
              <span className="text-[#9496a8] block">FILTERING</span>
              <span className="text-[#f8fafc] font-semibold">SQL + VECTOR</span>
            </div>
            <div>
              <span className="text-[#9496a8] block">FINANCE</span>
              <span className="text-[#f8fafc] font-semibold">EMI ESTIMATOR</span>
            </div>
            <div>
              <span className="text-[#9496a8] block">CONTEXT</span>
              <span className="text-[#f8fafc] font-semibold">TAVILY SEARCH</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Status */}
      <div className="pt-2 border-t border-[#1a1c2e] flex justify-between text-[10px] text-[#9496a8]">
        <span>POSTGRESQL + FASTAPI</span>
        <span className="text-[#818cf8]">ILLUSTRATIVE ARCHITECTURE VIEW</span>
      </div>
    </div>
  );
}
