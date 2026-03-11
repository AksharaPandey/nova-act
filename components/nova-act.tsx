"use client";

import { useState, useEffect, useRef, useCallback, CSSProperties } from "react";

// ── Icons ──────────────────────────────────────────────────────────────────────
const icons = {
  search:  "M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z",
  bolt:    "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
  check:   "M20 6L9 17l-5-5",
  user:    ["M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2","M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"],
  clock:   ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z","M12 6v6l4 2"],
  chart:   ["M18 20V10","M12 20V4","M6 20v-6"],
  leaf:    "M17 8C8 10 5.9 16.17 3.82 22c3.33-1 8.23-2.16 10.52-6.33C15.27 12.52 13.5 8 17 8z",
  globe:   ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z","M2 12h20","M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"],
  cpu:     ["M9 3H5a2 2 0 0 0-2 2v4m6-6h6m-6 0v18m6-18h4a2 2 0 0 1 2 2v4m-6-6v18m6-12H3m18 0v6a2 2 0 0 1-2 2h-4m6-8H3m0 8v-6m0 6a2 2 0 0 0 2 2h4","M9 9h6v6H9z"],
  arrow:   "M5 12h14M12 5l7 7-7 7",
  x:       "M18 6L6 18M6 6l12 12",
  play:    "M5 3l14 9-14 9V3z",
  sparkle: ["M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z","M19 15l.75 2.25L22 18l-2.25.75L19 21l-.75-2.25L16 18l2.25-.75L19 15z","M5 6l.75 2.25L8 9l-2.25.75L5 12l-.75-2.25L2 9l2.25-.75L5 6z"],
  shield:  "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  send:    "M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z",
  mic:     "M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8",
  micOff:  "M1 1l22 22M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23M12 19v4M8 23h8",
  tool:    ["M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"],
  memory:  ["M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z","M8 10h8M8 14h4"],
  zap:     "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
} as const;

type IconKey = keyof typeof icons;
type FieldKey = "name" | "plate" | "address" | "email";

// ── Types ──────────────────────────────────────────────────────────────────────
interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  toolCall?: { name: string; input: string };
  toolResult?: string;
  isVoice?: boolean;
}

interface FieldValues { name: string; plate: string; address: string; email: string }
interface SequenceStep {
  delay: number;
  cursor: { x: number; y: number } | null;
  field: { key: FieldKey; val: string } | null;
  submit?: boolean;
}

// ── Tool display names ─────────────────────────────────────────────────────────
const TOOL_LABELS: Record<string, { label: string; icon: IconKey; color: string }> = {
  renew_permit:        { label: "Renewing Permit",       icon: "shield",  color: "#FF9900" },
  check_benefits:      { label: "Checking Benefits",     icon: "user",    color: "#818cf8" },
  schedule_appointment:{ label: "Scheduling Appointment",icon: "clock",   color: "#22c55e" },
  file_tax_return:     { label: "Filing Tax Return",     icon: "chart",   color: "#f43f5e" },
};

// ── SVG Icon ───────────────────────────────────────────────────────────────────
function Icon({ d, size = 16, strokeWidth = 2, className = "" }: { d: string | readonly string[]; size?: number; strokeWidth?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: "inline" }}>
      {Array.isArray(d) ? d.map((p, i) => <path key={i} d={String(p)} />) : <path d={String(d)} />}
    </svg>
  );
}

// ── Pulse Ring ─────────────────────────────────────────────────────────────────
function PulseRing({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div style={{ position: "absolute", inset: 0, borderRadius: 16, pointerEvents: "none", zIndex: 10 }}>
      {[{ inset: -4, radius: 20, delay: "0s", opacity: 0.8 },
        { inset: -12, radius: 28, delay: "0.4s", opacity: 0.4 },
        { inset: -20, radius: 36, delay: "0.8s", opacity: 0.2 }].map((r, i) => (
        <div key={i} style={{ position: "absolute", inset: r.inset, borderRadius: r.radius, border: "2px solid #FF9900", opacity: r.opacity, animation: `pulseRing 1.5s ease-out ${r.delay} infinite` }} />
      ))}
    </div>
  );
}

// ── AI Cursor ─────────────────────────────────────────────────────────────────
function AICursor({ x, y, visible }: { x: number; y: number; visible: boolean }) {
  if (!visible) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 20, height: 20, pointerEvents: "none", zIndex: 50, transition: "all 0.6s cubic-bezier(0.25,0.46,0.45,0.94)" }}>
      <div style={{ width: 16, height: 16, borderRadius: "50%", background: "rgba(255,153,0,0.9)", boxShadow: "0 0 12px #FF9900, 0 0 24px rgba(255,153,0,0.5)", animation: "cursorPulse 1s ease-in-out infinite" }} />
    </div>
  );
}

// ── Voice Button ──────────────────────────────────────────────────────────────
function VoiceButton({ onTranscript, disabled }: { onTranscript: (text: string) => void; disabled: boolean }) {
  const [listening, setListening]   = useState(false);
  const [supported, setSupported]   = useState(false);
  const recognitionRef              = useRef<unknown>(null);

  useEffect(() => {
    const hasSR = "webkitSpeechRecognition" in window || "SpeechRecognition" in window;
    setSupported(hasSR);
  }, []);

  function toggleVoice() {
    if (!supported) return;

    if (listening) {
      (recognitionRef.current as { stop: () => void } | null)?.stop();
      setListening(false);
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous    = false;
    recognition.interimResults = false;
    recognition.lang          = "en-US";

    recognition.onresult = (e: { results: { transcript: string }[][] }) => {
      const transcript = e.results[0][0].transcript;
      onTranscript(transcript);
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend   = () => setListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }

  if (!supported) return null;

  return (
    <button
      onClick={toggleVoice}
      disabled={disabled}
      title={listening ? "Stop listening" : "Speak your request"}
      style={{
        width: 36, height: 36, borderRadius: 10, border: "none",
        background: listening
          ? "linear-gradient(135deg,#ef4444,#dc2626)"
          : "rgba(255,153,0,0.1)",
        color: listening ? "white" : "#FF9900",
        cursor: disabled ? "not-allowed" : "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
        transition: "all 0.2s", flexShrink: 0,
        boxShadow: listening ? "0 0 20px rgba(239,68,68,0.5)" : "none",
        animation: listening ? "glowPulse 1s infinite" : "none",
      }}
    >
      <Icon d={listening ? icons.micOff : icons.mic} size={15} />
    </button>
  );
}

// ── Tool Call Card ─────────────────────────────────────────────────────────────
function ToolCallCard({ toolName, toolInput, toolResult }: { toolName: string; toolInput: string; toolResult?: string }) {
  const [expanded, setExpanded] = useState(false);
  const meta = TOOL_LABELS[toolName] ?? { label: toolName, icon: "tool" as IconKey, color: "#FF9900" };

  let parsedResult: Record<string, unknown> | null = null;
  try { parsedResult = toolResult ? JSON.parse(toolResult) : null; } catch { /* ignore */ }

  return (
    <div style={{
      margin: "8px 0", borderRadius: 10,
      border: `1px solid ${meta.color}30`,
      background: `${meta.color}08`,
      overflow: "hidden",
    }}>
      {/* Header */}
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          display: "flex", alignItems: "center", gap: 8, padding: "9px 12px",
          cursor: "pointer",
        }}
      >
        <div style={{ color: meta.color }}>
          <Icon d={icons[meta.icon as IconKey]} size={13} />
        </div>
        <span style={{ fontSize: 11, fontWeight: 700, color: meta.color, fontFamily: "'JetBrains Mono',monospace" }}>
          TOOL: {meta.label.toUpperCase()}
        </span>
        {parsedResult?.confirmation != null && (
          <span style={{ marginLeft: "auto", fontSize: 10, color: "#22c55e", fontFamily: "'JetBrains Mono',monospace" }}>
            ✓ {String(parsedResult.confirmation as string | number)}
          </span>
        )}
        {parsedResult?.eligible !== undefined && (
          <span style={{ marginLeft: "auto", fontSize: 10, color: "#22c55e" }}>
            ✓ Eligible
          </span>
        )}
        <span style={{ fontSize: 10, color: "#475569", marginLeft: parsedResult?.confirmation ? 8 : "auto" }}>
          {expanded ? "▲" : "▼"}
        </span>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div style={{ padding: "0 12px 12px", borderTop: `1px solid ${meta.color}20` }}>
          <div style={{ fontSize: 10, color: "#64748b", marginTop: 8, fontFamily: "'JetBrains Mono',monospace" }}>INPUT</div>
          <pre style={{ fontSize: 10, color: "#94a3b8", background: "rgba(0,0,0,0.3)", padding: "6px 8px", borderRadius: 6, marginTop: 4, overflowX: "auto" }}>
            {JSON.stringify(JSON.parse(toolInput || "{}"), null, 2)}
          </pre>
          {toolResult && (
            <>
              <div style={{ fontSize: 10, color: "#64748b", marginTop: 8, fontFamily: "'JetBrains Mono',monospace" }}>RESULT</div>
              <pre style={{ fontSize: 10, color: "#4ade80", background: "rgba(0,0,0,0.3)", padding: "6px 8px", borderRadius: 6, marginTop: 4, overflowX: "auto" }}>
                {JSON.stringify(parsedResult, null, 2)}
              </pre>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ── Memory Pill ────────────────────────────────────────────────────────────────
function MemoryPill({ memories }: { memories: string[] }) {
  if (!memories.length) return null;
  return (
    <div style={{
      padding: "10px 14px", borderRadius: 10, marginBottom: 10,
      background: "rgba(129,140,248,0.06)", border: "1px solid rgba(129,140,248,0.2)",
    }}>
      <div style={{ fontSize: 10, color: "#818cf8", fontFamily: "'JetBrains Mono',monospace", marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
        <Icon d={icons.memory} size={11} />
        AGENT MEMORY ({memories.length})
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
        {memories.map((m, i) => (
          <span key={i} style={{ fontSize: 10, padding: "2px 8px", borderRadius: 10, background: "rgba(129,140,248,0.1)", color: "#a5b4fc", border: "1px solid rgba(129,140,248,0.2)" }}>
            {m}
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Chat Panel ─────────────────────────────────────────────────────────────────
function ChatPanel({ onDemoTrigger }: { onDemoTrigger: () => void }) {
  const [messages, setMessages]   = useState<ChatMessage[]>([
    { role: "assistant", content: "Hi, I'm Nova! 👋 I can actually complete government tasks for you — not just chat about them.\n\nTry saying: \"Renew my vehicle permit\" or \"Check my benefits\" and I'll do it for real using your ID R0403901." },
  ]);
  const [input, setInput]         = useState("");
  const [streaming, setStreaming] = useState(false);
  const [memories, setMemories]   = useState<string[]>(["User ID: R0403901", "Name: Ryan Carter", "Location: Portland, OR"]);
  const bottomRef                 = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Extract memories from tool results
  function updateMemories(toolName: string, result: string) {
    try {
      const r = JSON.parse(result);
      const newMem: string[] = [];
      if (toolName === "renew_permit" && r.confirmation) newMem.push(`Permit: ${r.confirmation}`);
      if (toolName === "check_benefits" && r.benefits?.snap?.eligible) newMem.push("SNAP: Eligible");
      if (toolName === "check_benefits" && r.benefits?.healthcare?.plan) newMem.push(`Health: ${r.benefits.healthcare.plan}`);
      if (toolName === "schedule_appointment" && r.confirmation) newMem.push(`Appt: ${r.confirmation}`);
      if (toolName === "file_tax_return" && r.refund_estimate) newMem.push(`Refund est: ${r.refund_estimate}`);
      if (newMem.length) setMemories(prev => [...new Set([...prev, ...newMem])]);
    } catch { /* ignore */ }
  }

  const sendMessage = useCallback(async (text?: string) => {
    const userText = text ?? input.trim();
    if (!userText || streaming) return;

    // Detect demo trigger words
    if (/renew.*permit|permit.*renew/i.test(userText)) {
      setTimeout(onDemoTrigger, 800);
    }

    const userMsg: ChatMessage = { role: "user", content: userText, isVoice: !text };
    const history = [...messages, userMsg];
    setMessages(history);
    setInput("");
    setStreaming(true);

    // Append empty assistant bubble
    setMessages(prev => [...prev, { role: "assistant", content: "" }]);

    try {
      const bedrockMessages = history.map(m => ({
        role: m.role,
        content: [{ text: m.content }],
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: bedrockMessages }),
      });

      if (!res.ok || !res.body) throw new Error("Stream failed");

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer    = "";
      let done      = false;

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        buffer += decoder.decode(value, { stream: true });

        // Parse tool calls out of the stream
        const toolCallMatch  = buffer.match(/__TOOL_CALL__:(\w+):(.+?)\n/);
        const toolResultMatch = buffer.match(/__TOOL_RESULT__:(.+?)\n/);

        if (toolCallMatch) {
          const [fullMatch, tName, tInput] = toolCallMatch;
          buffer = buffer.replace(fullMatch, "");
          setMessages(prev => {
            const updated = [...prev];
            updated[updated.length - 1] = {
              ...updated[updated.length - 1],
              toolCall: { name: tName, input: tInput },
            };
            return updated;
          });
        }

        if (toolResultMatch) {
          const [fullMatch, tResult] = toolResultMatch;
          buffer = buffer.replace(fullMatch, "");
          setMessages(prev => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last.toolCall) updateMemories(last.toolCall.name, tResult);
            updated[updated.length - 1] = { ...last, toolResult: tResult };
            return updated;
          });
        }

        // Stream visible text (exclude internal markers)
        const visibleText = buffer
          .replace(/__TOOL_CALL__:.+?\n/g, "")
          .replace(/__TOOL_RESULT__:.+?\n/g, "");

        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            content: visibleText,
          };
          return updated;
        });
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = { role: "assistant", content: "Connection error. Check your AWS credentials in the API route." };
        return updated;
      });
    } finally {
      setStreaming(false);
    }
  }, [input, messages, streaming, onDemoTrigger]);

  const quickPrompts = [
    "🚗 Renew my vehicle permit",
    "💰 Check my benefit eligibility",
    "📅 Schedule a DMV appointment",
    "🧾 File my state tax return",
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", background: "rgba(15,23,42,0.6)", borderRadius: 16, border: "1px solid rgba(255,255,255,0.07)", overflow: "hidden" }}>
      {/* Header */}
      <div style={{ padding: "13px 16px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 8, background: "rgba(255,153,0,0.04)" }}>
        <div style={{ color: "#FF9900" }}><Icon d={icons.bolt} size={15} /></div>
        <span style={{ fontSize: 13, fontWeight: 700, color: "white" }}>Nova AI Agent</span>
        <div style={{
          marginLeft: "auto", padding: "2px 8px", borderRadius: 10, fontSize: 10,
          background: streaming ? "rgba(255,153,0,0.15)" : "rgba(34,197,94,0.15)",
          color: streaming ? "#FF9900" : "#22c55e",
          border: `1px solid ${streaming ? "rgba(255,153,0,0.3)" : "rgba(34,197,94,0.3)"}`,
          fontFamily: "'JetBrains Mono',monospace", display: "flex", alignItems: "center", gap: 4,
        }}>
          <div style={{ width: 5, height: 5, borderRadius: "50%", background: streaming ? "#FF9900" : "#22c55e", animation: streaming ? "cursorPulse 0.8s infinite" : "none" }} />
          {streaming ? "NOVA ACTING..." : "READY"}
        </div>
      </div>

      {/* Memory pills */}
      <div style={{ padding: "10px 12px 0" }}>
        <MemoryPill memories={memories} />
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "8px 12px" }}>
        {messages.map((msg, i) => (
          <div key={i} style={{ marginBottom: 12, display: "flex", flexDirection: msg.role === "user" ? "row-reverse" : "row", gap: 8, alignItems: "flex-start" }}>
            {/* Avatar */}
            <div style={{
              width: 26, height: 26, borderRadius: "50%", flexShrink: 0,
              background: msg.role === "user" ? "linear-gradient(135deg,#FF9900,#e68800)" : "rgba(255,255,255,0.08)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 10, fontWeight: 700, color: msg.role === "user" ? "white" : "#94a3b8",
              border: msg.role === "assistant" ? "1px solid rgba(255,255,255,0.1)" : "none",
              position: "relative",
            }}>
              {msg.role === "user" ? "RC" : "AI"}
              {msg.isVoice && (
                <div style={{ position: "absolute", top: -4, right: -4, width: 12, height: 12, borderRadius: "50%", background: "#ef4444", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Icon d={icons.mic} size={7} />
                </div>
              )}
            </div>

            {/* Bubble */}
            <div style={{ maxWidth: "80%" }}>
              <div style={{
                padding: "9px 12px",
                borderRadius: msg.role === "user" ? "14px 4px 14px 14px" : "4px 14px 14px 14px",
                background: msg.role === "user" ? "linear-gradient(135deg,rgba(255,153,0,0.2),rgba(230,136,0,0.15))" : "rgba(255,255,255,0.05)",
                border: `1px solid ${msg.role === "user" ? "rgba(255,153,0,0.25)" : "rgba(255,255,255,0.08)"}`,
                fontSize: 12, color: "#e2e8f0", lineHeight: 1.6, whiteSpace: "pre-wrap",
              }}>
                {msg.content}
                {streaming && i === messages.length - 1 && msg.role === "assistant" && (
                  <span style={{ animation: "cursorPulse 0.8s infinite", display: "inline-block", marginLeft: 2, color: "#FF9900" }}>▋</span>
                )}
              </div>

              {/* Tool call card */}
              {msg.toolCall && (
                <ToolCallCard toolName={msg.toolCall.name} toolInput={msg.toolCall.input} toolResult={msg.toolResult} />
              )}
            </div>
          </div>
        ))}

        {/* Quick prompts */}
        {messages.length <= 1 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
            {quickPrompts.map((p, i) => (
              <button key={i} onClick={() => sendMessage(p)} style={{
                padding: "8px 12px", borderRadius: 8, border: "1px solid rgba(255,153,0,0.2)",
                background: "rgba(255,153,0,0.05)", color: "#FF9900", fontSize: 11,
                cursor: "pointer", textAlign: "left", fontFamily: "inherit", transition: "all 0.2s",
              }}
                onMouseOver={e => (e.currentTarget.style.background = "rgba(255,153,0,0.1)")}
                onMouseOut={e => (e.currentTarget.style.background = "rgba(255,153,0,0.05)")}
              >
                {p}
              </button>
            ))}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input row */}
      <div style={{ padding: "10px 12px", borderTop: "1px solid rgba(255,255,255,0.06)", display: "flex", gap: 8, alignItems: "center" }}>
        <VoiceButton
          disabled={streaming}
          onTranscript={(text) => {
            setInput(text);
            setTimeout(() => sendMessage(text), 100);
          }}
        />
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
          placeholder="Type or speak a government task..."
          disabled={streaming}
          style={{
            flex: 1, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 10, padding: "9px 12px", fontSize: 12, color: "white",
            fontFamily: "inherit", outline: "none", opacity: streaming ? 0.6 : 1,
          }}
        />
        <button
          onClick={() => sendMessage()}
          disabled={!input.trim() || streaming}
          style={{
            width: 36, height: 36, borderRadius: 10, border: "none",
            background: input.trim() && !streaming ? "linear-gradient(135deg,#FF9900,#e68800)" : "rgba(255,255,255,0.05)",
            color: input.trim() && !streaming ? "white" : "#475569",
            cursor: input.trim() && !streaming ? "pointer" : "not-allowed",
            display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s", flexShrink: 0,
          }}
        >
          <Icon d={icons.send} size={14} />
        </button>
      </div>
    </div>
  );
}

// ── Mock Browser ───────────────────────────────────────────────────────────────
function MockBrowser({ demoStep, agentRunning }: { demoStep: number; agentRunning: boolean }) {
  const [cursorPos, setCursorPos]     = useState<{ x: number; y: number }>({ x: 200, y: 80 });
  const [fieldValues, setFieldValues] = useState<FieldValues>({ name: "", plate: "", address: "", email: "" });
  const [submitAnim, setSubmitAnim]   = useState(false);

  const formFields: Array<{ label: string; key: FieldKey; placeholder: string }> = [
    { label: "Full Legal Name",      key: "name",    placeholder: "Enter your full name"    },
    { label: "License Plate Number", key: "plate",   placeholder: "Enter plate number"      },
    { label: "Registered Address",   key: "address", placeholder: "Street, City, State"    },
    { label: "Email Address",        key: "email",   placeholder: "your@email.com"          },
  ];

  useEffect(() => {
    if (!agentRunning) return;
    const seq: SequenceStep[] = [
      { delay: 600,  cursor: { x: 120, y: 130 }, field: null },
      { delay: 1400, cursor: { x: 120, y: 168 }, field: { key: "name",    val: "R" } },
      { delay: 1700, cursor: null,                field: { key: "name",    val: "Ryan " } },
      { delay: 2000, cursor: null,                field: { key: "name",    val: "Ryan Carter" } },
      { delay: 2500, cursor: { x: 120, y: 220 }, field: null },
      { delay: 2900, cursor: null,                field: { key: "plate",   val: "6TRX" } },
      { delay: 3200, cursor: null,                field: { key: "plate",   val: "6TRX-4892" } },
      { delay: 3700, cursor: { x: 120, y: 272 }, field: null },
      { delay: 4100, cursor: null,                field: { key: "address", val: "147 Maple St, Portland OR" } },
      { delay: 4700, cursor: { x: 120, y: 324 }, field: null },
      { delay: 5100, cursor: null,                field: { key: "email",   val: "ryan.carter@email.com" } },
      { delay: 5800, cursor: { x: 180, y: 390 }, field: null },
      { delay: 6400, cursor: null,                field: null, submit: true },
    ];
    const timers = seq.map(s => setTimeout(() => {
      if (s.cursor) setCursorPos(s.cursor);
      const f = s.field;
      if (f) setFieldValues(prev => ({ ...prev, [f.key]: f.val }));
      if (s.submit) setSubmitAnim(true);
    }, s.delay));
    return () => timers.forEach(clearTimeout);
  }, [agentRunning]);

  useEffect(() => {
    if (!agentRunning) { setFieldValues({ name: "", plate: "", address: "", email: "" }); setCursorPos({ x: 200, y: 80 }); setSubmitAnim(false); }
  }, [agentRunning]);

  const inputStyle = (filled: boolean): CSSProperties => ({
    width: "100%", padding: "7px 10px", borderRadius: 6, fontSize: 12,
    border: `1px solid ${filled ? "rgba(255,153,0,0.5)" : "#e2e8f0"}`,
    background: filled ? "rgba(255,153,0,0.04)" : "#f8fafc",
    color: "#0f172a", outline: "none", fontFamily: "inherit", transition: "all 0.3s",
    boxShadow: filled ? "0 0 0 3px rgba(255,153,0,0.1)" : "none",
  });

  return (
    <div style={{ position: "relative" }}>
      <PulseRing active={agentRunning} />
      <div style={{ background: "#e2e8f0", borderRadius: "14px 14px 0 0", padding: "10px 14px", display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ display: "flex", gap: 6 }}>
          {["#ff5f56","#ffbd2e","#27c93f"].map((c, i) => <div key={i} style={{ width: 10, height: 10, borderRadius: "50%", background: c }} />)}
        </div>
        <div style={{ flex: 1, background: "white", borderRadius: 6, padding: "4px 10px", fontSize: 11, color: "#64748b", fontFamily: "'JetBrains Mono',monospace", display: "flex", alignItems: "center", gap: 6 }}>
          <Icon d={icons.shield} size={10} />dmv.oregon.gov/permit-renewal
        </div>
        {agentRunning && <div style={{ fontSize: 10, color: "#FF9900", fontFamily: "'JetBrains Mono',monospace", padding: "2px 8px", background: "rgba(255,153,0,0.1)", borderRadius: 4, border: "1px solid rgba(255,153,0,0.3)" }}>NOVA-ACT ACTIVE</div>}
      </div>

      <div style={{ background: "white", borderRadius: "0 0 14px 14px", position: "relative", overflow: "hidden", minHeight: 420, border: "1px solid #e2e8f0", borderTop: "none" }}>
        <AICursor x={cursorPos.x} y={cursorPos.y} visible={agentRunning && !submitAnim} />

        {demoStep < 3 ? (
          <div style={{ padding: 24 }}>
            <div style={{ background: "linear-gradient(135deg,#1e3a5f,#0f172a)", margin: "-24px -24px 20px", padding: "16px 24px", color: "white" }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>Oregon DMV Portal</div>
              <div style={{ fontSize: 11, opacity: 0.6 }}>Permit &amp; Registration Renewal</div>
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", marginBottom: 16 }}>Vehicle Permit Renewal</div>
            {formFields.map(field => (
              <div key={field.key} style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600, marginBottom: 4 }}>{field.label}</div>
                <input readOnly value={fieldValues[field.key]} placeholder={field.placeholder} style={inputStyle(!!fieldValues[field.key])} />
              </div>
            ))}
            <div style={{ marginTop: 4, display: "flex", gap: 10 }}>
              {["Annual Renewal","Temporary (30 day)"].map((opt, i) => (
                <label key={i} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#475569", cursor: "pointer" }}>
                  <div style={{ width: 14, height: 14, borderRadius: "50%", border: `2px solid ${i === 0 ? "#FF9900" : "#cbd5e1"}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {i === 0 && <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#FF9900" }} />}
                  </div>
                  {opt}
                </label>
              ))}
            </div>
            <button style={{ marginTop: 20, width: "100%", padding: "11px", borderRadius: 8, border: "none", background: submitAnim ? "#22c55e" : "linear-gradient(135deg,#FF9900,#e68800)", color: "white", fontWeight: 700, fontSize: 13, cursor: "pointer", transition: "all 0.4s", transform: submitAnim ? "scale(0.97)" : "scale(1)", boxShadow: submitAnim ? "0 0 20px rgba(34,197,94,0.4)" : "0 4px 14px rgba(255,153,0,0.4)" }}>
              {submitAnim ? "✓ Submitted Successfully!" : "Submit Renewal Application"}
            </button>
          </div>
        ) : (
          <div style={{ padding: 32, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", justifyContent: "center", gap: 16, height: "100%" }}>
            <div style={{ width: 64, height: 64, borderRadius: "50%", background: "rgba(34,197,94,0.1)", border: "2px solid #22c55e", display: "flex", alignItems: "center", justifyContent: "center", color: "#22c55e" }}>
              <Icon d={icons.check} size={28} strokeWidth={3} />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a" }}>Permit Renewed!</div>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>Confirmation #PR-2025-4821</div>
            </div>
            <div style={{ padding: "12px 20px", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 10, fontSize: 12, color: "#166534" }}>
              Valid through: March 2026 · Sticker mailed in 5–7 days
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Stat Card ──────────────────────────────────────────────────────────────────
function StatCard({ icon, value, label, color, delay = 0 }: { icon: string | readonly string[]; value: string; label: string; color: string; delay?: number }) {
  const [count, setCount] = useState(0);
  const numValue = parseFloat(value.replace(/[^0-9.]/g, "")) || 0;
  useEffect(() => {
    let current = 0;
    const increment = numValue / (1200 / 16);
    const outer = setTimeout(() => {
      const id = setInterval(() => {
        current += increment;
        if (current >= numValue) { setCount(numValue); clearInterval(id); }
        else setCount(Math.floor(current * 10) / 10);
      }, 16);
      return () => clearInterval(id);
    }, delay);
    return () => clearTimeout(outer);
  }, [numValue, delay]);
  const displayVal = value.includes("%") ? `${Math.floor(count)}%` : value.includes("hrs") ? `${Math.floor(count)} hrs` : value.includes("kg") ? `${count.toFixed(1)} kg` : value;
  return (
    <div style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, padding: "16px 18px", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: -20, right: -20, width: 80, height: 80, borderRadius: "50%", background: color, opacity: 0.07 }} />
      <div style={{ color, marginBottom: 6 }}><Icon d={icon} size={16} /></div>
      <div style={{ fontSize: 26, fontWeight: 800, color: "white", lineHeight: 1 }}>{displayVal}</div>
      <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>{label}</div>
    </div>
  );
}

// ── Main App ───────────────────────────────────────────────────────────────────
export default function NovaAct() {
  const [demoStep,     setDemoStep]     = useState(0);
  const [agentRunning, setAgentRunning] = useState(false);
  const [activeTab,    setActiveTab]    = useState<"chat" | "browser">("chat");

  function startDemo() {
    setDemoStep(1);
    setActiveTab("browser");
    setTimeout(() => { setDemoStep(2); setAgentRunning(true); }, 1800);
    setTimeout(() => { setDemoStep(3); setAgentRunning(false); }, 9000);
  }

  function resetDemo() {
    setDemoStep(0); setAgentRunning(false);
  }

  const navItems: Array<{ icon: IconKey; label: string; active?: boolean }> = [
    { icon: "shield",  label: "Permit Renewal",    active: demoStep >= 2 },
    { icon: "clock",   label: "DMV Appointments" },
    { icon: "globe",   label: "Benefits Portal"  },
    { icon: "chart",   label: "Tax Filing"       },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg,#0a0f1e 0%,#0f172a 40%,#0a1628 100%)", fontFamily: "'DM Sans',system-ui,sans-serif", color: "white", overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');
        @keyframes pulseRing   { 0%{transform:scale(1);opacity:0.8} 100%{transform:scale(1.08);opacity:0} }
        @keyframes cursorPulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.3)} }
        @keyframes bounce      { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} }
        @keyframes fadeSlideUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
        @keyframes glowPulse   { 0%,100%{box-shadow:0 0 20px rgba(255,153,0,0.3)} 50%{box-shadow:0 0 50px rgba(255,153,0,0.7)} }
        @keyframes voiceWave   { 0%,100%{transform:scaleY(0.3)} 50%{transform:scaleY(1)} }
        * { box-sizing: border-box; }
        input::placeholder { color: #475569; }
        input:focus { outline: none; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,153,0,0.3); border-radius: 2px; }
      `}</style>

      {/* ── Header ── */}
      <header style={{ padding: "14px 28px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(10,15,30,0.9)", backdropFilter: "blur(12px)", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg,#FF9900,#e68800)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 16px rgba(255,153,0,0.4)" }}>
            <Icon d={icons.bolt} size={18} />
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: "-0.02em" }}>Nova<span style={{ color: "#FF9900" }}>Act</span></div>
            <div style={{ fontSize: 10, color: "#475569", letterSpacing: "0.12em", fontFamily: "'JetBrains Mono',monospace" }}>AMAZON NOVA · GOV-SERVICE AGENT</div>
          </div>

          {/* Nova model badge */}
          <div style={{ padding: "4px 12px", borderRadius: 20, marginLeft: 8, background: "rgba(255,153,0,0.08)", border: "1px solid rgba(255,153,0,0.25)", display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#FF9900", animation: "cursorPulse 2s infinite" }} />
            <span style={{ fontSize: 11, color: "#FF9900", fontFamily: "'JetBrains Mono',monospace" }}>amazon.nova-lite-v1:0</span>
          </div>

          {/* Tool use badge */}
          <div style={{ padding: "4px 12px", borderRadius: 20, background: "rgba(129,140,248,0.08)", border: "1px solid rgba(129,140,248,0.25)", display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ color: "#818cf8" }}><Icon d={icons.tool} size={11} /></div>
            <span style={{ fontSize: 11, color: "#818cf8", fontFamily: "'JetBrains Mono',monospace" }}>Tool Use · Memory</span>
          </div>

          {/* Voice badge */}
          <div style={{ padding: "4px 12px", borderRadius: 20, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ color: "#f87171" }}><Icon d={icons.mic} size={11} /></div>
            <span style={{ fontSize: 11, color: "#f87171", fontFamily: "'JetBrains Mono',monospace" }}>Voice Input</span>
          </div>
        </div>

        {/* User badge */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {demoStep === 0 ? (
            <button onClick={startDemo} style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 18px", borderRadius: 10, border: "none", background: "linear-gradient(135deg,#FF9900,#e68800)", color: "white", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", boxShadow: "0 4px 20px rgba(255,153,0,0.4)", animation: "glowPulse 2s infinite" }}>
              <Icon d={icons.play} size={13} />Run Demo
            </button>
          ) : (
            <button onClick={resetDemo} style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 16px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.05)", color: "#94a3b8", fontWeight: 600, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
              <Icon d={icons.x} size={13} />Reset
            </button>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 14px", borderRadius: 20, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
            <div style={{ width: 26, height: 26, borderRadius: "50%", background: "linear-gradient(135deg,#FF9900,#e68800)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700 }}>RC</div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600 }}>Ryan Carter</div>
              <div style={{ fontSize: 10, color: "#FF9900", fontFamily: "'JetBrains Mono',monospace" }}>ID: R0403901</div>
            </div>
          </div>
        </div>
      </header>

      {/* ── Main 3-column layout ── */}
      <div style={{ display: "grid", gridTemplateColumns: "240px 1fr 340px", flex: 1, overflow: "hidden" }}>

        {/* Left sidebar */}
        <aside style={{ padding: "20px 14px", borderRight: "1px solid rgba(255,255,255,0.05)", display: "flex", flexDirection: "column", gap: 20, overflow: "auto" }}>
          <div>
            <div style={{ fontSize: 10, color: "#475569", letterSpacing: "0.1em", marginBottom: 10, fontFamily: "'JetBrains Mono',monospace" }}>SERVICES</div>
            {navItems.map((item, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10, marginBottom: 4, background: item.active ? "rgba(255,153,0,0.08)" : "transparent", border: `1px solid ${item.active ? "rgba(255,153,0,0.2)" : "transparent"}`, cursor: "pointer", transition: "all 0.2s" }}>
                <div style={{ color: item.active ? "#FF9900" : "#64748b" }}><Icon d={icons[item.icon]} size={14} /></div>
                <span style={{ fontSize: 12, color: item.active ? "#FF9900" : "#94a3b8" }}>{item.label}</span>
                {item.active && <div style={{ marginLeft: "auto", width: 6, height: 6, borderRadius: "50%", background: "#FF9900", boxShadow: "0 0 6px #FF9900", animation: "cursorPulse 1s infinite" }} />}
              </div>
            ))}
          </div>

          <div>
            <div style={{ fontSize: 10, color: "#475569", letterSpacing: "0.1em", marginBottom: 12, fontFamily: "'JetBrains Mono',monospace" }}>SAVINGS</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <StatCard icon={icons.clock} value="47 hrs"  label="Time Saved"   color="#FF9900" delay={0}   />
              <StatCard icon={icons.chart} value="98%"     label="Success Rate" color="#22c55e" delay={200} />
              <StatCard icon={icons.leaf}  value="12.4 kg" label="CO₂ Avoided"  color="#34d399" delay={400} />
            </div>
          </div>

          {/* How Nova works */}
          <div style={{ padding: "14px", borderRadius: 12, background: "rgba(255,153,0,0.04)", border: "1px solid rgba(255,153,0,0.1)" }}>
            <div style={{ fontSize: 10, color: "#FF9900", fontFamily: "'JetBrains Mono',monospace", marginBottom: 10 }}>HOW NOVA WORKS</div>
            {[
              { icon: "mic",    color: "#f87171", text: "You speak or type"       },
              { icon: "cpu",    color: "#818cf8", text: "Nova understands intent" },
              { icon: "tool",   color: "#FF9900", text: "Nova calls gov APIs"     },
              { icon: "check",  color: "#22c55e", text: "Task completed for you"  },
            ].map((step, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <div style={{ width: 22, height: 22, borderRadius: "50%", background: `${step.color}15`, border: `1px solid ${step.color}40`, display: "flex", alignItems: "center", justifyContent: "center", color: step.color, flexShrink: 0 }}>
                  <Icon d={icons[step.icon as IconKey]} size={11} />
                </div>
                <span style={{ fontSize: 11, color: "#64748b" }}>{step.text}</span>
              </div>
            ))}
          </div>
        </aside>

        {/* Center — Chat (primary) + Agent View */}
        <main style={{ display: "flex", flexDirection: "column", overflow: "hidden", padding: "20px 20px" }}>
          {/* Tab switcher */}
          <div style={{ display: "flex", gap: 8, marginBottom: 16, flexShrink: 0 }}>
            {([
              { key: "chat",    label: "💬 Chat with Nova",  desc: "Real AI · Tool Use · Voice" },
              { key: "browser", label: "🖥 Agent View",       desc: "Watch Nova work"            },
            ] as const).map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
                padding: "9px 18px", borderRadius: 10, border: "none",
                background: activeTab === tab.key ? "rgba(255,153,0,0.12)" : "rgba(255,255,255,0.04)",
                color: activeTab === tab.key ? "#FF9900" : "#64748b",
                fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
                borderBottom: `2px solid ${activeTab === tab.key ? "#FF9900" : "transparent"}`,
                transition: "all 0.2s", textAlign: "left",
              }}>
                {tab.label}
                <div style={{ fontSize: 10, color: activeTab === tab.key ? "rgba(255,153,0,0.7)" : "#334155", fontWeight: 400, marginTop: 1 }}>{tab.desc}</div>
              </button>
            ))}
          </div>

          {/* Content */}
          <div style={{ flex: 1, overflow: "hidden", animation: "fadeSlideUp 0.4s ease both" }}>
            {activeTab === "chat" ? (
              <ChatPanel onDemoTrigger={startDemo} />
            ) : (
              <div style={{ overflow: "auto", height: "100%" }}>
                {demoStep >= 2 ? (
                  <MockBrowser demoStep={demoStep} agentRunning={agentRunning} />
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 16, color: "#475569" }}>
                    <Icon d={icons.play} size={40} />
                    <div style={{ fontSize: 14, textAlign: "center" }}>
                      Click <strong style={{ color: "#FF9900" }}>Run Demo</strong> to watch Nova<br />navigate the DMV portal autonomously
                    </div>
                    <button onClick={startDemo} style={{ padding: "10px 24px", borderRadius: 10, border: "none", background: "linear-gradient(135deg,#FF9900,#e68800)", color: "white", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                      Launch Agent Demo
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>

        {/* Right sidebar — session + agent log */}
        <aside style={{ padding: "20px 16px", borderLeft: "1px solid rgba(255,255,255,0.05)", display: "flex", flexDirection: "column", gap: 14, overflow: "auto" }}>
          {/* Nova capabilities */}
          <div>
            <div style={{ fontSize: 10, color: "#475569", letterSpacing: "0.1em", marginBottom: 12, fontFamily: "'JetBrains Mono',monospace" }}>NOVA CAPABILITIES</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {Object.entries(TOOL_LABELS).map(([key, val]) => (
                <div key={key} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}>
                  <div style={{ color: val.color }}><Icon d={icons[val.icon as IconKey]} size={14} /></div>
                  <div>
                    <div style={{ fontSize: 12, color: "#94a3b8" }}>{val.label}</div>
                    <div style={{ fontSize: 10, color: "#334155", fontFamily: "'JetBrains Mono',monospace" }}>{key}</div>
                  </div>
                  <div style={{ marginLeft: "auto", width: 6, height: 6, borderRadius: "50%", background: "#22c55e" }} />
                </div>
              ))}
            </div>
          </div>

          {/* Session info */}
          <div style={{ padding: "14px 16px", borderRadius: 12, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", marginBottom: 10 }}>SESSION</div>
            {[
              { label: "Model",    value: "nova-lite-v1:0" },
              { label: "Region",   value: "us-east-1"      },
              { label: "User",     value: "R0403901"        },
              { label: "Tools",    value: "4 registered"    },
              { label: "Memory",   value: "Active"          },
              { label: "Voice",    value: "Web Speech API"  },
            ].map(({ label, value }) => (
              <div key={label} style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: "#475569" }}>{label}</span>
                <span style={{ fontSize: 11, color: "#94a3b8", fontFamily: "'JetBrains Mono',monospace" }}>{value}</span>
              </div>
            ))}
          </div>

          {/* Success card */}
          {demoStep >= 3 && (
            <div style={{ padding: "14px 16px", borderRadius: 12, background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.25)", animation: "fadeSlideUp 0.5s ease both" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#4ade80", marginBottom: 8 }}>✓ TASK COMPLETE</div>
              <div style={{ fontSize: 11, color: "#86efac", lineHeight: 1.5 }}>Permit renewed in <strong>47 seconds</strong>. Nova called the gov API, filled the form, and submitted — zero human effort.</div>
              <div style={{ marginTop: 10, padding: "8px 10px", background: "rgba(0,0,0,0.2)", borderRadius: 8, fontFamily: "'JetBrains Mono',monospace", fontSize: 10, color: "#4ade80" }}>
                #PR-2025-4821
              </div>
            </div>
          )}

          {/* Pitch tagline */}
          <div style={{ padding: "14px 16px", borderRadius: 12, background: "linear-gradient(135deg,rgba(255,153,0,0.06),rgba(255,153,0,0.02))", border: "1px solid rgba(255,153,0,0.12)" }}>
            <div style={{ fontSize: 11, color: "#FF9900", fontWeight: 700, marginBottom: 6 }}>THE PITCH</div>
            <div style={{ fontSize: 12, color: "#64748b", lineHeight: 1.6 }}>
              Nova eliminates the <strong style={{ color: "#94a3b8" }}>47-minute average</strong> government service interaction. Built on Amazon Nova Lite with agentic tool use, memory, and voice.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}