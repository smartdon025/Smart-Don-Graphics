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
  Mic,
  MicOff,
  PhoneOff,
  Sparkles,
  Volume2,
  ImagePlus,
} from 'lucide-react';
import {
  BriefData,
  GUIDED_QUESTIONS,
  GUIDED_QUESTIONS_FR,
  PriceItem,
  SavedBrief,
  SITE,
  buildWhatsAppUrl,
  formatBriefText,
} from '../data/siteData';
import { AppLang } from '../utils/i18n';
import { PromoDealDoc, submitInquiryToStudio } from '../services/studioStore';
import { optimizePortfolioImage } from '../utils/imageOptimizer';
import { rememberTrackingCode } from './OrderTrackerSection';
import {
  decodePcm24kHzToAudioBuffer,
  float32ToPcm16Base64,
} from '../utils/liveAudio';

export type AssistantMode = 'guided' | 'templates' | 'ai' | 'voice' | 'saved';

type VoiceStatus = 'idle' | 'connecting' | 'live' | 'speaking' | 'error';

const AI_QUICK_PROMPTS = [
  'Price for a birthday flyer?',
  'Do you design for international clients?',
  'I need a business logo & call card',
  'Certificate or invitation card quote',
];

interface BriefTemplateField {
  id: string;
  label: string;
  placeholder: string;
  required?: boolean;
}

interface BriefTemplateDef {
  id: string;
  label: string;
  designType: string;
  defaultSize: string;
  fields: BriefTemplateField[];
}

const OCCASION_TEMPLATES: BriefTemplateDef[] = [
  {
    id: 'certificate',
    label: 'Certificate / Citation',
    designType: 'Certificate / Citation design',
    defaultSize: 'Print (A4 Landscape / Frame)',
    fields: [
      { id: 'clientName', label: 'Your name', placeholder: 'e.g. Pastor Isaac / Hajia Mariam', required: true },
      { id: 'phone', label: 'Your WhatsApp / phone', placeholder: 'e.g. 053 771 4873', required: true },
      { id: 'org', label: 'Church / School / Organization', placeholder: 'e.g. Tamale Grace Academy' },
      { id: 'honoree', label: 'Honoree / Recipient full name(s)', placeholder: 'e.g. Mr. Abdul-Rashid Yakubu', required: true },
      { id: 'awardTitle', label: 'Award / Citation title', placeholder: 'e.g. Certificate of Appreciation / Leadership Citation' },
      { id: 'wording', label: 'Main citation / wording & date', placeholder: 'Short message + presentation date' },
      { id: 'signatories', label: 'Signatories (names & titles)', placeholder: 'e.g. Headmaster & PTA Chairman' },
      { id: 'style', label: 'Colours / border style', placeholder: 'e.g. Royal blue & gold foil look' },
    ],
  },
  {
    id: 'invitation',
    label: 'Invitation Card',
    designType: 'Invitation card design',
    defaultSize: 'WhatsApp + Print (A5)',
    fields: [
      { id: 'clientName', label: 'Your name', placeholder: 'e.g. Fatima & Sule', required: true },
      { id: 'phone', label: 'Your WhatsApp / phone', placeholder: 'e.g. 054 123 4567', required: true },
      { id: 'eventType', label: 'Occasion', placeholder: 'e.g. Wedding, Naming Ceremony, Graduation Dinner', required: true },
      { id: 'hosts', label: 'Celebrant / Couple / Family names', placeholder: 'Names to appear boldly on the card' },
      { id: 'dateTime', label: 'Date & time', placeholder: 'e.g. Saturday 24th Jan · 10:00 AM' },
      { id: 'venue', label: 'Venue / location', placeholder: 'e.g. Radach Lodge, Tamale' },
      { id: 'rsvp', label: 'RSVP / Dress code / Colours', placeholder: 'e.g. White & Gold · RSVP 024...' },
    ],
  },
  {
    id: 'music',
    label: 'Music Cover',
    designType: 'Music cover artwork',
    defaultSize: 'Square (3000×3000 streaming)',
    fields: [
      { id: 'clientName', label: 'Your name', placeholder: 'e.g. Manager / Artist name', required: true },
      { id: 'phone', label: 'Your WhatsApp / phone', placeholder: 'e.g. 053 771 4873', required: true },
      { id: 'artist', label: 'Artist / Stage name', placeholder: 'e.g. Maccasio / Fancy Gadam style', required: true },
      { id: 'title', label: 'Song / EP / Album title', placeholder: 'e.g. Northern Star (Single)', required: true },
      { id: 'featuring', label: 'Featuring & Producer credits', placeholder: 'Optional ft. artist / Prod. by' },
      { id: 'mood', label: 'Vibe, colours & photo idea', placeholder: 'e.g. Moody dark purple, flame glow, Parental Advisory' },
    ],
  },
  {
    id: 'callcard',
    label: 'Call Card (1 or 2 sided)',
    designType: 'Call card design',
    defaultSize: 'Standard Print (3.5×2 in)',
    fields: [
      { id: 'clientName', label: 'Your name', placeholder: 'Your full name', required: true },
      { id: 'phone', label: 'Your WhatsApp / phone', placeholder: 'e.g. 025 720 1644', required: true },
      { id: 'sides', label: 'One sided or Two sided?', placeholder: 'e.g. Two sided (Front & Back)', required: true },
      { id: 'business', label: 'Business / Title / Role', placeholder: 'e.g. CEO, Northern Agro Supplies' },
      { id: 'details', label: 'Contacts, location & services list', placeholder: 'Phone numbers, email, Tamale address, services' },
      { id: 'style', label: 'Brand colours & QR code?', placeholder: 'e.g. Navy & gold, add WhatsApp QR code' },
    ],
  },
  {
    id: 'flyer',
    label: 'Business / Event Flyer',
    designType: 'Business ad / Event flyer',
    defaultSize: 'Social media + Print',
    fields: [
      { id: 'clientName', label: 'Your name', placeholder: 'Your name', required: true },
      { id: 'phone', label: 'Your WhatsApp / phone', placeholder: 'e.g. 053 771 4873', required: true },
      { id: 'headline', label: 'Main headline / Event or Promo title', placeholder: 'e.g. Weekend Clearance Sale 30% Off', required: true },
      { id: 'bodyText', label: 'Products, prices, date & venue', placeholder: 'Key details, offers, date, venue' },
      { id: 'cta', label: 'Order / Contact line on flyer', placeholder: 'Phone number, delivery info, social handle' },
      { id: 'style', label: 'Preferred colours & deadline', placeholder: 'e.g. Bright yellow & pink · Needed tomorrow' },
    ],
  },
];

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
  prices?: PriceItem[];
  promoDeals?: PromoDealDoc[];
  lang?: AppLang;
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
  prices = [],
  promoDeals = [],
  lang = 'en',
  onOrderTracked,
}: DesignAssistantProps) {
  const isFr = lang === 'fr';
  const guidedQuestions = isFr ? GUIDED_QUESTIONS_FR : GUIDED_QUESTIONS;
  const [showMobileFab, setShowMobileFab] = useState(false);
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
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(OCCASION_TEMPLATES[0].id);
  const [templateValues, setTemplateValues] = useState<Record<string, string>>({});
  const [templateError, setTemplateError] = useState<string | null>(null);
  const [templateSubmittedBrief, setTemplateSubmittedBrief] = useState<BriefData | null>(null);
  const [templatePhotoUrl, setTemplatePhotoUrl] = useState('');
  const [attachingTemplatePhoto, setAttachingTemplatePhoto] = useState(false);
  const templatePhotoInputRef = useRef<HTMLInputElement | null>(null);
  const [briefPhotoUrl, setBriefPhotoUrl] = useState('');
  const [attachingBriefPhoto, setAttachingBriefPhoto] = useState(false);
  const [briefPhotoError, setBriefPhotoError] = useState<string | null>(null);
  const briefPhotoInputRef = useRef<HTMLInputElement | null>(null);

  // Live Voice AI state & refs (avoid stale closures inside audio/socket callbacks)
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceTranscripts, setVoiceTranscripts] = useState<ChatBubble[]>([]);
  const [voiceBrief, setVoiceBrief] = useState<BriefData | null>(null);
  const [voiceNoteInput, setVoiceNoteInput] = useState('');

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const voiceMutedRef = useRef<boolean>(false);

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
    const onScroll = () => {
      setShowMobileFab(window.scrollY > 180);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    voiceMutedRef.current = voiceMuted;
  }, [voiceMuted]);

  const stopVoicePlayback = () => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped source
      }
    }
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  };

  const stopLiveVoiceSession = (nextStatus: VoiceStatus = 'idle') => {
    stopVoicePlayback();
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      void outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }
    setVoiceStatus(nextStatus);
  };

  useEffect(() => {
    if (!isOpen || mode !== 'voice') {
      if (wsRef.current || mediaStreamRef.current) {
        stopLiveVoiceSession('idle');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mode]);

  useEffect(() => {
    return () => {
      stopLiveVoiceSession('idle');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, guidedDone, aiBrief, voiceTranscripts, voiceBrief, mode, isOpen]);

  useEffect(() => {
    if (isOpen && (mode === 'guided' || mode === 'ai')) {
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isOpen, mode]);

  const startGuidedFlow = (prefillStyleOrType?: string) => {
    const firstQ = guidedQuestions[0];
    const initialMessages: ChatBubble[] = [];

    if (prefillStyleOrType) {
      initialMessages.push({
        id: 'intro-ctx',
        sender: 'bot',
        text: isFr
          ? `Excellent choix ! J’ai noté « ${prefillStyleOrType} » pour votre brief. Complétons le reste en quelques étapes.`
          : `Great choice! I’ve noted "${prefillStyleOrType}" for your brief. Let’s fill in the rest in a few quick steps.`,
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
    setBriefPhotoUrl('');
    setBriefPhotoError(null);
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

  const withAttachedBriefPhoto = (data: BriefData): BriefData => {
    if (!briefPhotoUrl || data.clientPhotoUrl) return data;
    return {
      ...data,
      assets: data.assets
        ? `${data.assets} (Photo/logo attached)`
        : 'Client photo/logo attached in Studio Inbox',
      clientPhotoUrl: briefPhotoUrl,
    };
  };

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

  const streamAssistantTurn = async (
    history: Array<{ role: 'user' | 'assistant'; content: string }>,
    botBubbleId: string,
  ): Promise<{ reply: string; brief: BriefData | null }> => {
    const livePricingPayload = [
      ...prices.map((p) => ({
        service: p.service,
        price: p.price,
        isNumeric: p.isNumeric,
      })),
      ...promoDeals
        .filter((d) => d.active)
        .map((d) => ({
          service: `${d.title} (Promo Bundle)`,
          price: d.bundlePrice,
          isNumeric: /^\d+(\.\d+)?$/.test(d.bundlePrice.trim()),
        })),
    ];

    const res = await fetch('/api/assistant/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: history,
        pricing: livePricingPayload,
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!res.ok) {
      let msg = 'Assistant service is temporarily busy. Please try again.';
      try {
        const errJson = (await res.json()) as { error?: string };
        if (errJson.error) msg = errJson.error;
      } catch {
        // Ignore parse error
      }
      throw new Error(msg);
    }

    if (!res.body || !contentType.includes('text/event-stream')) {
      const data = (await res.json()) as {
        reply?: string;
        brief?: BriefData | null;
        error?: string;
      };
      if (!data.reply) throw new Error(data.error || 'Could not reach Smart Chat.');
      return { reply: data.reply, brief: data.brief ?? null };
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let sseBuffer = '';
    let streamedText = '';
    let finalReply = '';
    let finalBrief: BriefData | null = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      sseBuffer += decoder.decode(value, { stream: true });
      const events = sseBuffer.split('\n\n');
      sseBuffer = events.pop() ?? '';

      for (const rawEvent of events) {
        const dataLine = rawEvent
          .split('\n')
          .find((l) => l.startsWith('data:'));
        if (!dataLine) continue;
        const jsonStr = dataLine.slice(5).trim();
        if (!jsonStr) continue;

        let parsed: {
          type?: string;
          text?: string;
          reply?: string;
          brief?: BriefData | null;
          error?: string;
        };
        try {
          parsed = JSON.parse(jsonStr) as typeof parsed;
        } catch {
          continue;
        }

        if (parsed.type === 'delta' && parsed.text) {
          streamedText += parsed.text;
          setMessages((prev) => {
            const exists = prev.some((m) => m.id === botBubbleId);
            if (exists) {
              return prev.map((m) =>
                m.id === botBubbleId ? { ...m, text: streamedText } : m,
              );
            }
            return [...prev, { id: botBubbleId, sender: 'bot', text: streamedText }];
          });
        } else if (parsed.type === 'done') {
          finalReply = parsed.reply || streamedText;
          finalBrief = parsed.brief ?? null;
        } else if (parsed.type === 'error') {
          throw new Error(parsed.error || 'Smart Chat encountered a temporary issue.');
        }
      }
    }

    const replyText = (finalReply || streamedText).trim();
    if (!replyText) {
      throw new Error('Smart Chat returned an empty response. Please try again.');
    }
    return { reply: replyText, brief: finalBrief };
  };

  const startAiConversation = async (seedLabel?: string) => {
    setMode('ai');
    setAiError(null);
    setAiBrief(null);
    setBriefPhotoUrl('');
    setBriefPhotoError(null);
    const introPrompt = seedLabel
      ? `Hi! I would like help designing "${seedLabel}" with Smart Don Graphics.`
      : 'Hi! I would like help creating a design brief for Smart Don Graphics.';
    const starter: Array<{ role: 'user' | 'assistant'; content: string }> = [
      { role: 'user', content: introPrompt },
    ];
    const botBubbleId = `ai-${Date.now()}`;
    setMessages([
      {
        id: botBubbleId,
        sender: 'bot',
        text: 'Connecting to Smart Don’s live AI assistant...',
      },
    ]);
    setBusy(true);
    try {
      const result = await streamAssistantTurn(starter, botBubbleId);
      setAiHistory([...starter, { role: 'assistant', content: result.reply }]);
      setMessages([{ id: botBubbleId, sender: 'bot', text: result.reply }]);
      if (result.brief) {
        const enriched = withAttachedBriefPhoto(result.brief);
        setAiBrief(enriched);
        setBriefPhotoUrl('');
        persistBrief(enriched);
      }
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'Unable to reach AI design assistant.';
      setAiHistory(starter);
      setAiError(errMsg);
      setMessages([
        {
          id: 'ai-err',
          sender: 'bot',
          text: 'Welcome to Smart Don Graphics! Tap Retry below or type your message — I can help with prices, flyers, logos, printing, and your design brief.',
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const handleGuidedAnswer = (rawText: string) => {
    const text = rawText.trim();
    if (!text || guidedDone) return;

    const currentQ = guidedQuestions[step];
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
    if (nextStep < guidedQuestions.length) {
      const nextQ = guidedQuestions[nextStep];
      const promptText = nextQ.prompt.replace('{name}', updatedBrief.name || (isFr ? 'à vous' : 'there'));
      nextMessages.push({
        id: `q-${nextStep}-${Date.now()}`,
        sender: 'bot',
        text: promptText,
      });
      setMessages(nextMessages);
      setStep(nextStep);
    } else {
      const completed = withAttachedBriefPhoto(updatedBrief);
      const summary = formatBriefText(completed);
      nextMessages.push({
        id: `done-${Date.now()}`,
        sender: 'bot',
        text: isFr
          ? `Voici votre brief de design :\n${summary}`
          : `Here’s your design brief:\n${summary}`,
      });
      setBrief(completed);
      setMessages(nextMessages);
      setGuidedDone(true);
      setBriefPhotoUrl('');
      persistBrief(completed);
    }
  };

  const handleAiSend = async (rawText: string, reuseHistory?: Array<{ role: 'user' | 'assistant'; content: string }>) => {
    const text = rawText.trim();
    if ((!text && !reuseHistory) || busy || aiBrief) return;

    const nextHistory = reuseHistory
      ? reuseHistory
      : [...aiHistory, { role: 'user' as const, content: text }];

    if (!reuseHistory) {
      setAiHistory(nextHistory);
      setMessages((prev) => [
        ...prev,
        { id: `me-${Date.now()}`, sender: 'me', text },
      ]);
    }

    const botBubbleId = `bot-${Date.now()}`;
    setBusy(true);
    setAiError(null);

    try {
      const result = await streamAssistantTurn(nextHistory, botBubbleId);
      setAiHistory([...nextHistory, { role: 'assistant', content: result.reply }]);
      setMessages((prev) => {
        const exists = prev.some((m) => m.id === botBubbleId);
        if (exists) {
          return prev.map((m) => (m.id === botBubbleId ? { ...m, text: result.reply } : m));
        }
        return [...prev, { id: botBubbleId, sender: 'bot', text: result.reply }];
      });
      if (result.brief) {
        const enriched = withAttachedBriefPhoto(result.brief);
        setAiBrief(enriched);
        setBriefPhotoUrl('');
        persistBrief(enriched);
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Connection failed.';
      setMessages((prev) => prev.filter((m) => m.id !== botBubbleId));
      setAiError(errMsg);
    } finally {
      setBusy(false);
    }
  };

  const appendVoiceTranscript = (sender: 'bot' | 'me', chunk: string) => {
    const clean = chunk;
    if (!clean) return;
    setVoiceTranscripts((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.sender === sender) {
        return prev.map((item, idx) =>
          idx === prev.length - 1 ? { ...item, text: `${item.text}${clean}` } : item,
        );
      }
      return [...prev, { id: `v-${sender}-${Date.now()}`, sender, text: clean }];
    });
  };

  const startLiveVoiceSession = async () => {
    if (voiceStatus === 'connecting' || voiceStatus === 'live' || voiceStatus === 'speaking') {
      return;
    }
    setVoiceError(null);
    setVoiceBrief(null);
    setVoiceMuted(false);
    voiceMutedRef.current = false;
    setVoiceTranscripts([
      {
        id: 'v-init',
        sender: 'bot',
        text: 'Starting microphone & connecting to Smart Don’s Live Voice AI...',
      },
    ]);
    setVoiceStatus('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const InputAudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const inputCtx = new InputAudioCtx({ sampleRate: 16000 });
      const outputCtx = new InputAudioCtx({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/live-assistant`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!inputCtxRef.current || !mediaStreamRef.current) return;
        const source = inputCtxRef.current.createMediaStreamSource(mediaStreamRef.current);
        const processor = inputCtxRef.current.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;
        const actualSampleRate = inputCtxRef.current.sampleRate || 16000;

        processor.onaudioprocess = (event) => {
          if (voiceMutedRef.current) return;
          if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
          const channel = event.inputBuffer.getChannelData(0);
          const base64 = float32ToPcm16Base64(channel, actualSampleRate);
          wsRef.current.send(JSON.stringify({ type: 'audio', data: base64 }));
        };

        source.connect(processor);
        processor.connect(inputCtxRef.current.destination);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as {
            type?: string;
            data?: string;
            text?: string;
            brief?: BriefData;
            message?: string;
          };

          if (msg.type === 'ready') {
            setVoiceStatus('live');
            setVoiceTranscripts([
              {
                id: 'v-ready',
                sender: 'bot',
                text: 'Connected! Speak naturally — ask about flyers, logos, prices, or start giving your design details.',
              },
            ]);
          } else if (msg.type === 'audio' && msg.data && outputCtxRef.current) {
            setVoiceStatus('speaking');
            const outCtx = outputCtxRef.current;
            if (outCtx.state === 'suspended') {
              void outCtx.resume();
            }
            const audioBuffer = decodePcm24kHzToAudioBuffer(outCtx, msg.data);
            const src = outCtx.createBufferSource();
            src.buffer = audioBuffer;
            src.connect(outCtx.destination);
            const startAt = Math.max(outCtx.currentTime, nextStartTimeRef.current);
            src.start(startAt);
            nextStartTimeRef.current = startAt + audioBuffer.duration;
            activeSourcesRef.current.push(src);
            src.onended = () => {
              activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== src);
              if (activeSourcesRef.current.length === 0) {
                setVoiceStatus((curr) => (curr === 'speaking' ? 'live' : curr));
              }
            };
          } else if (msg.type === 'interrupted') {
            stopVoicePlayback();
            setVoiceStatus((curr) => (curr === 'speaking' ? 'live' : curr));
          } else if (msg.type === 'turnComplete') {
            setVoiceStatus((curr) => (curr === 'speaking' && activeSourcesRef.current.length === 0 ? 'live' : curr));
          } else if (msg.type === 'inputTranscript' && msg.text) {
            appendVoiceTranscript('me', msg.text);
          } else if (msg.type === 'outputTranscript' && msg.text) {
            appendVoiceTranscript('bot', msg.text);
          } else if (msg.type === 'brief' && msg.brief) {
            setVoiceBrief(msg.brief);
            persistBrief(msg.brief);
          } else if (msg.type === 'error') {
            setVoiceError(msg.message || 'Live Voice connection interrupted.');
            stopLiveVoiceSession('error');
          } else if (msg.type === 'closed') {
            stopLiveVoiceSession('idle');
          }
        } catch {
          // Ignore invalid socket frame
        }
      };

      ws.onerror = () => {
        setVoiceError('Could not connect Live Voice audio. Check your internet connection or use Smart Chat.');
        stopLiveVoiceSession('error');
      };

      ws.onclose = () => {
        setVoiceStatus((curr) => (curr === 'error' ? 'error' : 'idle'));
      };
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Microphone access was blocked. Allow microphone permission in your browser to talk live.'
          : err instanceof Error
            ? err.message
            : 'Unable to start microphone for Live Voice.';
      setVoiceError(msg);
      stopLiveVoiceSession('error');
    }
  };

  const handleSendVoiceNote = (e: FormEvent) => {
    e.preventDefault();
    const clean = voiceNoteInput.trim();
    if (!clean || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: 'text', text: clean }));
    appendVoiceTranscript('me', clean);
    setVoiceNoteInput('');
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

  const activeTemplate =
    OCCASION_TEMPLATES.find((t) => t.id === selectedTemplateId) ?? OCCASION_TEMPLATES[0];

  const handleTemplateSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTemplateError(null);
    for (const f of activeTemplate.fields) {
      if (f.required && !(templateValues[f.id] || '').trim()) {
        setTemplateError(`Please fill in "${f.label}".`);
        return;
      }
    }

    const detailLines = activeTemplate.fields
      .filter((f) => f.id !== 'clientName' && f.id !== 'phone' && f.id !== 'style' && f.id !== 'mood')
      .map((f) => {
        const val = (templateValues[f.id] || '').trim();
        return val ? `${f.label}: ${val}` : '';
      })
      .filter(Boolean)
      .join(' | ');

    const completed: BriefData = {
      name: (templateValues.clientName || 'Client').trim(),
      type: `${activeTemplate.designType}`,
      occasion: activeTemplate.label,
      text: detailLines || activeTemplate.label,
      style: (templateValues.style || templateValues.mood || 'Smart Don studio pick').trim(),
      assets: templatePhotoUrl
        ? 'Client photo/logo attached in Studio Inbox'
        : 'Will share photos/logo on WhatsApp',
      size: activeTemplate.defaultSize,
      deadline: 'Within 24 hours',
      phone: (templateValues.phone || '').trim(),
      clientPhotoUrl: templatePhotoUrl || undefined,
    };

    setTemplateSubmittedBrief(completed);
    setTemplatePhotoUrl('');
    persistBrief(completed);
  };

  const handlePickTemplatePhoto = async (file: File | null) => {
    if (!file) return;
    setTemplateError(null);
    setAttachingTemplatePhoto(true);
    try {
      const optimized = await optimizePortfolioImage(file);
      setTemplatePhotoUrl(optimized.dataUrl);
    } catch (err) {
      setTemplateError(err instanceof Error ? err.message : 'Could not attach image.');
    } finally {
      setAttachingTemplatePhoto(false);
    }
  };

  const handlePickBriefPhoto = async (file: File | null) => {
    if (!file) return;
    setBriefPhotoError(null);
    setAttachingBriefPhoto(true);
    try {
      const optimized = await optimizePortfolioImage(file);
      setBriefPhotoUrl(optimized.dataUrl);
    } catch (err) {
      setBriefPhotoError(err instanceof Error ? err.message : 'Could not attach photo or logo.');
    } finally {
      setAttachingBriefPhoto(false);
    }
  };

  const activeChips =
    mode === 'guided' && !guidedDone ? guidedQuestions[step]?.chips : undefined;
  const activeCompletedBrief =
    mode === 'guided'
      ? guidedDone
        ? brief
        : null
      : mode === 'templates'
        ? templateSubmittedBrief
        : mode === 'voice'
          ? voiceBrief
          : aiBrief;

  return (
    <>
      {/* Compact bottom-right floating controls (respects mobile sticky height <= 15%) */}
      {!isOpen && (
        <div
          className={`fixed right-[max(0.75rem,env(safe-area-inset-right,0px))] bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))] sm:right-4 sm:bottom-4 z-40 flex items-center gap-2 transition-all duration-200 ${
            showMobileFab
              ? 'opacity-100 translate-y-0 pointer-events-auto'
              : 'opacity-0 translate-y-3 pointer-events-none sm:opacity-100 sm:translate-y-0 sm:pointer-events-auto'
          }`}
        >
          <a
            href={buildWhatsAppUrl(SITE.messages.general)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={isFr ? 'Discuter sur WhatsApp' : 'Chat on WhatsApp'}
            className="inline-flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white shadow-lg transition-transform duration-150 hover:scale-105"
          >
            <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={onOpen}
            className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-[48px] px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full bg-[#ff3d81] hover:bg-[#e1286a] text-white font-semibold text-xs sm:text-sm shadow-lg transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">{isFr ? 'Mon brief' : 'Design brief'}</span>
            <span className="hidden sm:inline">{isFr ? 'Discuter de votre design' : 'Chat about your design'}</span>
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
          aria-label={isFr ? 'Assistant brief Smart Don' : 'Smart Don design brief assistant'}
          className="fixed inset-0 sm:inset-auto sm:right-4 sm:bottom-4 z-50 w-full sm:w-[410px] h-[100dvh] sm:h-[600px] sm:max-h-[calc(100dvh-2rem)] flex flex-col bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] sm:rounded-2xl border-0 sm:border border-[#d8d3f5] dark:border-[#2d2a6b] shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom,0px)] sm:pb-0"
        >
          {/* Header */}
          <div className="bg-[#14123a] text-white px-4 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-3 sm:py-3 flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold truncate">
                {isFr ? 'Assistant design Smart Don' : 'Smart Don’s design assistant'}
              </h3>
              <p className="text-xs text-[#cfcbff] tabular-nums">
                {mode === 'guided' &&
                  (guidedDone
                    ? isFr
                      ? 'Brief prêt à envoyer'
                      : 'Brief ready to send'
                    : isFr
                      ? `Étape ${step + 1} sur ${GUIDED_QUESTIONS.length}`
                      : `Step ${step + 1} of ${GUIDED_QUESTIONS.length}`)}
                {mode === 'templates' && `${isFr ? 'Modèle rapide' : 'Quick template'} · ${activeTemplate.label}`}
                {mode === 'ai' && (isFr ? 'Chat rapide · Réponse en direct' : 'Smart Chat · Live AI streaming')}
                {mode === 'voice' &&
                  (voiceStatus === 'live'
                    ? isFr
                      ? 'Voix en direct · Écoute'
                      : 'Live Voice · Listening'
                    : voiceStatus === 'speaking'
                      ? isFr
                        ? 'Voix en direct · Réponse'
                        : 'Live Voice · AI Speaking'
                      : voiceStatus === 'connecting'
                        ? isFr
                          ? 'Voix en direct · Connexion...'
                          : 'Live Voice · Connecting...'
                        : isFr
                          ? 'Appel vocal en direct'
                          : 'Live Voice AI Call')}
                {mode === 'saved' &&
                  (isFr
                    ? `${savedBriefs.length} brief${savedBriefs.length === 1 ? '' : 's'} enregistré${savedBriefs.length === 1 ? '' : 's'}`
                    : `${savedBriefs.length} saved brief${savedBriefs.length === 1 ? '' : 's'}`)}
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
          <div className="px-2.5 py-2 bg-[#f4f1ff] dark:bg-[#0e0d28] border-b border-[#d8d3f5] dark:border-[#2d2a6b] flex items-center gap-1 overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('guided');
                if (messages.length === 0 || aiHistory.length > 0) {
                  setAiHistory([]);
                  startGuidedFlow();
                }
              }}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'guided'
                  ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                  : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
              }`}
            >
              {isFr ? 'Guidé' : 'Guided'}
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('templates');
                setTemplateError(null);
              }}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'templates'
                  ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                  : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
              }`}
            >
              {isFr ? 'Modèles' : 'Templates'}
            </button>

            <button
              type="button"
              onClick={() => {
                if (mode !== 'ai') void startAiConversation(initialContext?.label);
              }}
              className={`inline-flex items-center justify-center gap-1 min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'ai'
                  ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                  : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{isFr ? 'Chat rapide' : 'Smart Chat'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('voice')}
              className={`inline-flex items-center justify-center gap-1 min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'voice'
                  ? 'bg-[#ff3d81] text-white'
                  : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
              }`}
            >
              <Mic className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{isFr ? 'Voix' : 'Live Voice'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('saved')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap tabular-nums shrink-0 cursor-pointer ${
                mode === 'saved'
                  ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                  : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
              }`}
            >
              {isFr ? `Sauvés (${savedBriefs.length})` : `Saved (${savedBriefs.length})`}
            </button>
          </div>

          {/* Body */}
          {mode === 'templates' ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#ff3d81]">
                  {isFr ? 'Modèles de brief rapides' : 'Occasion brief templates'}
                </p>
                <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] mt-0.5">
                  {isFr
                    ? 'Choisissez un type de design pour ne rien oublier.'
                    : 'Pick a design type so you don’t miss any names, dates, or print details.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {OCCASION_TEMPLATES.map((tpl) => {
                  const selected = tpl.id === selectedTemplateId;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        setSelectedTemplateId(tpl.id);
                        setTemplateSubmittedBrief(null);
                        setTemplateError(null);
                      }}
                      className={`min-h-[32px] px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#ff3d81] border-[#ff3d81] text-white'
                          : 'bg-[#f4f1ff] dark:bg-[#0e0d28] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#1c1a3d] dark:text-[#f1eeff]'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  );
                })}
              </div>

              {templateSubmittedBrief ? (
                <div className="rounded-2xl bg-[#14123a] text-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#ffb400]">
                      {studioSaveStatus === 'saved'
                        ? 'Saved in Studio Inbox'
                        : studioSaveStatus === 'saving'
                          ? 'Saving...'
                          : 'Template brief ready'}
                    </p>
                    {latestTrackingCode && (
                      <span className="font-mono text-xs font-bold text-white">
                        Code: {latestTrackingCode}
                      </span>
                    )}
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-xs text-[#e6e3ff] bg-white/10 rounded-xl p-3">
                    {formatBriefText(templateSubmittedBrief)}
                  </pre>
                  <div className="flex flex-col gap-2">
                    <a
                      href={buildWhatsAppUrl(
                        `Hello Smart Don, I used your ${activeTemplate.label} brief template.${latestTrackingCode ? ` Tracking Code: ${latestTrackingCode}.` : ''}\n${formatBriefText(templateSubmittedBrief)}`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Send to Smart Don on WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setTemplateSubmittedBrief(null);
                        setTemplateValues({});
                      }}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Fill another template</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleTemplateSubmit} className="space-y-3">
                  {activeTemplate.fields.map((field) => (
                    <div key={field.id}>
                      <label
                        htmlFor={`tpl-${field.id}`}
                        className="block text-xs font-bold text-[#14123a] dark:text-[#e6e3ff] mb-1"
                      >
                        {field.label}
                        {field.required && <span className="text-[#ff3d81]"> *</span>}
                      </label>
                      <input
                        id={`tpl-${field.id}`}
                        type="text"
                        value={templateValues[field.id] ?? ''}
                        onChange={(e) =>
                          setTemplateValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                        }
                        placeholder={field.placeholder}
                        className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs sm:text-sm text-[#1c1a3d] dark:text-[#f1eeff] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                      />
                    </div>
                  ))}
                  <div>
                    <span className="block text-xs font-bold text-[#14123a] dark:text-[#e6e3ff] mb-1">
                      Attach photo or logo (optional)
                    </span>
                    <input
                      ref={templatePhotoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        void handlePickTemplatePhoto(file);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={attachingTemplatePhoto}
                        onClick={() => templatePhotoInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl border border-dashed border-[#3a36ff] dark:border-[#ffb400] bg-[#f4f1ff] dark:bg-[#0e0d28] text-xs font-semibold text-[#3a36ff] dark:text-[#ffb400] cursor-pointer disabled:opacity-60"
                      >
                        <ImagePlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {attachingTemplatePhoto
                            ? 'Preparing photo...'
                            : templatePhotoUrl
                              ? 'Change photo / logo'
                              : 'Choose photo or logo'}
                        </span>
                      </button>
                      {templatePhotoUrl && (
                        <div className="flex items-center gap-2">
                          <img
                            src={templatePhotoUrl}
                            alt="Attached brief asset"
                            className="w-9 h-9 rounded-lg object-cover border border-[#1faa59]"
                          />
                          <button
                            type="button"
                            onClick={() => setTemplatePhotoUrl('')}
                            className="text-xs font-semibold text-[#ff3d81] hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  {templateError && (
                    <p className="text-xs font-semibold text-[#ff3d81]">{templateError}</p>
                  )}
                  <button
                    type="submit"
                    className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-[#ff3d81] hover:bg-[#e1286a] text-white text-sm font-semibold cursor-pointer"
                  >
                    Save &amp; prepare WhatsApp brief
                  </button>
                </form>
              )}
            </div>
          ) : mode === 'voice' ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="p-4 bg-gradient-to-br from-[#14123a] to-[#231f6b] text-white shrink-0">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                        voiceStatus === 'speaking'
                          ? 'bg-[#ffb400] text-[#14123a] animate-pulse'
                          : voiceStatus === 'live'
                            ? 'bg-[#1faa59] text-white animate-pulse'
                            : voiceStatus === 'connecting'
                              ? 'bg-[#3a36ff] text-white animate-pulse'
                              : 'bg-white/15 text-white'
                      }`}
                    >
                      {voiceStatus === 'speaking' ? (
                        <Volume2 className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <Mic className="w-5 h-5" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-extrabold truncate">
                        {voiceStatus === 'speaking'
                          ? 'Assistant is speaking...'
                          : voiceStatus === 'live'
                            ? voiceMuted
                              ? 'Microphone muted'
                              : 'Live — listening to you'
                            : voiceStatus === 'connecting'
                              ? 'Connecting live voice...'
                              : 'Talk to Smart Don Live AI'}
                      </p>
                      <p className="text-[11px] text-[#cfcbff] truncate">
                        Real-time voice answers &amp; hands-free design brief
                      </p>
                    </div>
                  </div>

                  {voiceStatus === 'idle' || voiceStatus === 'error' ? (
                    <button
                      type="button"
                      onClick={() => void startLiveVoiceSession()}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full bg-[#ff3d81] hover:bg-[#e1286a] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Start voice call</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setVoiceMuted((prev) => !prev)}
                        aria-label={voiceMuted ? 'Unmute microphone' : 'Mute microphone'}
                        className={`inline-flex items-center justify-center min-w-[36px] min-h-[36px] rounded-full cursor-pointer ${
                          voiceMuted ? 'bg-[#ffb400] text-[#14123a]' : 'bg-white/15 text-white hover:bg-white/25'
                        }`}
                      >
                        {voiceMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => stopLiveVoiceSession('idle')}
                        aria-label="End live voice call"
                        className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] rounded-full bg-[#ff3d81] hover:bg-[#e1286a] text-white cursor-pointer"
                      >
                        <PhoneOff className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div
                ref={scrollRef}
                aria-live="polite"
                className="flex-1 overflow-y-auto p-4 space-y-2.5 flex flex-col"
              >
                {voiceTranscripts.length === 0 && (
                  <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 text-xs sm:text-sm text-[#5b5880] dark:text-[#b3afdd] space-y-2">
                    <p className="font-display font-bold text-[#14123a] dark:text-white">
                      Hands-free studio assistance
                    </p>
                    <p>
                      Tap <strong>Start voice call</strong> above to speak directly with Smart Don’s AI assistant. Ask about prices, flyers, logos, printing in Tamale, or speak your design details and your brief will save automatically.
                    </p>
                  </div>
                )}

                {voiceTranscripts.map((m) => (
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

                {voiceError && (
                  <div className="self-stretch rounded-xl border border-[#ff3d81]/40 bg-[#ff3d81]/10 p-3 text-xs space-y-2">
                    <p className="font-semibold text-[#14123a] dark:text-white">{voiceError}</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void startLiveVoiceSession()}
                        className="px-3 py-1.5 rounded-full bg-[#ff3d81] text-white text-xs font-semibold cursor-pointer"
                      >
                        Try voice again
                      </button>
                      <button
                        type="button"
                        onClick={() => void startAiConversation()}
                        className="px-3 py-1.5 rounded-full bg-[#14123a] text-white text-xs font-semibold cursor-pointer"
                      >
                        Use Smart Chat instead
                      </button>
                    </div>
                  </div>
                )}

                {voiceBrief && (
                  <div className="self-stretch rounded-2xl bg-[#14123a] text-white p-4 space-y-3 mt-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#ffb400]">
                        {studioSaveStatus === 'saved'
                          ? 'Saved in Studio Inbox'
                          : studioSaveStatus === 'saving'
                            ? 'Saving to Studio Inbox...'
                            : 'Voice brief captured'}
                      </p>
                      {latestTrackingCode && (
                        <span className="font-mono text-xs font-bold text-white">
                          Code: {latestTrackingCode}
                        </span>
                      )}
                    </div>
                    <pre className="whitespace-pre-wrap font-sans text-xs text-[#e6e3ff] bg-white/10 rounded-xl p-3">
                      {formatBriefText(voiceBrief)}
                    </pre>
                    <a
                      href={buildWhatsAppUrl(
                        `Hello Smart Don, I used your Live Voice AI assistant.${latestTrackingCode ? ` Tracking Code: ${latestTrackingCode}.` : ''}\n${formatBriefText(voiceBrief)}`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 w-full min-h-[42px] px-4 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Send brief on WhatsApp</span>
                    </a>
                  </div>
                )}
              </div>

              {(voiceStatus === 'live' || voiceStatus === 'speaking') && (
                <form
                  onSubmit={handleSendVoiceNote}
                  className="p-2.5 border-t border-[#d8d3f5] dark:border-[#2d2a6b] flex items-center gap-2 shrink-0 bg-white dark:bg-[#1a1850]"
                >
                  <input
                    type="text"
                    value={voiceNoteInput}
                    onChange={(e) => setVoiceNoteInput(e.target.value)}
                    placeholder="Or type spellings / phone number while talking..."
                    aria-label="Send text note during voice call"
                    className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs sm:text-sm text-[#1c1a3d] dark:text-[#f1eeff]"
                  />
                  <button
                    type="submit"
                    disabled={!voiceNoteInput.trim()}
                    aria-label="Send note to voice assistant"
                    className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] px-3 rounded-xl bg-[#ffb400] text-[#14123a] font-semibold disabled:opacity-45 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          ) : mode === 'saved' ? (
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
                      {aiError}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleAiSend('', aiHistory)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#ff3d81] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Retry Smart Chat</span>
                      </button>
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
                    {activeCompletedBrief.clientPhotoUrl && (
                      <div className="flex items-center gap-2.5 rounded-xl bg-white/10 p-2">
                        <img
                          src={activeCompletedBrief.clientPhotoUrl}
                          alt="Attached brief photo or logo"
                          className="w-10 h-10 rounded-lg object-cover border border-[#1faa59] shrink-0"
                        />
                        <span className="text-xs text-[#e6e3ff]">
                          Photo / logo attached for Smart Don
                        </span>
                      </div>
                    )}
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

              {mode === 'ai' && !aiBrief && aiHistory.length <= 2 && !busy && (
                <div className="px-3 pb-2 flex flex-wrap gap-1.5 shrink-0">
                  {AI_QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void handleAiSend(prompt)}
                      className="min-h-[32px] px-2.5 py-1 rounded-full border border-[#3a36ff]/60 text-[11px] font-semibold text-[#1c1a3d] dark:text-[#f1eeff] hover:bg-[#3a36ff] hover:text-white transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              {/* Optional attached photo / logo preview for Guided & Smart Chat */}
              {!activeCompletedBrief && (briefPhotoUrl || briefPhotoError || attachingBriefPhoto) && (
                <div className="px-3 py-1.5 border-t border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff] dark:bg-[#0e0d28] flex items-center justify-between gap-2 shrink-0">
                  {briefPhotoError ? (
                    <span className="text-[11px] font-semibold text-[#ff3d81] truncate">
                      {briefPhotoError}
                    </span>
                  ) : attachingBriefPhoto ? (
                    <span className="text-[11px] font-semibold text-[#3a36ff] dark:text-[#ffb400]">
                      Preparing photo / logo...
                    </span>
                  ) : (
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={briefPhotoUrl}
                        alt="Attached reference"
                        className="w-8 h-8 rounded-lg object-cover border border-[#1faa59] shrink-0"
                      />
                      <span className="text-[11px] font-semibold text-[#14123a] dark:text-[#f1eeff] truncate">
                        Photo / logo attached to brief
                      </span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setBriefPhotoUrl('');
                      setBriefPhotoError(null);
                    }}
                    className="text-[11px] font-bold text-[#ff3d81] hover:underline shrink-0 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}

              {/* Input Bar */}
              <form
                onSubmit={handleSubmit}
                className="p-2.5 border-t border-[#d8d3f5] dark:border-[#2d2a6b] flex items-center gap-2 shrink-0 bg-white dark:bg-[#1a1850]"
              >
                <input
                  ref={briefPhotoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    void handlePickBriefPhoto(file);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={busy || attachingBriefPhoto || Boolean(activeCompletedBrief)}
                  onClick={() => briefPhotoInputRef.current?.click()}
                  title={isFr ? 'Joindre une photo ou un logo' : 'Attach photo or logo'}
                  aria-label={isFr ? 'Joindre une photo ou un logo' : 'Attach photo or logo'}
                  className={`inline-flex items-center justify-center min-w-[40px] min-h-[42px] px-2.5 rounded-xl border transition-colors disabled:opacity-45 cursor-pointer shrink-0 ${
                    briefPhotoUrl
                      ? 'bg-[#1faa59]/15 border-[#1faa59] text-[#1faa59]'
                      : 'bg-[#f4f1ff] dark:bg-[#0e0d28] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#3a36ff] dark:text-[#ffb400] hover:border-[#3a36ff]'
                  }`}
                >
                  <ImagePlus className="w-4 h-4" aria-hidden="true" />
                </button>
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  disabled={busy || Boolean(activeCompletedBrief)}
                  placeholder={
                    activeCompletedBrief
                      ? isFr
                        ? 'Brief terminé — envoyez-le sur WhatsApp ci-dessus'
                        : 'Brief complete — send on WhatsApp above'
                      : isFr
                        ? 'Écrivez votre réponse...'
                        : 'Type your answer...'
                  }
                  aria-label={isFr ? 'Votre réponse' : 'Your answer'}
                  className="flex-1 min-w-0 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] placeholder:text-[#5b5880] dark:placeholder:text-[#b3afdd] focus:outline-none focus:ring-2 focus:ring-[#ff3d81] disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={busy || !inputValue.trim() || Boolean(activeCompletedBrief)}
                  aria-label={isFr ? 'Envoyer le message' : 'Send message'}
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
