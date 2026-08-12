import Chat from "@/components/Chat";
import ConnectionsPanel from "@/components/ConnectionsPanel";
import { connectionStatus, TOOL_REGISTRY } from "@/lib/tools/registry";

// Decorative central emblem, styled after Stark-Industries-type HUD skins.
// Pure SVG, no external assets, colored via the existing cyan theme.
function HudEmblem() {
  return (
    <svg viewBox="0 0 240 240" className="w-40 h-40 md:w-52 md:h-52" aria-hidden="true">
      <circle cx="120" cy="120" r="110" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="1" className="text-accent" />
      <circle cx="120" cy="120" r="92" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="2 6" className="text-accent" />
      <circle cx="120" cy="120" r="70" fill="none" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.5" className="text-accent" />
      {Array.from({ length: 24 }).map((_, i) => {
        const angle = (i / 24) * 2 * Math.PI;
        const r1 = 110, r2 = i % 6 === 0 ? 100 : 106;
        return (
          <line
            key={i}
            x1={120 + r1 * Math.cos(angle)}
            y1={120 + r1 * Math.sin(angle)}
            x2={120 + r2 * Math.cos(angle)}
            y2={120 + r2 * Math.sin(angle)}
            stroke="currentColor"
            strokeOpacity={i % 6 === 0 ? 0.7 : 0.3}
            strokeWidth={i % 6 === 0 ? 1.5 : 1}
            className="text-accent"
          />
        );
      })}
      <circle cx="120" cy="120" r="46" fill="none" stroke="currentColor" strokeOpacity="0.8" strokeWidth="1" className="text-accent-bright" />
      <circle cx="120" cy="120" r="34" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeOpacity="0.9" strokeWidth="1.5" className="text-accent-bright" />
      <circle cx="120" cy="120" r="8" fill="currentColor" className="text-accent-bright" />
      <text x="120" y="150" textAnchor="middle" fontSize="8" letterSpacing="2" fill="currentColor" fillOpacity="0.6" className="text-accent font-mono">
        JARVIS
      </text>
    </svg>
  );
}

// Small circular gauge for a single live stat — value/max fills the ring.
function Gauge({ label, value, max }: { label: string; value: number; max: number }) {
  const r = 34;
  const circumference = 2 * Math.PI * r;
  const pct = Math.min(value / Math.max(max, 1), 1);
  return (
    <div className="flex flex-col items-center gap-2">
      <svg viewBox="0 0 84 84" className="w-16 h-16 md:w-20 md:h-20" aria-hidden="true">
        <circle cx="42" cy="42" r={r} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="4" className="text-accent" />
        <circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct)}
          transform="rotate(-90 42 42)"
          className="text-accent-bright"
        />
        <text x="42" y="47" textAnchor="middle" fontSize="18" fill="currentColor" className="text-accent-bright font-mono">
          {value}
        </text>
      </svg>
      <span className="text-[10px] tracking-[0.15em] text-teal-500/60">{label}</span>
    </div>
  );
}

export default function Home() {
  const rows = connectionStatus();
  const connectedCount = rows.filter((r) => r.connected).length + 1; // +1 for Claude, always online

  return (
    <main className="min-h-screen max-w-5xl mx-auto px-6 py-10 font-mono">
      {/* Hero / instrument panel */}
      <div className="flex items-center justify-center gap-10 md:gap-16 mb-8 flex-wrap">
        <Gauge label="TOOLS" value={TOOL_REGISTRY.length} max={TOOL_REGISTRY.length} />
        <div className="flex flex-col items-center text-accent">
          <HudEmblem />
          <p className="text-xs text-teal-500/70 mt-2 tracking-[0.3em]">PERSONAL AI OPERATING SYSTEM</p>
        </div>
        <Gauge label="LINKS" value={connectedCount} max={rows.length + 1} />
      </div>

      <div className="flex items-center justify-between mb-6 pb-4 border-b border-line">
        <div>
          <h1 className="text-lg tracking-[0.3em] text-accent-bright">JARVIS</h1>
          <p className="text-xs text-teal-500/70 mt-1 tracking-wide">STATUS: ONLINE</p>
        </div>
        <div className="text-right text-[11px] text-teal-500/60 leading-relaxed">
          <div>STATUS: NOMINAL</div>
          <div suppressHydrationWarning>{new Date().toLocaleTimeString()}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 hud-corner border border-line rounded-md p-4 shadow-hud">
          <Chat />
        </div>
        <div className="hud-corner border border-line rounded-md p-4 shadow-hud">
          <ConnectionsPanel rows={rows} />
        </div>
      </div>
    </main>
  );
}
