import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Edit3,
  Languages,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { VoiceWaveform } from '../components/animations/MotionPrimitives';
import { Badge, Button, Card } from '../components/ui/Primitives';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useWisprFlow } from '../hooks/useWisprFlow';
import { parseVoiceOrTextInput } from '../services/voiceParser';
import { useShop } from '../store/ShopContext';
import {
  LanguageMode,
  ParsedTransactionDraft,
  VoiceParseResult,
  VoiceState,
} from '../types';
import { formatINR, formatReadableDate } from '../utils/formatters';

interface VoiceHistoryItem {
  id: string;
  input: string;
  summary: string;
  timestamp: string;
  kind: 'saved' | 'query';
}

const DEMO_SCRIPT_PHRASES = [
  {
    label: 'Hackathon Demo #1: Sales + Credit',
    text: 'Innaiku 5000 rupees sales. Ravi-ku 300 rupees credit.',
  },
  {
    label: 'Hackathon Demo #2: Check Ravi Balance',
    text: 'Ravi-ku evlo balance?',
  },
  {
    label: 'Hackathon Demo #3: Check Low Stock',
    text: 'Which products are running low?',
  },
  {
    label: 'Expense Entry',
    text: 'Spent 800 on supplies',
  },
  {
    label: 'Customer Repayment',
    text: 'Ravi paid back 100',
  },
  {
    label: 'Stock Addition',
    text: 'Add 20 packets biscuits',
  },
  {
    label: 'Voice Reminder',
    text: 'Remind me tomorrow to order oil',
  },
];

export const VoiceAssistantPage: React.FC = () => {
  const { state, updateSettings, commitVoiceDrafts, addToast, setActiveView } = useShop();
  const prefersReduced = useReducedMotion();

  const [voiceState, setVoiceState] = useState<VoiceState>('IDLE');
  const [textInput, setTextInput] = useState('');
  const [parseResult, setParseResult] = useState<VoiceParseResult | null>(null);
  const [drafts, setDrafts] = useState<ParsedTransactionDraft[]>([]);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState(0);
  const [history, setHistory] = useState<VoiceHistoryItem[]>([]);
  const timersRef = useRef<number[]>([]);

  const speech = useSpeechRecognition(state.settings.preferredLanguage);
  const wispr = useWisprFlow();
  const [preferWispr, setPreferWispr] = useState(true);

  const dictionaryContext = useMemo(() => {
    const terms = new Set<string>([
      'KadaiKural',
      state.settings.shopName,
      'Innaiku',
      'Naalaiku',
      'Udhaar',
      'evlo',
      'baaki',
      'rupees',
      ...state.customers.map((c) => c.name),
      ...state.products.map((p) => p.name),
      ...state.suppliers.map((s) => s.name),
    ]);
    return Array.from(terms).filter(Boolean);
  }, [state.settings.shopName, state.customers, state.products, state.suppliers]);

  const useWisprEngine = wispr.serverConfigured && preferWispr;

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const speakIfEnabled = (text: string) => {
    if (!state.settings.voiceAutoSpeak || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = state.settings.preferredLanguage === 'ta' ? 'ta-IN' : 'en-IN';
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore TTS errors
    }
  };

  const processUtterance = (inputText: string) => {
    clearTimers();
    const cleaned = inputText.trim();
    if (!cleaned) {
      setErrorMessage('Please speak or type a shop command first.');
      setVoiceState('ERROR');
      return;
    }

    setErrorMessage(null);
    setTextInput(cleaned);
    setVoiceState('PROCESSING');

    const t1 = window.setTimeout(() => {
      const result = parseVoiceOrTextInput(cleaned, {
        customers: state.customers,
        creditTransactions: state.creditTransactions,
        products: state.products,
        sales: state.sales,
        reminders: state.reminders,
        suppliers: state.suppliers,
      });

      setParseResult(result);
      setVoiceState('UNDERSTANDING');

      if (result.mode === 'query' && result.queryResponse) {
        speakIfEnabled(result.queryResponse.spokenReply);
        setHistory((prev) => [
          {
            id: `vh_${Date.now()}`,
            input: cleaned,
            summary: result.queryResponse!.headline,
            timestamp: new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }),
            kind: 'query',
          },
          ...prev.slice(0, 7),
        ]);
        return;
      }

      if (result.mode === 'clarification' && result.drafts.length === 0) {
        setErrorMessage(result.clarificationPrompt || 'Could not extract structured details.');
        setVoiceState('ERROR');
        return;
      }

      const t2 = window.setTimeout(() => {
        setDrafts(result.drafts);
        setVoiceState('CONFIRMATION');
      }, 450);
      timersRef.current.push(t2);
    }, 550);

    timersRef.current.push(t1);
  };

  const handleMicToggle = async () => {
    // Active Wispr Flow 16kHz WAV capture flow
    if (wispr.isRecording) {
      setVoiceState('PROCESSING');
      const result = await wispr.stopAndTranscribe({
        language: state.settings.preferredLanguage,
        dictionaryContext,
        ownerName: state.settings.ownerName,
      });
      if (result.error || !result.text) {
        setVoiceState('ERROR');
        setErrorMessage(
          result.error || 'Wispr Flow did not return speech text. Please try again or type below.',
        );
        return;
      }
      processUtterance(result.text);
      return;
    }

    if (speech.isListening) {
      speech.stopListening();
      if (speech.transcript.trim()) {
        processUtterance(speech.transcript);
      } else {
        setVoiceState('IDLE');
      }
      return;
    }

    clearTimers();
    setParseResult(null);
    setDrafts([]);
    setErrorMessage(null);

    if (useWisprEngine) {
      const ok = await wispr.startRecording();
      if (ok) {
        setVoiceState('LISTENING');
      } else {
        setVoiceState('ERROR');
        setErrorMessage(
          'Microphone permission is required for Wispr Flow audio capture. You can also type or tap a demo phrase below.',
        );
      }
      return;
    }

    const started = speech.startListening((finalText) => {
      processUtterance(finalText);
    });

    if (started) {
      setVoiceState('LISTENING');
    } else {
      setVoiceState('ERROR');
      setErrorMessage(
        speech.error ||
          'Browser microphone recognition is not supported here. Use the text box or tap any demo phrase below.',
      );
    }
  };

  const handleConfirmAll = () => {
    if (drafts.length === 0) return;
    setVoiceState('SAVING');

    const t = window.setTimeout(() => {
      const count = commitVoiceDrafts(drafts);
      setSavedCount(count);
      setVoiceState('SUCCESS');
      const summary = drafts
        .map((d) => `${d.title}${d.amount ? ` (${formatINR(d.amount)})` : ''}`)
        .join(' • ');

      setHistory((prev) => [
        {
          id: `vh_${Date.now()}`,
          input: parseResult?.rawInput || textInput,
          summary,
          timestamp: new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }),
          kind: 'saved',
        },
        ...prev.slice(0, 7),
      ]);

      speakIfEnabled(`Saved ${count} entries to ${state.settings.shopName}.`);
      addToast({
        type: 'success',
        title: `${count} ${count === 1 ? 'entry' : 'entries'} saved`,
        description: summary,
      });
    }, 450);
    timersRef.current.push(t);
  };

  const handleReset = () => {
    clearTimers();
    speech.stopListening();
    wispr.cancelRecording();
    setVoiceState('IDLE');
    setParseResult(null);
    setDrafts([]);
    setEditingDraftId(null);
    setErrorMessage(null);
    setTextInput('');
  };

  const updateDraft = (id: string, patch: Partial<ParsedTransactionDraft>) => {
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  };

  const removeDraft = (id: string) => {
    setDrafts((prev) => {
      const next = prev.filter((d) => d.id !== id);
      if (next.length === 0) {
        setVoiceState('IDLE');
        setParseResult(null);
      }
      return next;
    });
  };

  const kindLabel: Record<ParsedTransactionDraft['kind'], { label: string; badge: 'green' | 'orange' | 'red' | 'default' }> = {
    sale: { label: 'Sales', badge: 'green' },
    expense: { label: 'Expense', badge: 'red' },
    credit: { label: 'Customer Credit', badge: 'orange' },
    repayment: { label: 'Repayment', badge: 'green' },
    stock_add: { label: 'Stock Addition', badge: 'green' },
    stock_low_mark: { label: 'Low Stock Flag', badge: 'orange' },
    reminder: { label: 'Reminder', badge: 'default' },
    supplier_payment: { label: 'Supplier Payment', badge: 'orange' },
  };

  const stateBadgeText: Record<VoiceState, string> = {
    IDLE: 'READY TO LISTEN',
    LISTENING: 'LISTENING...',
    PROCESSING: 'PROCESSING SPEECH',
    UNDERSTANDING: 'UNDERSTANDING INTENT',
    CONFIRMATION: 'AWAITING CONFIRMATION',
    SAVING: 'SAVING TO BOOKS',
    SUCCESS: 'SAVED SUCCESSFULLY',
    ERROR: 'NEEDS ATTENTION',
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={voiceState === 'ERROR' ? 'red' : voiceState === 'CONFIRMATION' ? 'orange' : 'green'}>
              {stateBadgeText[voiceState]}
            </Badge>
            <button
              type="button"
              onClick={() => wispr.serverConfigured && setPreferWispr((v) => !v)}
              title="Toggle between Wispr Flow AI and Browser Web Speech when Wispr Flow API is configured"
              className="cursor-pointer"
            >
              <Badge variant={useWisprEngine ? 'green' : 'muted'}>
                <Sparkles className="h-3 w-3" />
                {useWisprEngine
                  ? 'Wispr Flow AI (16kHz WAV)'
                  : wispr.serverConfigured
                    ? 'Browser Web Speech (Wispr Paused)'
                    : 'Web Speech Fallback (Set WISPR_FLOW_API_KEY)'}
              </Badge>
            </button>
          </div>
          <h1 className="mt-2 font-serif text-3xl sm:text-4xl text-[#292821]">
            “Sollunga, KadaiKural Kekuthu!”
          </h1>
          <p className="mt-1 text-sm text-[#777467]">
            Speak naturally in English, Tanglish, or Tamil. I&apos;ll always ask you to confirm before saving.
          </p>
        </div>

        {/* Language + Audio Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] p-1">
            <Languages className="ml-2 mr-1.5 h-4 w-4 text-[#777467]" />
            {(['tanglish', 'en', 'ta'] as LanguageMode[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => updateSettings({ preferredLanguage: lang })}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  state.settings.preferredLanguage === lang
                    ? 'bg-[#253A2E] text-[#FAF8F3]'
                    : 'text-[#777467] hover:text-[#292821]'
                }`}
              >
                {lang === 'tanglish' ? 'Tanglish' : lang === 'en' ? 'English' : 'தமிழ்'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => updateSettings({ voiceAutoSpeak: !state.settings.voiceAutoSpeak })}
            aria-pressed={state.settings.voiceAutoSpeak}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer ${
              state.settings.voiceAutoSpeak
                ? 'border-[#354B3B] bg-[#354B3B]/10 text-[#253A2E]'
                : 'border-[#E2D9CB] bg-[#FAF8F3] text-[#777467]'
            }`}
          >
            <Volume2 className="h-4 w-4" />
            Voice Reply {state.settings.voiceAutoSpeak ? 'On' : 'Off'}
          </button>
        </div>
      </div>

      {/* Main Voice Console */}
      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.85fr]">
        <Card className="p-6 sm:p-8 flex flex-col justify-between">
          {/* Animated Microphone Stage */}
          <div className="flex flex-col items-center text-center py-4">
            <div className="relative flex h-36 w-36 items-center justify-center">
              {/* Circular waves */}
              {!prefersReduced && (voiceState === 'LISTENING' || voiceState === 'IDLE') && (
                <>
                  <motion.span
                    animate={{
                      scale: voiceState === 'LISTENING' ? [1, 1.65, 1] : [1, 1.25, 1],
                      opacity: voiceState === 'LISTENING' ? [0.45, 0, 0.45] : [0.22, 0.04, 0.22],
                    }}
                    transition={{
                      duration: voiceState === 'LISTENING' ? 1.5 : 3,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="absolute inset-2 rounded-full bg-[#7C927B]/45"
                  />
                  <motion.span
                    animate={{
                      scale: voiceState === 'LISTENING' ? [1, 1.38, 1] : [1, 1.15, 1],
                      opacity: voiceState === 'LISTENING' ? [0.55, 0.08, 0.55] : [0.3, 0.08, 0.3],
                    }}
                    transition={{
                      duration: voiceState === 'LISTENING' ? 1.5 : 3,
                      delay: 0.35,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="absolute inset-5 rounded-full bg-[#354B3B]/35"
                  />
                </>
              )}

              <motion.button
                type="button"
                onClick={handleMicToggle}
                whileHover={prefersReduced ? undefined : { scale: 1.04 }}
                whileTap={prefersReduced ? undefined : { scale: 0.95 }}
                aria-label={
                  speech.isListening || wispr.isRecording
                    ? 'Stop listening'
                    : 'Tap microphone to speak'
                }
                className={`relative z-10 flex h-24 w-24 items-center justify-center rounded-full shadow-xl transition-colors cursor-pointer ${
                  voiceState === 'LISTENING'
                    ? 'bg-[#D8874A] text-[#FAF8F3]'
                    : voiceState === 'SUCCESS'
                      ? 'bg-[#68886C] text-[#FAF8F3]'
                      : voiceState === 'ERROR'
                        ? 'bg-[#C76B5D] text-[#FAF8F3]'
                        : 'bg-[#253A2E] text-[#FAF8F3] hover:bg-[#354B3B]'
                }`}
              >
                {voiceState === 'PROCESSING' || voiceState === 'SAVING' ? (
                  <Loader2 className="h-9 w-9 animate-spin" />
                ) : voiceState === 'SUCCESS' ? (
                  <CheckCircle2 className="h-10 w-10" />
                ) : voiceState === 'LISTENING' ? (
                  <MicOff className="h-9 w-9" />
                ) : (
                  <Mic className="h-9 w-9" />
                )}
              </motion.button>
            </div>

            <div className="mt-3 h-8 flex items-center justify-center">
              <VoiceWaveform
                active={voiceState === 'LISTENING' || voiceState === 'PROCESSING' || voiceState === 'UNDERSTANDING'}
                mode={
                  voiceState === 'LISTENING'
                    ? 'listening'
                    : voiceState === 'PROCESSING' || voiceState === 'UNDERSTANDING'
                      ? 'processing'
                      : voiceState === 'SUCCESS'
                        ? 'success'
                        : 'idle'
                }
                bars={22}
                barColor={voiceState === 'LISTENING' ? '#D8874A' : '#253A2E'}
              />
            </div>

            <p className="mt-2 text-sm font-semibold text-[#292821]">
              {voiceState === 'IDLE' && 'Tap the microphone and speak — or type below'}
              {voiceState === 'LISTENING' &&
                (wispr.isRecording
                  ? 'Recording 16kHz audio for Wispr Flow... tap mic again when done'
                  : speech.transcript || 'Listening to your voice...')}
              {voiceState === 'PROCESSING' && 'Cleaning speech and extracting numbers...'}
              {voiceState === 'UNDERSTANDING' && 'Understanding your shop intent...'}
              {voiceState === 'CONFIRMATION' && 'Review these entries before I save them'}
              {voiceState === 'SAVING' && 'Updating Sri Lakshmi Stores ledger...'}
              {voiceState === 'SUCCESS' && `Saved ${savedCount} ${savedCount === 1 ? 'entry' : 'entries'} cleanly!`}
              {voiceState === 'ERROR' && 'Let’s try that again or type below'}
            </p>
          </div>

          {/* Dynamic State Output Area */}
          <AnimatePresence mode="wait">
            {voiceState === 'ERROR' && (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="my-4 rounded-2xl border border-[#C76B5D]/40 bg-[#C76B5D]/10 p-4 text-sm text-[#9B4134]"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">{errorMessage || speech.error}</p>
                    <p className="mt-1 text-xs opacity-90">
                      Tip: You can type any Tamil, Tanglish, or English phrase below or tap a quick
                      demo prompt on the right.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Query Response Panel (e.g. "Ravi-ku evlo balance?" / "Which products are running low?") */}
            {voiceState === 'UNDERSTANDING' && parseResult?.mode === 'query' && parseResult.queryResponse && (
              <motion.div
                key="query"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="my-4 rounded-2xl border border-[#7C927B]/40 bg-[#F5F0E6] p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="green">
                    <Sparkles className="h-3 w-3" />
                    Shop Memory Answer ({parseResult.detectedLanguage})
                  </Badge>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-xs font-medium text-[#777467] hover:text-[#292821] cursor-pointer"
                  >
                    Ask another
                  </button>
                </div>

                <h3 className="mt-3 font-serif text-2xl sm:text-3xl text-[#253A2E]">
                  {parseResult.queryResponse.headline}
                </h3>

                <div className="mt-2 space-y-1 text-sm text-[#777467]">
                  {parseResult.queryResponse.details.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>

                {parseResult.queryResponse.relatedItems &&
                  parseResult.queryResponse.relatedItems.length > 0 && (
                    <div className="mt-4 space-y-2">
                      {parseResult.queryResponse.relatedItems.map((item, idx) => (
                        <div
                          key={`${item.label}_${idx}`}
                          className="flex items-center justify-between rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] px-3.5 py-2.5 text-sm"
                        >
                          <div>
                            <p className="font-medium text-[#292821]">{item.label}</p>
                            {item.badge && (
                              <span className="text-[11px] text-[#777467]">{item.badge}</span>
                            )}
                          </div>
                          <span className="font-bold text-[#253A2E]">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {parseResult.queryResponse.intent === 'customer_balance' ||
                  parseResult.queryResponse.intent === 'pending_credits' ? (
                    <Button size="sm" variant="outline" onClick={() => setActiveView('udhaar')}>
                      Open Udhaar Guardian
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}
                  {parseResult.queryResponse.intent === 'low_stock' ? (
                    <Button size="sm" variant="outline" onClick={() => setActiveView('inventory')}>
                      Open Inventory & Reorder
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}
                </div>
              </motion.div>
            )}

            {/* Confirmation Cards for Transactions */}
            {voiceState === 'CONFIRMATION' && drafts.length > 0 && (
              <motion.div
                key="confirm"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="my-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#354B3B]">
                    Detected {drafts.length} {drafts.length === 1 ? 'Transaction' : 'Transactions'} •{' '}
                    {parseResult?.detectedLanguage}
                  </p>
                  <span className="text-xs text-[#777467]">Confirm, edit, or delete before saving</span>
                </div>

                {drafts.map((draft, index) => {
                  const meta = kindLabel[draft.kind];
                  const isEditing = editingDraftId === draft.id;
                  return (
                    <div
                      key={draft.id}
                      className="rounded-2xl border border-[#E2D9CB] bg-[#F5F0E6]/85 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#777467]">#{index + 1}</span>
                          <Badge variant={meta.badge}>{meta.label}</Badge>
                          <span className="text-xs text-[#777467]">
                            {formatReadableDate(draft.date)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingDraftId(isEditing ? null : draft.id)
                            }
                            aria-label="Edit extracted entry"
                            className="rounded-lg p-1.5 text-[#777467] hover:bg-[#EDE5D7] hover:text-[#292821] cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeDraft(draft.id)}
                            aria-label="Delete extracted entry"
                            className="rounded-lg p-1.5 text-[#C76B5D] hover:bg-[#C76B5D]/15 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {isEditing ? (
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <label className="text-xs font-semibold text-[#777467]">
                            Title / Description
                            <input
                              type="text"
                              value={draft.title}
                              onChange={(e) => updateDraft(draft.id, { title: e.target.value })}
                              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] px-3 py-2 text-sm text-[#292821]"
                            />
                          </label>
                          {draft.amount !== undefined && (
                            <label className="text-xs font-semibold text-[#777467]">
                              Amount (₹)
                              <input
                                type="number"
                                min={1}
                                value={draft.amount}
                                onChange={(e) =>
                                  updateDraft(draft.id, {
                                    amount: Math.max(0, Number(e.target.value)),
                                  })
                                }
                                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] px-3 py-2 text-sm text-[#292821]"
                              />
                            </label>
                          )}
                          {(draft.kind === 'credit' || draft.kind === 'repayment') && (
                            <label className="text-xs font-semibold text-[#777467]">
                              Customer Name
                              <input
                                type="text"
                                value={draft.customerName || ''}
                                onChange={(e) =>
                                  updateDraft(draft.id, { customerName: e.target.value })
                                }
                                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] px-3 py-2 text-sm text-[#292821]"
                              />
                            </label>
                          )}
                          {draft.kind === 'stock_add' && (
                            <label className="text-xs font-semibold text-[#777467]">
                              Quantity
                              <input
                                type="number"
                                min={1}
                                value={draft.quantity || 0}
                                onChange={(e) =>
                                  updateDraft(draft.id, {
                                    quantity: Math.max(0, Number(e.target.value)),
                                  })
                                }
                                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] px-3 py-2 text-sm text-[#292821]"
                              />
                            </label>
                          )}
                          <label className="text-xs font-semibold text-[#777467]">
                            Date
                            <input
                              type="date"
                              value={draft.date}
                              onChange={(e) => updateDraft(draft.id, { date: e.target.value })}
                              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] px-3 py-2 text-sm text-[#292821]"
                            />
                          </label>
                        </div>
                      ) : (
                        <div className="mt-2.5 flex items-center justify-between gap-4">
                          <div>
                            <p className="text-base font-bold text-[#292821]">{draft.title}</p>
                            <p className="text-xs text-[#777467]">
                              {draft.customerName ? `Customer: ${draft.customerName} • ` : ''}
                              {draft.category ? `Category: ${draft.category} • ` : ''}
                              “{draft.note}”
                            </p>
                          </div>
                          {draft.amount !== undefined && (
                            <span className="font-serif text-2xl font-normal text-[#253A2E] shrink-0">
                              {formatINR(draft.amount)}
                            </span>
                          )}
                          {draft.quantity !== undefined && (
                            <span className="font-serif text-xl text-[#253A2E] shrink-0">
                              +{draft.quantity} {draft.unit}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex flex-wrap gap-2.5">
                    <Button variant="primary" onClick={handleConfirmAll}>
                      <Check className="h-4 w-4" />
                      Confirm &amp; Save ({drafts.length})
                    </Button>
                    <Button variant="ghost" onClick={handleReset}>
                      <X className="h-4 w-4" />
                      Cancel
                    </Button>
                  </div>
                  <span className="text-xs text-[#777467]">
                    Nothing is recorded until you press Confirm
                  </span>
                </div>
              </motion.div>
            )}

            {voiceState === 'SUCCESS' && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="my-4 rounded-2xl border border-[#68886C]/40 bg-[#68886C]/10 p-5 text-center"
              >
                <p className="font-serif text-2xl text-[#253A2E]">
                  Recorded in {state.settings.shopName}!
                </p>
                <p className="mt-1 text-sm text-[#777467]">
                  Your dashboard totals, udhaar balances, and charts are now updated.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                  <Button variant="primary" size="sm" onClick={handleReset}>
                    <RotateCcw className="h-4 w-4" />
                    Speak Another Entry
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setActiveView('overview')}>
                    View Updated Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Manual Text Fallback Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              processUtterance(textInput);
            }}
            className="mt-4 border-t border-[#E2D9CB] pt-4"
          >
            <label htmlFor="voice-text-fallback" className="block text-xs font-semibold text-[#777467] uppercase tracking-wider">
              Type or Edit Spoken Command (Fallback)
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="voice-text-fallback"
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder='Try: "Innaiku 5000 rupees sales. Ravi-ku 300 rupees credit."'
                className="flex-1 rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/70 px-4 py-2.5 text-sm text-[#292821] placeholder:text-[#777467]/70"
              />
              <Button type="submit" variant="primary">
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Understand</span>
              </Button>
            </div>
          </form>
        </Card>

        {/* Right Column: Judge Demo Prompts & Recent Voice Log */}
        <div className="space-y-6">
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-[#292821]">Try These Voice Phrases</h2>
              <Badge variant="orange">One-Tap Demo</Badge>
            </div>
            <p className="mt-1 text-xs text-[#777467]">
              Tap any phrase to test the full understanding &amp; confirmation flow immediately.
            </p>
            <div className="mt-4 space-y-2">
              {DEMO_SCRIPT_PHRASES.map((phrase) => (
                <button
                  key={phrase.text}
                  type="button"
                  onClick={() => processUtterance(phrase.text)}
                  className="w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/70 px-3.5 py-2.5 text-left transition-all hover:border-[#354B3B] hover:bg-[#EDE5D7] cursor-pointer"
                >
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#354B3B]">
                    {phrase.label}
                  </span>
                  <span className="mt-0.5 block text-sm font-medium text-[#292821]">
                    “{phrase.text}”
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="font-serif text-xl text-[#292821]">Session Voice Log</h2>
            {history.length === 0 ? (
              <p className="mt-3 text-xs text-[#777467]">
                Your spoken entries and shop questions from this session will appear here.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {history.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 p-3"
                  >
                    <div className="flex items-center justify-between text-[10px] font-semibold text-[#777467]">
                      <span>{h.kind === 'saved' ? 'SAVED ENTRY' : 'QUERY'}</span>
                      <span>{h.timestamp}</span>
                    </div>
                    <p className="mt-1 text-xs italic text-[#777467]">“{h.input}”</p>
                    <p className="mt-1 text-xs font-semibold text-[#253A2E]">{h.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
