"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUp,
  Bot,
  CheckCircle2,
  Database,
  Leaf,
  Loader2,
  Lock,
  MessageCircle,
  RefreshCw,
  Sparkles,
  TriangleAlert,
  UserRound,
  Wheat,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { dashboardPathForRole } from "@/lib/constants";
import { cn } from "@/lib/utils";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  error?: boolean;
};

const SUGGESTIONS = [
  "Suggest sweet mangoes under BDT 130/kg for my family in Dhaka.",
  "Which wild honey batch should I pre-order?",
  "I want fresh hilsa for a family dinner — what do you recommend?",
  "What aromatic rice is best for polao?",
  "Compare the open rice and potato batches by price.",
];

const WELCOME: ChatMessage = {
  role: "assistant",
  content:
    "Assalamu alaikum! I'm **Moju**, your KrishiHaat Harvest Assistant. 🌾\n\nI can see every open harvest batch in our live database right now. Tell me what you're looking for — a crop, your budget, how many kilograms you need, or your district — and I'll recommend only real, available batches you can pre-order today.",
};

function renderRichText(text: string): React.ReactNode[] {
  // Split on **bold** and /batches/<id> links
  const pattern = /(\*\*[^*]+\*\*|\/batches\/[a-f0-9]{24})/gi;
  const parts = text.split(pattern).filter((part) => part !== "");
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (/^\/batches\/[a-f0-9]{24}$/i.test(part)) {
      return (
        <Link
          key={index}
          href={part}
          className="font-semibold text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary"
        >
          {part}
        </Link>
      );
    }
    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

function MessageBody({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/);
  return (
    <div className="space-y-2.5">
      {blocks.map((block, blockIndex) => {
        const lines = block.split(/\n/);
        const isList = lines.every((line) => /^\s*([-*•]|\d+[.)])\s+/.test(line));
        if (isList) {
          return (
            <ul key={blockIndex} className="space-y-1.5">
              {lines.map((line, lineIndex) => (
                <li key={lineIndex} className="flex gap-2">
                  <span className="mt-[0.5rem] size-1.5 shrink-0 rounded-full bg-[#e79a2d]" />
                  <span>{renderRichText(line.replace(/^\s*([-*•]|\d+[.)])\s+/, ""))}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={blockIndex} className="whitespace-pre-line">
            {lines.map((line, lineIndex) => (
              <React.Fragment key={lineIndex}>
                {lineIndex > 0 && <br />}
                {renderRichText(line)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

export function AiAssistantView() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const user = session?.user as
    | { name?: string | null; role?: string | null }
    | undefined;
  const role = user?.role || null;
  const isBuyer = role === "user";

  const [messages, setMessages] = React.useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [lastFailed, setLastFailed] = React.useState<string | null>(null);
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

  React.useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || loading || !isBuyer) return;

    setLastFailed(null);
    const history = messages
      .filter((m) => !m.error && m !== WELCOME)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: text },
    ];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const data = await apiFetch<{ reply: string; batchesConsidered: number }>(
        "/ai/harvest-assistant",
        {
          method: "POST",
          body: JSON.stringify({ message: text, history }),
        }
      );
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply },
      ]);
    } catch (error) {
      const message = getErrorMessage(error);
      setLastFailed(text);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Sorry, I couldn't answer that right now.\n\n${message}`,
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
      requestAnimationFrame(() => textareaRef.current?.focus());
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendMessage(input);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage(input);
    }
  }

  function handleRetry() {
    if (!lastFailed || loading) return;
    const retryText = lastFailed;
    setLastFailed(null);
    // Remove the failed error bubble before retrying
    setMessages((prev) => {
      const copy = [...prev];
      if (copy.length && copy[copy.length - 1].error) copy.pop();
      // Remove the previous user message too (it will be re-added by sendMessage)
      if (copy.length && copy[copy.length - 1].role === "user") copy.pop();
      return copy;
    });
    window.setTimeout(() => sendMessage(retryText), 0);
  }

  function resetChat() {
    setMessages([WELCOME]);
    setInput("");
    setLastFailed(null);
  }

  const callbackUrl = "/ai-assistant";

  return (
    <div>
      {/* Header band */}
      <section className="relative overflow-hidden border-b border-border/70 bg-gradient-to-br from-[#12301f] via-[#17402a] to-[#0e2618] text-emerald-50">
        <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-20" />
        <div className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-[#e79a2d]/25 blur-3xl" />
        <div className="container-shell relative py-10 sm:py-12">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold tracking-wide text-[#f6c16a] uppercase ring-1 ring-white/15">
            <Sparkles className="size-3.5" />
            Powered by Google Gemini
          </span>
          <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-balance text-white sm:text-4xl">
            Moju — your AI Harvest Assistant
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-emerald-50/75 sm:text-base">
            Ask anything about this season&apos;s open harvests. Moju reads live
            batch data from KrishiHaat — prices, districts, available kilograms
            and harvest dates — so every recommendation is a real batch you can
            pre-order right now.
          </p>
        </div>
      </section>

      <div className="container-shell grid gap-6 py-8 sm:py-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Chat panel */}
        <section className="flex min-h-[34rem] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-lg shadow-primary/5">
          {/* Chat header */}
          <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/30 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-3">
              <span className="relative flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                <Bot className="size-5" />
                <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full bg-emerald-400 ring-2 ring-card" />
              </span>
              <div>
                <p className="text-sm font-bold text-foreground">Moju</p>
                <p className="text-[0.7rem] text-muted-foreground">
                  Harvest Assistant · live batch data
                </p>
              </div>
            </div>
            {isBuyer && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetChat}
                disabled={loading || messages.length <= 1}
                className="rounded-full"
              >
                <RefreshCw className="size-3.5" />
                New chat
              </Button>
            )}
          </div>

          {/* Message area */}
          <div
            ref={scrollRef}
            className="thin-scrollbar flex-1 space-y-4 overflow-y-auto bg-dot-pattern/40 px-4 py-5 sm:px-5"
            style={{ maxHeight: "34rem" }}
          >
            {messages.map((message, index) => (
              <div
                key={index}
                className={cn(
                  "flex items-start gap-2.5",
                  message.role === "user" && "flex-row-reverse"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full",
                    message.role === "user"
                      ? "bg-[#e79a2d] text-[#3c2504]"
                      : message.error
                        ? "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                        : "bg-primary text-primary-foreground"
                  )}
                >
                  {message.role === "user" ? (
                    <UserRound className="size-4" />
                  ) : message.error ? (
                    <TriangleAlert className="size-4" />
                  ) : (
                    <Bot className="size-4" />
                  )}
                </span>
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[78%]",
                    message.role === "user"
                      ? "rounded-tr-md bg-primary text-primary-foreground"
                      : message.error
                        ? "rounded-tl-md border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-200"
                        : "rounded-tl-md border border-border bg-background text-foreground/90 shadow-sm"
                  )}
                >
                  {message.role === "user" ? (
                    <p className="whitespace-pre-line">{message.content}</p>
                  ) : (
                    <MessageBody content={message.content} />
                  )}
                  {message.error && index === messages.length - 1 && !loading && lastFailed && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleRetry}
                      className="mt-3 rounded-full border-rose-300 bg-background text-rose-700 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-200"
                    >
                      <RefreshCw className="size-3.5" />
                      Try again
                    </Button>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Bot className="size-4" />
                </span>
                <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-border bg-background px-4 py-3 text-sm text-muted-foreground shadow-sm">
                  <span className="flex gap-1">
                    <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.2s]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.1s]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-primary" />
                  </span>
                  Moju is checking live harvests...
                </div>
              </div>
            )}
          </div>

          {/* Composer / access states */}
          <div className="border-t border-border bg-muted/20 px-4 py-4 sm:px-5">
            {sessionPending ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Checking your account...
              </div>
            ) : !user ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-background/70 px-4 py-5 text-center">
                <span className="flex size-10 items-center justify-center rounded-full bg-leaf-soft text-primary">
                  <Lock className="size-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Login as a buyer to chat with Moju
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    The Harvest Assistant uses your buyer account to access live
                    batch recommendations.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    render={
                      <Link
                        href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}
                      />
                    }
                    className="rounded-full px-5"
                  >
                    Login to chat
                  </Button>
                  <Button
                    render={
                      <Link
                        href={`/register?callbackUrl=${encodeURIComponent(callbackUrl)}`}
                      />
                    }
                    variant="outline"
                    className="rounded-full px-5"
                  >
                    Create buyer account
                  </Button>
                </div>
              </div>
            ) : !isBuyer ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-5 text-center dark:border-amber-500/25 dark:bg-amber-500/10">
                <p className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
                  <Lock className="size-4" />
                  Moju is available to buyer accounts
                </p>
                <p className="max-w-md text-xs leading-relaxed text-amber-800/80 dark:text-amber-100/70">
                  You are signed in as {role === "admin" ? "an admin" : "an operator"}.
                  Operators can use the AI price suggestion and AI description
                  writer while adding a batch from their dashboard.
                </p>
                <Button
                  render={<Link href={dashboardPathForRole(role)} />}
                  variant="outline"
                  className="rounded-full"
                >
                  Go to my dashboard
                </Button>
              </div>
            ) : (
              <>
                {messages.length <= 1 && (
                  <div className="mb-3 flex flex-wrap gap-2">
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        disabled={loading}
                        onClick={() => sendMessage(suggestion)}
                        className="rounded-full border border-border bg-background px-3 py-1.5 text-left text-xs font-medium text-foreground/85 transition-colors hover:border-primary/40 hover:bg-leaf-soft hover:text-primary disabled:opacity-50"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
                <form onSubmit={handleSubmit} className="flex items-end gap-2">
                  <Textarea
                    ref={textareaRef}
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask Moju about open harvests, prices, districts or quantities..."
                    rows={2}
                    maxLength={1000}
                    disabled={loading}
                    aria-label="Message Moju"
                    className="max-h-32 min-h-[3.25rem] flex-1 resize-none rounded-2xl bg-background text-sm"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={loading || !input.trim()}
                    aria-label="Send message"
                    className="size-11 shrink-0 rounded-2xl shadow-sm shadow-primary/20"
                  >
                    {loading ? (
                      <Loader2 className="size-5 animate-spin" />
                    ) : (
                      <ArrowUp className="size-5" />
                    )}
                  </Button>
                </form>
                <p className="mt-2 text-center text-[0.68rem] text-muted-foreground">
                  Press Enter to send · Shift + Enter for a new line · Moju only
                  recommends batches that are live in KrishiHaat right now.
                </p>
              </>
            )}
          </div>
        </section>

        {/* Sidebar */}
        <aside className="space-y-5">
          <div className="rounded-3xl border border-border bg-card p-5">
            <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
              <Database className="size-4.5 text-primary" />
              How Moju works
            </h2>
            <ul className="mt-3 space-y-3 text-sm text-muted-foreground">
              {[
                "Reads live open batches from the KrishiHaat database on every message.",
                "Only recommends real batches — never invents prices, farms or dates.",
                "Considers your quantity, budget, crop preference and district.",
                "Speaks English and Bangla — reply in whichever you prefer.",
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-leaf" />
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-[#ecd4ac] bg-gradient-to-br from-[#fff8ec] to-[#f3f8f0] p-5 dark:border-amber-500/20 dark:from-[#251f12] dark:to-[#15261b]">
            <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
              <Wheat className="size-4.5 text-[#b0670f] dark:text-amber-300" />
              Looking for tips?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Every batch detail page has AI-powered storage tips and simple
              home recipes for that crop. Open any batch and scroll to the
              &ldquo;AI Storage &amp; Recipe Tips&rdquo; section.
            </p>
            <Button
              render={<Link href="/batches" />}
              variant="outline"
              className="mt-4 w-full rounded-full border-primary/20"
            >
              <Leaf className="size-4" />
              Browse harvest batches
            </Button>
          </div>

          <div className="rounded-3xl border border-border bg-card p-5">
            <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
              <MessageCircle className="size-4.5 text-primary" />
              Try asking
            </h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
              <li>“I need 10 kg of rice under BDT 100/kg.”</li>
              <li>“Which district has the cheapest honey?”</li>
              <li>“What harvest is coming soonest?”</li>
              <li>“বাংলায় বলুন কোন আম ভালো হবে?”</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
