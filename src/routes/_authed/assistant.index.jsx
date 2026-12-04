import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Check, CheckCircle2, Loader2, Mic, Send, Sparkles, ShieldCheck, X } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { StatusPill } from "@/components/shell/StatusPill";
import { Panel } from "@/components/common/Panel";
import { useApiMutation, useApiQuery } from "@/lib/api-hooks";
import { getAssistantContext, runAssistantCommand, confirmPendingAction, cancelPendingAction } from "@/lib/server-assistant";
import { setLanguage } from "@/lib/server-fns";
import { useSession } from "@/lib/SessionContext";
import { ASSISTANT_COPY, EXAMPLES } from "@/lib/assistant-i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authed/assistant/")({
  head: () => ({ meta: [{ title: "Voice assistant — LoadSaathi AI" }] }),
  component: AssistantPage,
});

const STATUS_STYLES = {
  idle: "bg-slate-100 text-slate-600",
  listening: "bg-rose-50 text-rose-600",
  processing: "bg-amber-50 text-amber-700",
  waiting: "bg-violet-50 text-violet-700",
  success: "bg-emerald-50 text-emerald-700",
  failure: "bg-rose-50 text-rose-700",
};

function Waveform({ active }) {
  return (
    <div className="flex h-10 items-end justify-center gap-1" aria-hidden="true">
      {Array.from({ length: 28 }).map((_, index) => (
        <span
          key={index}
          className={`w-[3px] rounded-full bg-accent/70 ${active ? "animate-pulse" : ""}`}
          style={{
            height: `${active ? 12 + ((index * 7) % 26) : 6 + ((index * 3) % 8)}px`,
            animationDelay: `${index * 40}ms`,
            opacity: active ? 0.9 : 0.35,
          }}
        />
      ))}
    </div>
  );
}

function AssistantPage() {
  const { session } = useSession();
  const [language, setLanguageState] = useState("en");
  const [messages, setMessages] = useState([]);
  const [activity, setActivity] = useState([]);
  const [pending, setPending] = useState(null);
  const [status, setStatus] = useState("idle");
  const [text, setText] = useState("");
  const [notice, setNotice] = useState("");
  const recognitionRef = useRef(null);
  const copy = ASSISTANT_COPY[language];

  const context = useApiQuery(["assistant-context", session?.actor?.isDemo], getAssistantContext, undefined, {
    enabled: Boolean(session?.organization),
  });

  useEffect(() => {
    if (session?.actor?.preferredLanguage) setLanguageState(session.actor.preferredLanguage);
  }, [session?.actor?.preferredLanguage]);

  const run = useApiMutation(runAssistantCommand, {});
  const confirm = useApiMutation(confirmPendingAction, {
    invalidate: [["assistant-context"], ["dashboard"], ["shipments"], ["expenses"], ["cash"], ["issues"], ["audit"]],
  });
  const cancel = useApiMutation(cancelPendingAction, {});
  const languageMutation = useApiMutation(setLanguage, {});

  const pushActivity = (label) => {
    setActivity((current) => [
      ...current,
      { id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, label, at: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) },
    ]);
  };

  const send = async (raw) => {
    const command = String(raw ?? text).trim();
    if (!command || status === "processing") return;
    setText("");
    setNotice("");
    setMessages((current) => [...current, { id: `u-${Date.now()}`, role: "user", text: command }]);
    setStatus("processing");
    pushActivity(`Command received: “${command}”`);
    try {
      const result = await run.mutateAsync({ text: command, language });
      setMessages((current) => [
        ...current,
        { id: `a-${Date.now()}`, role: "assistant", text: result.reply, shipments: result.shipments || [] },
      ]);
      if (result.pending) {
        setPending(result.pending);
        setStatus("waiting");
        pushActivity("Intent validated · permissions checked");
        pushActivity("Waiting for explicit confirmation");
      } else {
        setStatus("success");
        pushActivity("Read-only query completed");
      }
    } catch (error) {
      setStatus("failure");
      setMessages((current) => [
        ...current,
        { id: `e-${Date.now()}`, role: "assistant", text: error?.message || copy.failure, error: true },
      ]);
    }
  };

  const applyPending = async () => {
    if (!pending) return;
    setStatus("processing");
    pushActivity("Re-checking permissions before execution");
    try {
      const result = await confirm.mutateAsync({ id: pending.id, language });
      setMessages((current) => [...current, { id: `c-${Date.now()}`, role: "assistant", text: result.reply }]);
      pushActivity("Stored payload executed");
      pushActivity("Audit record written");
      setPending(null);
      setStatus(result.status === "expired" ? "failure" : "success");
    } catch (error) {
      setStatus("failure");
      setMessages((current) => [
        ...current,
        { id: `ce-${Date.now()}`, role: "assistant", text: error?.message || copy.failure, error: true },
      ]);
    }
  };

  const dismissPending = async () => {
    if (!pending) return;
    try {
      await cancel.mutateAsync({ id: pending.id, language });
    } finally {
      setPending(null);
      setStatus("idle");
      pushActivity("Request cancelled · nothing was changed");
    }
  };

  const startVoice = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setNotice(copy.voiceUnsupported);
      return;
    }
    const recognition = new Recognition();
    recognition.lang = language === "hi" ? "hi-IN" : language === "kn" ? "kn-IN" : "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      setStatus("listening");
      pushActivity("Microphone opened (browser speech recognition)");
    };
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) send(transcript);
    };
    recognition.onerror = () => {
      setStatus("idle");
      setNotice(copy.voiceUnsupported);
    };
    recognition.onend = () => {
      setStatus((current) => (current === "listening" ? "idle" : current));
    };
    recognitionRef.current = recognition;
    recognition.start();
  };

  const connectionLabel = context.isLoading ? "Connecting" : context.isError ? copy.disconnected : copy.connected;
  const activeWave = ["listening", "processing", "waiting"].includes(status);

  return (
    <div className="space-y-4">
      <PageHeader title={copy.title} description={copy.subtitle}>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.12em] ${
            context.data?.configured
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border-amber-300 bg-amber-50 text-amber-800"
          }`}
        >
          {context.data?.configured ? <Sparkles className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
          {context.data?.configured ? copy.liveMode : copy.testMode}
        </span>
        <select
          value={language}
          onChange={(event) => {
            setLanguageState(event.target.value);
            languageMutation.mutate({ language: event.target.value });
          }}
          aria-label={copy.language}
          className="h-9 rounded-lg border border-border bg-white px-2.5 text-[12px]"
        >
          <option value="en">English</option>
          <option value="hi">हिन्दी</option>
          <option value="kn">ಕನ್ನಡ</option>
        </select>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Panel>
            <div className="flex flex-col items-center gap-4 py-2">
              <button
                type="button"
                onClick={startVoice}
                aria-label={copy.mic}
                className={`relative grid h-24 w-24 place-items-center rounded-full text-white shadow-xl transition-transform hover:scale-[1.03] ${
                  status === "listening" ? "bg-rose-500 shadow-rose-500/30" : "bg-primary shadow-primary/25"
                }`}
              >
                {status === "listening" ? <span className="absolute inset-0 animate-pulse-ring rounded-full bg-rose-400/40" /> : null}
                <Mic className="h-9 w-9" />
              </button>
              <Waveform active={activeWave} />
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATUS_STYLES[status]}`}>
                {status === "listening" && copy.listening}
                {status === "processing" && copy.processing}
                {status === "waiting" && copy.waiting}
                {status === "success" && copy.success}
                {status === "failure" && copy.failure}
                {status === "idle" && copy.idle}
              </span>
              <p className="max-w-md text-center text-[11.5px] leading-relaxed text-muted-foreground">{copy.testNote}</p>
              {notice ? <p className="text-[11.5px] text-rose-600">{notice}</p> : null}
            </div>

            <form
              className="mt-4 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                send();
              }}
            >
              <Input
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={copy.placeholder}
                aria-label="Assistant command"
                maxLength={500}
              />
              <Button type="submit" disabled={status === "processing" || !text.trim()}>
                {status === "processing" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                <span className="ml-1.5 hidden sm:inline">{copy.send}</span>
              </Button>
            </form>

            <div className="mt-4">
              <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{copy.examples}</p>
              <div className="flex flex-wrap gap-1.5">
                {EXAMPLES.map((example) => (
                  <button
                    key={example.text}
                    type="button"
                    onClick={() => send(example.text)}
                    className="rounded-full border border-border bg-white px-2.5 py-1 text-[11.5px] text-muted-foreground transition-colors hover:border-accent/40 hover:text-accent"
                  >
                    {example.text}
                  </button>
                ))}
              </div>
            </div>
          </Panel>

          {pending ? (
            <div className="animate-fade-in rounded-2xl border-2 border-violet-200 bg-violet-50/60 p-4">
              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 text-violet-600" />
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-violet-700">{copy.waiting}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-foreground">{pending.summary}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Expires in 10 minutes. Nothing is saved until you confirm.</p>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" onClick={applyPending} disabled={status === "processing"}>
                      {status === "processing" ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Check className="mr-1.5 h-3.5 w-3.5" />}
                      {status === "processing" ? copy.confirming : copy.confirm}
                    </Button>
                    <Button size="sm" variant="outline" onClick={dismissPending}>
                      <X className="mr-1.5 h-3.5 w-3.5" /> {copy.cancel}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          <Panel title={copy.transcript}>
            {messages.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">{copy.emptyTranscript}</p>
            ) : (
              <ul className="space-y-3">
                {messages.map((message) => (
                  <li key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                        message.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : message.error
                            ? "border border-rose-200 bg-rose-50 text-rose-700"
                            : "border border-border bg-muted/50 text-foreground"
                      }`}
                    >
                      <p>{message.text}</p>
                      {message.shipments?.length ? (
                        <ul className="mt-2 space-y-1.5">
                          {message.shipments.map((shipment) => (
                            <li key={shipment.id} className="flex items-center justify-between gap-2 rounded-lg bg-white px-2 py-1.5">
                              <span className="text-[11.5px] font-medium">{shipment.shipmentId}</span>
                              <span className="truncate text-[11px] text-muted-foreground">{shipment.customerName}</span>
                              <StatusPill value={shipment.status} />
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title={copy.connection}>
            <div className="space-y-2 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Assistant</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className={`h-1.5 w-1.5 rounded-full ${context.isError ? "bg-rose-500" : context.isLoading ? "bg-amber-400" : "bg-emerald-500"}`} />
                  {connectionLabel}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Mode</span>
                <span className={`font-medium ${context.data?.configured ? "text-emerald-700" : "text-amber-700"}`}>
                  {context.data?.configured ? copy.liveMode : copy.testMode}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Intent engine</span>
                <span className="text-right text-[11.5px]">
                  {context.data?.configured ? "Gemini (server-side)" : "Rule-based (Gemini key not set)"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Signed in as</span>
                <span className="text-right text-[11.5px] capitalize">{String(session?.actor?.role || "").replace(/_/g, " ")}</span>
              </div>
              {context.data?.driverName ? (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Driver profile</span>
                  <span className="text-[11.5px]">{context.data.driverName}</span>
                </div>
              ) : null}
            </div>
          </Panel>

          <Panel title={copy.activity}>
            {activity.length === 0 ? (
              <p className="text-[12px] text-muted-foreground">{copy.emptyActivity}</p>
            ) : (
              <ol className="space-y-2.5">
                {activity.slice(-8).map((step) => (
                  <li key={step.id} className="flex gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                    <div>
                      <p className="text-[11.5px] leading-snug text-foreground">{step.label}</p>
                      <p className="text-[10px] text-muted-foreground">{step.at}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          {context.data?.shipments?.length ? (
            <Panel title={copy.shipmentsTitle} subtitle="Visible to your role">
              <ul className="space-y-1.5">
                {context.data.shipments.slice(0, 6).map((shipment) => (
                  <li key={shipment.id} className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="font-medium">{shipment.shipmentId}</span>
                    <StatusPill value={shipment.status} />
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}