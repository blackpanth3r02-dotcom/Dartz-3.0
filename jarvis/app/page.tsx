import Chat from "@/components/Chat";
import ConnectionsPanel from "@/components/ConnectionsPanel";
import { connectionStatus } from "@/lib/tools/registry";

export default function Home() {
  const rows = connectionStatus();

  return (
    <main className="min-h-screen max-w-4xl mx-auto px-6 py-10 font-mono">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-line">
        <div>
          <h1 className="text-lg tracking-[0.3em] text-accent-bright">JARVIS</h1>
          <p className="text-xs text-teal-500/70 mt-1 tracking-wide">
            PERSONAL AI OPERATING SYSTEM // ONLINE
          </p>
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
