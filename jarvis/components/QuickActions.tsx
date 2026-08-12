const ACTIONS = [
  { label: "Analyze market", prompt: "Analyze the current state of the market." },
  { label: "Build website", prompt: "I want to build a website for a business." },
  { label: "Check email", prompt: "Check my emails and tell me which matter." },
  { label: "Research", prompt: "Research a company for me." },
];

export default function QuickActions({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {ACTIONS.map((a) => (
        <button
          key={a.label}
          onClick={() => onPick(a.prompt)}
          className="text-left text-[11px] tracking-wide uppercase px-3 py-3 rounded bg-base-900 border border-line text-teal-300/80 hover:border-accent hover:text-accent-bright transition-colors"
        >
          {a.label}
        </button>
      ))}
    </div>
  );
}
