interface Row {
  name: string;
  envVar: string;
  connected: boolean;
}

const FRIENDLY: Record<string, string> = {
  GITHUB_TOKEN: "GITHUB",
  VERCEL_TOKEN: "VERCEL",
  GOOGLE_CLIENT_ID: "GOOGLE (GMAIL/CAL/DRIVE)",
};

export default function ConnectionsPanel({ rows }: { rows: Row[] }) {
  return (
    <div>
      <p className="text-[11px] tracking-[0.2em] text-teal-500/60 mb-3">SYSTEM STATUS</p>
      <div className="flex flex-col gap-2 text-xs font-mono">
        <div className="flex justify-between">
          <span className="text-teal-300/80">CLAUDE</span>
          <span className="text-good">● ONLINE</span>
        </div>
        {rows.map((r) => (
          <div key={r.envVar} className="flex justify-between items-center gap-2">
            <span className="text-teal-300/80">{FRIENDLY[r.envVar] ?? r.name}</span>
            {r.envVar === "GOOGLE_CLIENT_ID" && r.connected ? (
              <a
                href="/api/auth/google"
                className="text-teal-700 hover:text-accent-bright underline decoration-dotted"
              >
                (connect account)
              </a>
            ) : (
              <span className={r.connected ? "text-good" : "text-teal-700"}>
                {r.connected ? "● CONNECTED" : "○ NOT CONNECTED"}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
