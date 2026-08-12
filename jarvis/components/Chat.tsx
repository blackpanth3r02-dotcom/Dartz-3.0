"use client";

import { useRef, useState } from "react";
import QuickActions from "./QuickActions";

type Role = "user" | "assistant";
interface Msg {
  role: Role;
  content: string;
}
interface PendingConfirmation {
  toolUseId: string;
  toolName: string;
  action: string;
  whatWillHappen: string;
  accountAffected: string;
  risk: string;
}

export default function Chat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  const [trace, setTrace] = useState<string[]>([]);
  const listRef = useRef<HTMLDivElement>(null);

  async function send(confirmedToolCallId?: string) {
    setBusy(true);
    setPending(null);
    const nextMessages = confirmedToolCallId ? messages : [...messages, { role: "user" as Role, content: input }];
    if (!confirmedToolCallId) setMessages(nextMessages);
    setInput("");

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: nextMessages, confirmedToolCallId }),
    });

    const reader = res.body?.getReader();
    if (!reader) {
      setBusy(false);
      return;
    }
    const decoder = new TextDecoder();
    let buffer = "";
    let assistantText = "";

    setMessages((m) => [...m, { role: "assistant", content: "" }]);

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.trim()) continue;
        const event = JSON.parse(line);
        if (event.type === "text") {
          assistantText += event.data;
          setMessages((m) => {
            const copy = [...m];
            copy[copy.length - 1] = { role: "assistant", content: assistantText };
            return copy;
          });
        } else if (event.type === "tool_call") {
          setTrace((t) => [...t, `Calling ${event.data.name}...`]);
        } else if (event.type === "tool_result") {
          setTrace((t) => [...t, `${event.data.name} → ${event.data.result.ok ? "done" : "failed"}`]);
        } else if (event.type === "needs_confirmation") {
          setPending(event.data);
        } else if (event.type === "error") {
          setTrace((t) => [...t, `Error: ${event.data.message}`]);
        }
      }
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-4">
      {messages.length === 0 && (
        <QuickActions
          onPick={(prompt) => {
            setInput(prompt);
          }}
        />
      )}
      <div ref={listRef} className="flex flex-col gap-3 max-h-[420px] overflow-y-auto pr-1">
        {messages.length === 0 && (
          <p className="text-xs text-teal-500/60 tracking-wide">
            &gt; GOOD AFTERNOON. HOW CAN I HELP?
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`text-sm rounded px-4 py-3 max-w-[85%] border ${
              m.role === "user"
                ? "self-end bg-accent/10 border-accent/40 text-teal-50"
                : "self-start bg-base-900 border-line text-teal-100/90"
            }`}
          >
            {m.content || (busy && i === messages.length - 1 ? "…" : "")}
          </div>
        ))}
      </div>

      {trace.length > 0 && (
        <div className="text-[11px] font-mono text-teal-500/70 border border-line rounded px-3 py-2 bg-base-900">
          {trace.slice(-5).map((t, i) => (
            <div key={i}>&gt; {t}</div>
          ))}
        </div>
      )}

      {pending && (
        <div className="border border-warn/40 bg-warn/10 rounded p-4 text-sm space-y-2">
          <p className="font-medium text-warn tracking-wide">CONFIRMATION NEEDED: {pending.action}</p>
          <p className="text-teal-100/80">{pending.whatWillHappen}</p>
          <p className="text-teal-500/60 text-xs">
            ACCOUNT: {pending.accountAffected} · RISK: {pending.risk}
          </p>
          <div className="flex gap-2 pt-1">
            <button
              className="px-3 py-1.5 rounded bg-accent text-base-950 text-xs font-medium"
              onClick={() => send(pending.toolUseId)}
              disabled={busy}
            >
              APPROVE
            </button>
            <button
              className="px-3 py-1.5 rounded border border-line text-xs text-teal-300"
              onClick={() => setPending(null)}
            >
              CANCEL
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 bg-base-900 border border-accent/40 rounded px-3 py-2.5 shadow-glow">
        <span className="text-accent-bright text-sm">&gt;</span>
        <input
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-teal-700 text-teal-50"
          placeholder="ask jarvis anything..."
          value={input}
          disabled={busy}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && input.trim() && !busy && send()}
        />
        <button
          className="text-xs px-3 py-1.5 rounded bg-accent text-base-950 font-medium disabled:opacity-30"
          disabled={busy || !input.trim()}
          onClick={() => send()}
        >
          SEND
        </button>
      </div>
    </div>
  );
}
