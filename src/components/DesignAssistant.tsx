import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  MessageCircle,
  Send,
  X,
  RotateCcw,
  Check,
  Copy,
  Trash2,
  FileText,
  Sparkles,
} from 'lucide-react';
import {
  BriefData,
  GUIDED_QUESTIONS,
  SavedBrief,
  SITE,
  buildWhatsAppUrl,
  formatBriefText,
} from '../data/siteData';
import { submitInquiryToStudio } from '../services/studioStore';
import { rememberTrackingCode } from './OrderTrackerSection';

export type AssistantMode = 'guided' | 'ai' | 'saved';

interface ChatBubble {
  id: string;
  sender: 'bot' | 'me';
  text: string;
}

interface DesignAssistantProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  initialContext: { label: string; nonce: number } | null;
  onOrderTracked?: (trackingCode: string) => void;
}

const STORAGE_KEY = 'smartdon_saved_briefs_v1';

function loadSavedBriefs(): SavedBrief[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedBrief[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function DesignAssistant({
  isOpen,
  onOpen,
  onClose,
  initialContext,
  onOrderTracked,
}: DesignAssistantProps) {
  const [mode, setMode] = useState<AssistantMode>('guided');
  const [step, setStep] = useState(0);
  const [brief, setBrief] = useState<BriefData>({});
  const [guidedDone, setGuidedDone] = useState(false);

  const [messages, setMessages] = useState<ChatBubble[]>([]);
  const [aiHistory, setAiHistory] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [aiBrief, setAiBrief] = useState<BriefData | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [inputValue, setInputValue] = useState('');
  const [savedBriefs, setSavedBriefs] = useState<SavedBrief[]>(() => loadSavedBriefs());
  const [copiedBriefId, setCopiedBriefId] = useState<string | null>(null);
  const [studioSaveStatus, setStudioSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [latestTrackingCode, setLatestTrackingCode] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedBriefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedBriefs]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, guidedDone, aiBrief, mode, isOpen]);

  useEffect(() => {
    if (isOpen && mode !== 'saved') {
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isOpen, mode]);

  const startGuidedFlow = (prefillStyleOrType?: string) => {
    const firstQ = GUIDED_QUESTIONS[0];
    const initialMessages: ChatBubble[] = [];

    if (prefillStyleOrType) {
      initialMessages.push({
        id: 'intro-ctx',
        sender: 'bot',
        text: `Great choice! I’ve noted "${prefillStyleOrType}" for your brief. Let’s fill in the rest in a few quick steps.`,
      });
      setBrief({ style: prefillStyleOrType });
    } else {
      setBrief({});
    }

    initialMessages.push({
      id: 'q-0',
      sender: 'bot',
      text: firstQ.prompt,
    });

    setMessages(initialMessages);
    setStep(0);
    setGuidedDone(false);
    setAiError(null);
  };

  useEffect(() => {
    if (messages.length === 0) {
      startGuidedFlow();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (initialContext) {
      setMode('guided');
      startGuidedFlow(initialContext.label);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialContext]);

  const persistBrief = (completed: BriefData) => {
    const entry: SavedBrief = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
      brief: completed,
    };
    setSavedBriefs((prev) => [entry, ...prev].slice(0, 20));
    setStudioSaveStatus('saving');
    setLatestTrackingCode(null);
    submitInquiryToStudio(completed)
      .then(({ trackingCode }) => {
        setStudioSaveStatus('saved');
        setLatestTrackingCode(trackingCode);
        rememberTrackingCode(trackingCode);
        onOrderTracked?.(trackingCode);
      })
      .catch(() => setStudioSaveStatus('error'));
  };

  const startAiConversation = async () => {
    setMode('ai');
    setAiError(null);
    setAiBrief(null);
    const starter: Array<{ role: 'user' | 'assistant'; content: string }> = [
      {
        role: 'user',
        content: 'Hi! I would like help creating a design brief for Smart Don Graphics.',
      },
    ];
    setMessages([
      {
        id: 'ai-boot',
        sender: 'bot',
        text: 'Connecting to Smart Don’s AI design assistant...',
      },
    ]);
    setBusy(true);
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: starter }),
      });
      const data = (await res.json()) as {
        reply?: string;
        brief?: BriefData | null;
        error?: string;
      };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Assistant service is currently unavailable.');
      }
      setAiHistory([...starter, { role: 'assistant', content: data.reply }]);
      setMessages([{ id: `ai-${Date.now()}`, sender: 'bot', text: data.reply }]);
      if (data.brief) {
        setAiBrief(data.brief);
        persistBrief(data.brief);
      }
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'Unable to reach AI design assistant.';
      setAiError(errMsg);
      setMessages([
        {
          id: 'ai-err',
          sender: 'bot',
          text: `${errMsg} You can switch to Guided Brief anytime to build your WhatsApp brief offline in 9 quick steps.`,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const handleGuidedAnswer = (rawText: string) => {
    const text = rawText.trim();
    if (!text || guidedDone) return;

    const currentQ = GUIDED_QUESTIONS[step];
    const updatedBrief: BriefData = {
      ...brief,
      [currentQ.key]: text,
    };
    setBrief(updatedBrief);

    const nextMessages: ChatBubble[] = [
      ...messages,
      { id: `me-${Date.now()}`, sender: 'me', text },
    ];

    const nextStep = step + 1;
    if (nextStep < GUIDED_QUESTIONS.length) {
      const nextQ = GUIDED_QUESTIONS[nextStep];
      const promptText = nextQ.prompt.replace('{name}', updatedBrief.name || 'there');
      nextMessages.push({
        id: `q-${nextStep}-${Date.now()}`,
        sender: 'bot',
        text: promptText,
      });
      setMessages(nextMessages);
      setStep(nextStep);
    } else {
      const summary = formatBriefText(updatedBrief);
      nextMessages.push({
        id: `done-${Date.now()}`,
        sender: 'bot',
        text: `Here’s your design brief:\n${summary}`,
      });
      setMessages(nextMessages);
      setGuidedDone(true);
      persistBrief(updatedBrief);
    }
  };

  const handleAiSend = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || busy || aiBrief) return;

    const nextHistory = [...aiHistory, { role: 'user' as const, content: text }];
    setAiHistory(nextHistory);
    setMessages((prev) => [
      ...prev,
      { id: `me-${Date.now()}`, sender: 'me', text },
    ]);
    setBusy(true);
    setAiError(null);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextHistory }),
      });
      const data = (await res.json()) as {
        reply?: string;
        brief?: BriefData | null;
        error?: string;
      };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Could not get a response from the assistant.');
      }

      setAiHistory([...nextHistory, { role: 'assistant', content: data.reply }]);
      setMessages((prev) => [
        ...prev,
        { id: `bot-${Date.now()}`, sender: 'bot', text: data.reply! },
      ]);
      if (data.brief) {
        setAiBrief(data.brief);
        persistBrief(data.brief);
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Connection failed.';
      setAiError(errMsg);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    const text = inputValue;
    setInputValue('');
    if (mode === 'guided') {
      handleGuidedAnswer(text);
    } else if (mode === 'ai') {
      handleAiSend(text);
    }
  };

  const copyBriefText = async (id: string, data: BriefData) => {
    const text = formatBriefText(data);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBriefId(id);
      setTimeout(() => setCopiedBriefId((curr) => (curr === id ? null : curr)), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const activeChips =
    mode === 'guided' && !guidedDone ? GUIDED_QUESTIONS[step]?.chips : undefined;
  const activeCompletedBrief = mode === 'guided' ? (guidedDone ? brief : null) : aiBrief;

  return (
    <>
      {/* Compact bottom-right floating controls (respects mobile sticky height <= 15%) */}
      {!isOpen && (
        <div className="fixed right-3 sm:right-4 bottom-3 sm:bottom-4 z-40 pb-[env(safe-area-inset-bottom,0px)] flex items-center gap-2">
          <a
            href={buildWhatsAppUrl(SITE.messages.general)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white shadow-lg transition-transform duration-150 hover:scale-105"
          >
            <MessageCircle className="w-6 h-6" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={onOpen}
            className="inline-flex items-center gap-2 min-h-[48px] px-4 py-2.5 rounded-full bg-[#ff3d81] hover:bg-[#e1286a] text-white font-semibold text-sm shadow-lg transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Chat about your design</span>
            {savedBriefs.length > 0 && (
              <span className="tabular-nums text-xs bg-white/20 px-1.5 py-0.5 rounded-full">
                {savedBriefs.length}
              </span>
            )}
          </button>
        </div>
      )}

      {/* Assistant Panel */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Smart Don design brief assistant"
          className="fixed inset-0 sm:inset-auto sm:right-4 sm:bottom-4 z-50 w-full sm:w-[410px] h-[100dvh] sm:h-[600px] sm:max-h-[calc(100dvh-2rem)] flex flex-col bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] sm:rounded-2xl border-0 sm:border border-[#d8d3f5] dark:border-[#2d2a6b] shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="bg-[#14123a] text-white px-4 py-3 flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold truncate">
                Smart Don’s design assistant
              </h3>
              <p className="text-xs text-[#cfcbff] tabular-nums">
                {mode === 'guided' &&
                  (guidedDone
                    ? 'Brief ready to send'
                    : `Step ${step + 1} of ${GUIDED_QUESTIONS.length}`)}
                {mode === 'ai' && 'Smart Chat mode'}
                {mode === 'saved' && `${savedBriefs.length} saved brief${savedBriefs.length === 1 ? '' : 's'}`}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close design assistant"
              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full hover:bg-white/10 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="px-3 py-2 bg-[#f4f1ff] dark:bg-[#0e0d28] border-b border-[#d8d3f5] dark:border-[#2d2a6b] flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('guided');
                if (messages.length === 0 || aiHistory.length > 0) {
                  setAiHistory([]);
                  startGuidedFlow();
                }
              }}
              className={`flex-1 min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'guided'
                  ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                  : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
              }`}
            >
              Guided Brief
            </button>

            <button
              type="button"
              onClick={() => {
                if (mode !== 'ai') startAiConversation();
              }}
              className={`flex-1 inline-flex items-center justify-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'ai'
                  ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                  : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Smart Chat</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('saved')}
              className={`flex-1 min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                mode === 'saved'
                  ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                  : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
              }`}
            >
              Saved ({savedBriefs.length})
            </button>
          </div>

          {/* Body */}
          {mode === 'saved' ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {savedBriefs.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <p className="font-display font-bold text-base text-[#14123a] dark:text-white">
                    No saved briefs yet
                  </p>
                  <p className="text-sm text-[#5b5880] dark:text-[#b3afdd] mt-1">
                    Complete a brief in Guided Brief or Smart Chat and it will appear here.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('guided');
                      startGuidedFlow();
                    }}
                    className="mt-4 inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-full bg-[#ff3d81] text-white text-xs font-semibold cursor-pointer"
                  >
                    Start a brief
                  </button>
                </div>
              ) : (
                savedBriefs.map((item) => {
                  const formatted = formatBriefText(item.brief);
                  const waHref = buildWhatsAppUrl(
                    `Hello Smart Don, I’d like a design. My brief:\n${formatted}`,
                  );
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-[#5b5880] dark:text-[#b3afdd]">
                        <span>{new Date(item.createdAt).toLocaleString()}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSavedBriefs((prev) => prev.filter((b) => b.id !== item.id))
                          }
                          aria-label="Delete saved brief"
                          className="p-1 hover:text-[#ff3d81] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-[#1c1a3d] dark:text-[#f1eeff] leading-relaxed">
                        {formatted}
                      </pre>
                      <div className="flex items-center gap-2 pt-1">
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs font-semibold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Send on WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => copyBriefText(item.id, item.brief)}
                          className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] text-xs font-semibold cursor-pointer"
                        >
                          {copiedBriefId === item.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#1faa59]" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <>
              {/* Messages stream */}
              <div
                ref={scrollRef}
                aria-live="polite"
                className="flex-1 overflow-y-auto p-4 space-y-2.5 flex flex-col"
              >
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                      m.sender === 'me'
                        ? 'self-end bg-[#3a36ff] text-white rounded-br-sm'
                        : 'self-start bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#1c1a3d] dark:text-[#f1eeff] rounded-bl-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                ))}

                {busy && (
                  <div className="self-start px-3.5 py-2 rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] text-xs text-[#5b5880] dark:text-[#b3afdd]">
                    Thinking...
                  </div>
                )}

                {aiError && mode === 'ai' && (
                  <div className="self-start rounded-xl border border-[#ff3d81]/40 bg-[#ff3d81]/10 p-3 text-xs space-y-2">
                    <p className="text-[#14123a] dark:text-white font-semibold">
                      Smart Chat couldn’t connect: {aiError}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('guided');
                        setAiHistory([]);
                        startGuidedFlow();
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#14123a] text-white text-xs font-semibold cursor-pointer"
                    >
                      Switch to Guided Brief
                    </button>
                  </div>
                )}

                {activeCompletedBrief && (
                  <div className="self-stretch rounded-2xl bg-[#14123a] text-white p-4 space-y-3 mt-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#ffb400]">
                        {studioSaveStatus === 'saved'
                          ? 'Saved in Studio Inbox'
                          : studioSaveStatus === 'saving'
                            ? 'Saving to Studio Inbox...'
                            : 'Ready to send'}
                      </p>
                      {latestTrackingCode && (
                        <span className="font-mono text-xs font-bold text-white">
                          Code: {latestTrackingCode}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      <a
                        href={buildWhatsAppUrl(
                          `Hello Smart Don, I’d like a design.${latestTrackingCode ? ` Tracking Code: ${latestTrackingCode}.` : ''} My brief:\n${formatBriefText(activeCompletedBrief)}`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold"
                      >
                        <MessageCircle className="w-4 h-4" aria-hidden="true" />
                        <span>Send to Smart Don on WhatsApp</span>
                      </a>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => copyBriefText('active', activeCompletedBrief)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
                        >
                          {copiedBriefId === 'active' ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#ffb400]" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy brief</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (mode === 'guided') startGuidedFlow();
                            else startAiConversation();
                          }}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>New brief</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Quick-reply option chips */}
              {activeChips && activeChips.length > 0 && (
                <div className="px-3 pb-2 flex flex-wrap gap-1.5 shrink-0">
                  {activeChips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleGuidedAnswer(chip)}
                      className="min-h-[34px] px-3 py-1 rounded-full border border-[#3a36ff] text-xs font-semibold text-[#1c1a3d] dark:text-[#f1eeff] hover:bg-[#3a36ff] hover:text-white transition-colors cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}

              {/* Input Bar */}
              <form
                onSubmit={handleSubmit}
                className="p-2.5 border-t border-[#d8d3f5] dark:border-[#2d2a6b] flex items-center gap-2 shrink-0 bg-white dark:bg-[#1a1850]"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  disabled={busy || Boolean(activeCompletedBrief)}
                  placeholder={
                    activeCompletedBrief
                      ? 'Brief complete — send on WhatsApp above'
                      : 'Type your answer...'
                  }
                  aria-label="Your answer"
                  className="flex-1 min-w-0 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] placeholder:text-[#5b5880] dark:placeholder:text-[#b3afdd] focus:outline-none focus:ring-2 focus:ring-[#ff3d81] disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={busy || !inputValue.trim() || Boolean(activeCompletedBrief)}
                  aria-label="Send message"
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[42px] px-3.5 rounded-xl bg-[#ffb400] hover:bg-[#ff3d81] text-[#14123a] hover:text-white font-semibold transition-colors disabled:opacity-45 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
}
