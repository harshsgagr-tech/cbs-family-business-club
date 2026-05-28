"use client";

import * as React from "react";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { ArrowUp, RotateCcw, Loader2, Wand2, AlertCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  configured: boolean;
  suggestedPrompts: string[];
  capabilities: string[];
};

export function ChatPanel({ configured, suggestedPrompts, capabilities }: Props) {
  const [input, setInput] = React.useState("");
  const inputRef = React.useRef<HTMLTextAreaElement>(null);
  const scrollerRef = React.useRef<HTMLDivElement>(null);

  const { messages, sendMessage, status, stop, error, regenerate, clearError } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
    onError: (e) => console.error("[chat]", e),
  });

  const busy = status === "submitted" || status === "streaming";

  // Autoscroll to bottom on new content.
  React.useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  function submit() {
    const text = input.trim();
    if (!text || busy || !configured) return;
    setInput("");
    clearError();
    sendMessage({ text });
    // Refocus the textarea
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function onKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  function usePrompt(p: string) {
    if (!configured || busy) return;
    sendMessage({ text: p });
  }

  if (!configured) {
    return (
      <div className="border border-dashed border-foreground/15 px-6 py-16 text-center">
        <Sparkles className="mx-auto h-6 w-6 text-muted-foreground" />
        <p className="mt-4 font-serif text-xl italic">Chat isn't configured yet.</p>
        <p className="mx-auto mt-2 max-w-md text-[14px] leading-relaxed text-muted-foreground">
          Add <code className="font-mono text-foreground">OPENAI_API_KEY</code> to{" "}
          <code className="font-mono text-foreground">.env.local</code> and restart the dev server.
          Optionally set <code className="font-mono text-foreground">OPENAI_MODEL</code> (defaults to{" "}
          <code className="font-mono">gpt-4o-mini</code>).
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div
        ref={scrollerRef}
        className="min-h-[420px] max-h-[60vh] overflow-y-auto"
        aria-live="polite"
      >
        {messages.length === 0 ? (
          <EmptyState prompts={suggestedPrompts} onPrompt={usePrompt} capabilities={capabilities} />
        ) : (
          <ul className="space-y-8">
            {messages.map((m) => (
              <li key={m.id}>
                <MessageBubble message={m} />
              </li>
            ))}
            {status === "streaming" && (
              <li className="text-[13px] text-muted-foreground">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  thinking…
                </span>
              </li>
            )}
          </ul>
        )}

        {error && (
          <div className="mt-6 flex items-start gap-2 border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="flex-1">
              <p className="font-medium">Something broke.</p>
              <p className="text-[12px] text-destructive/80">{error.message}</p>
            </div>
            <button
              type="button"
              onClick={() => regenerate()}
              className="inline-flex items-center gap-1 text-[12px] underline-offset-4 hover:underline"
            >
              <RotateCcw className="h-3 w-3" /> Retry
            </button>
          </div>
        )}
      </div>

      <div className="sticky bottom-4 border border-foreground/15 bg-card shadow-lg">
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKey}
          placeholder="Try: Create a mixer next Friday at 8pm at The Heights, capacity 60."
          rows={1}
          disabled={busy}
          className="block w-full resize-none border-0 bg-transparent px-4 pt-4 pb-2 text-[15px] leading-relaxed text-foreground placeholder:text-muted-foreground/80 focus-visible:outline-none disabled:opacity-60"
          style={{ minHeight: 56, maxHeight: 220 }}
        />
        <div className="flex items-center justify-between px-3 py-2">
          <p className="text-[11px] text-muted-foreground">
            <kbd className="font-mono">Enter</kbd> to send · <kbd className="font-mono">Shift+Enter</kbd> for newline
          </p>
          <div className="flex items-center gap-2">
            {busy && (
              <Button type="button" variant="ghost" size="sm" onClick={stop}>
                Stop
              </Button>
            )}
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={submit}
              disabled={busy || input.trim().length === 0}
              aria-label="Send"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
              Send
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState({
  prompts,
  onPrompt,
  capabilities,
}: {
  prompts: string[];
  onPrompt: (p: string) => void;
  capabilities: string[];
}) {
  return (
    <div className="grid items-start gap-10 md:grid-cols-12">
      <div className="md:col-span-7">
        <p className="eyebrow text-accent">Operations co-pilot</p>
        <h2 className="mt-3 font-serif text-display-lg leading-tight tracking-tight text-balance">
          Tell it what you want — it does the work.
        </h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">
          Plain English, full permission gating. Same role rules as the rest of the dashboard, just
          a faster way to operate.
        </p>
        <div className="mt-8 grid gap-2">
          {prompts.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPrompt(p)}
              className="group flex items-start gap-3 border border-foreground/10 px-4 py-3 text-left transition-colors hover:border-foreground hover:bg-foreground hover:text-background"
            >
              <Wand2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground group-hover:text-background/70" />
              <span className="text-[14px] leading-snug">{p}</span>
            </button>
          ))}
        </div>
      </div>
      <aside className="md:col-span-5">
        <p className="eyebrow mb-4 border-t border-foreground/15 pt-4">What it can do for you</p>
        <ul className="grid gap-2 text-[13px] text-muted-foreground">
          {capabilities.map((c) => (
            <li key={c} className="border-b border-foreground/5 pb-2 last:border-b-0">
              <span className="font-mono text-foreground">{c}</span>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[12px] italic leading-relaxed text-muted-foreground">
          Tip — the assistant can chain tools. "Approve the latest pending submission and tell me what
          we have next week" works.
        </p>
      </aside>
    </div>
  );
}

type MessageProps = {
  message: ReturnType<typeof useChat>["messages"][number];
};

function MessageBubble({ message }: MessageProps) {
  const isUser = message.role === "user";
  return (
    <div className={cn("grid gap-2", isUser && "md:ml-12")}>
      <p className="eyebrow text-muted-foreground">
        {isUser ? "You" : "Co-pilot"}
      </p>
      <div className="space-y-3">
        {message.parts.map((part, i) => {
          if (part.type === "text") {
            return (
              <p
                key={i}
                className={cn(
                  "text-pretty leading-relaxed",
                  isUser
                    ? "font-serif text-[18px] italic text-foreground"
                    : "text-[15px] text-foreground/90"
                )}
              >
                {part.text}
              </p>
            );
          }
          if (part.type === "step-start") return null;
          if (part.type === "reasoning") return null;

          // Tool call parts in v6 are named "tool-<toolName>" and "dynamic-tool".
          if (part.type === "dynamic-tool" || part.type.startsWith("tool-")) {
            return <ToolCallCard key={i} part={part} />;
          }
          return null;
        })}
      </div>
    </div>
  );
}

function ToolCallCard({ part }: { part: { type: string; state?: string; toolName?: string; input?: unknown; output?: unknown; errorText?: string } }) {
  const name =
    part.toolName ??
    (part.type.startsWith("tool-") ? part.type.slice("tool-".length) : "tool");

  const state = part.state ?? "input-available";
  const done = state === "output-available";
  const failed = state === "output-error";

  const output = part.output as { ok?: boolean; url?: string; slug?: string; title?: string; events?: unknown[]; submissions?: unknown[]; count?: number; message?: string; error?: string; stubbedGoogleSync?: boolean } | undefined;

  return (
    <div
      className={cn(
        "border-l-2 pl-4",
        failed || output?.ok === false
          ? "border-destructive"
          : done
            ? "border-accent"
            : "border-muted-foreground/40"
      )}
    >
      <div className="flex items-center gap-2 text-[12px] uppercase tracking-[0.16em] text-muted-foreground">
        {!done ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : failed || output?.ok === false ? (
          <AlertCircle className="h-3 w-3 text-destructive" />
        ) : (
          <Sparkles className="h-3 w-3 text-accent" />
        )}
        <span>{humanizeToolName(name)}</span>
        {!done && <span className="text-muted-foreground/70">…</span>}
      </div>
      {done && output && (
        <div className="mt-1.5 text-[13px] text-foreground/80">
          {output.ok === false ? (
            <span className="text-destructive">{output.error}</span>
          ) : (
            <>
              {output.message && <span>{output.message} </span>}
              {output.url && output.slug && (
                <Link className="link-underline" href={output.url}>
                  view event →
                </Link>
              )}
              {!output.message && typeof output.count === "number" && (
                <span>{output.count} result{output.count === 1 ? "" : "s"}.</span>
              )}
              {output.stubbedGoogleSync && (
                <span className="ml-1 text-[11px] italic text-muted-foreground">
                  (Google write-back stubbed — see lib/google-calendar.ts)
                </span>
              )}
            </>
          )}
        </div>
      )}
      {failed && part.errorText && (
        <p className="mt-1.5 text-[12px] text-destructive">{part.errorText}</p>
      )}
    </div>
  );
}

function humanizeToolName(name: string): string {
  return name
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
}
