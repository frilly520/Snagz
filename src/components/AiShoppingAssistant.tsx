import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  User, 
  RotateCcw,
  Sparkles,
  Zap,
  Volume2,
  VolumeX,
  Brain,
  Mic,
  MicOff
} from 'lucide-react';
import { api } from '../services/api';
import type { Deal } from '../types';
import { localZigAnswer } from './dealTruth';
import { 
  ZigAvatar, 
  ZigChatHeaderTitle, 
  ZigThinkingAnimation, 
  ZigEmptyChatIllustration 
} from './ZigMascot';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  time: string;
}

interface AiShoppingAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectDealId?: (dealId: string) => void;
  /** Live deals already loaded — used for the honest offline answer. */
  deals?: Deal[];
}

const ZIG_WELCOME_MESSAGE = `“Hey, I’m ZIG. Give me a store, a product, or a budget and I’ll hunt down the best deal I can find.”\n\nI don't invent fake codes or prices. I rank the live deals Snagz actually has by true net cost, split checkout-today from delayed earn-back, and say "insufficient data" when the data isn't there. If the live AI endpoint is down, I answer from the deals already loaded and label it offline/local.`;

export const AiShoppingAssistant: React.FC<AiShoppingAssistantProps> = ({
  isOpen,
  onClose,
  onSelectDealId,
  deals: providedDeals
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: ZIG_WELCOME_MESSAGE,
      time: 'Just now'
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const speechOutSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;
  const SpeechRecognitionCtor =
    typeof window !== 'undefined'
      ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      : undefined;
  const speechInSupported = Boolean(SpeechRecognitionCtor);

  // Strip markdown/formatting so the spoken text sounds clean.
  const stripMarkdownForSpeech = (text: string): string => {
    return text
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, '')
      .replace(/(\*\*|__)(.*?)\1/g, '$2')
      .replace(/`([^`]*)`/g, '$1')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/^\s*[•\-*]\s+/gm, '')
      .replace(/^\s*>\s?/gm, '')
      .replace(/^\s*\d+\.\s+/gm, '')
      .replace(/[~*_]+/g, '')
      .replace(/\s*\n\s*/g, '. ')
      .replace(/\s{2,}/g, ' ')
      .replace(/\.(\s*\.)+/g, '.')
      .trim();
  };

  // Lightweight markdown rendering for ZIG replies (headings, bold, italic,
  // code, strikethrough, bullet/numbered lists). Builds React nodes directly
  // — no dangerouslySetInnerHTML, no new dependency. Keeps the dark UI.
  const renderInline = (text: string, keyPrefix: string): React.ReactNode[] => {
    const parts = text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*|`[^`\n]+`|~~[^~\n]+~~)/g);
    return parts.map((part, i) => {
      const key = `${keyPrefix}-${i}`;
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return <strong key={key} className="font-bold text-white">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return <em key={key}>{part.slice(1, -1)}</em>;
      }
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return <code key={key} className="bg-[#0d101a] border border-[#222b3e] rounded px-1 py-px text-[11px] text-blue-300">{part.slice(1, -1)}</code>;
      }
      if (part.startsWith('~~') && part.endsWith('~~') && part.length > 4) {
        return <del key={key} className="text-slate-400">{part.slice(2, -2)}</del>;
      }
      return <React.Fragment key={key}>{part}</React.Fragment>;
    });
  };

  const renderMarkdown = (text: string): React.ReactNode => {
    const lines = text.split('\n');
    const blocks: React.ReactNode[] = [];
    let listItems: { text: string; ordered: boolean }[] = [];
    const flushList = () => {
      if (!listItems.length) return;
      const ordered = listItems[0].ordered;
      const items = listItems;
      listItems = [];
      const key = `list-${blocks.length}`;
      if (ordered) {
        blocks.push(
          <ol key={key} className="list-decimal pl-5 space-y-1">
            {items.map((it, i) => <li key={i}>{renderInline(it.text, `${key}-${i}`)}</li>)}
          </ol>
        );
      } else {
        blocks.push(
          <ul key={key} className="list-disc pl-5 space-y-1">
            {items.map((it, i) => <li key={i}>{renderInline(it.text, `${key}-${i}`)}</li>)}
          </ul>
        );
      }
    };
    lines.forEach((line, idx) => {
      const heading = line.match(/^(#{1,6})\s+(.*)$/);
      if (heading) {
        flushList();
        blocks.push(
          <div key={`h-${idx}`} className="font-bold text-[13px] text-white pt-1">
            {renderInline(heading[2], `h-${idx}`)}
          </div>
        );
        return;
      }
      const bullet = line.match(/^\s*[•\-*]\s+(.*)$/);
      const numbered = line.match(/^\s*(\d+)\.\s+(.*)$/);
      if (bullet || numbered) {
        const itemText = bullet ? bullet[1] : numbered![2];
        const ordered = !bullet;
        if (listItems.length && listItems[0].ordered !== ordered) flushList();
        listItems.push({ text: itemText, ordered });
        return;
      }
      if (!line.trim()) {
        flushList();
        return;
      }
      flushList();
      blocks.push(
        <p key={`p-${idx}`}>{renderInline(line, `p-${idx}`)}</p>
      );
    });
    flushList();
    return <>{blocks}</>;
  };

  const toggleSpeak = (idx: number, text: string) => {
    if (!('speechSynthesis' in window)) return;
    if (speakingIdx === idx) {
      window.speechSynthesis.cancel();
      setSpeakingIdx(null);
      return;
    }
    const clean = stripMarkdownForSpeech(text);
    if (!clean) return;
    // Optimistic: switch to the stop state immediately, even in browsers
    // where speechSynthesis never fires events (no audio output) — the
    // toggle must always be visible. A second tap cancels and clears it.
    setSpeakingIdx(idx);
    if (speakingIdx !== null) window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.onend = () => setSpeakingIdx(null);
    // NOTE: no onerror reset — in headless/cloud browsers speak() can error
    // instantly with no audio device; clearing here would make the button
    // look dead. The user can always tap again to stop.
    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      // Keep the optimistic stop state; a second tap cancels and clears it.
    }
  };

  // Stop any speech when the drawer closes or the component unmounts.
  useEffect(() => {
    if (!isOpen) {
      window.speechSynthesis?.cancel();
      setSpeakingIdx(null);
      try { recognitionRef.current?.stop(); } catch { /* already stopped */ }
      setIsListening(false);
    }
  }, [isOpen]);
  useEffect(
    () => () => {
      window.speechSynthesis?.cancel();
      try { recognitionRef.current?.stop(); } catch { /* already stopped */ }
    },
    []
  );

  const toggleListening = () => {
    if (!speechInSupported) {
      setVoiceNote('Voice input is not supported in this browser — type your question instead.');
      return;
    }
    if (isListening) {
      try { recognitionRef.current?.stop(); } catch { /* already stopped */ }
      setIsListening(false);
      return;
    }
    setVoiceNote(null);
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event: any) => {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) finalText += transcript;
        else interim += transcript;
      }
      if (interim) setInputText(interim);
      if (finalText.trim()) {
        setInputText(finalText.trim());
        setIsListening(false);
        void handleSend(finalText.trim());
      }
    };
    recognition.onerror = (event: any) => {
      setIsListening(false);
      setVoiceNote(
        event?.error === 'not-allowed' || event?.error === 'service-not-allowed'
          ? 'Microphone permission was denied — allow the mic for this site, or type instead.'
          : event?.error === 'no-speech'
            ? "I didn't hear anything — tap the mic and try again, or type instead."
            : 'Voice input hit a snag — type your question instead.'
      );
    };
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setVoiceNote('Voice input could not start — type your question instead.');
    }
  };

  const samplePrompts = [
    "🏪 What's the best deal at CVS?",
    "💰 Find me a money maker",
    "🎁 Find me something FREE",
    "💵 I have $20. What should I buy?",
    "🧺 Build me the best CVS transaction",
    "⏰ What's expiring today?",
    "👟 Best deal on Nike shoes?"
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isLoading, isOpen]);

  if (!isOpen) return null;

  const handleSend = async (queryText?: string) => {
    const textToSend = (queryText || inputText).trim();
    if (!textToSend || isLoading) return;

    const userMsg: Message = {
      role: 'user',
      content: textToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      const history = messages
        .slice(-8)
        .map((m) => ({ role: m.role, content: m.content }));
      const response = await api.askAssistant(textToSend, history);
      if (!response?.reply || !response.reply.trim()) {
        throw new Error('Empty reply from AI endpoint');
      }
      const botMsg: Message = {
        role: 'assistant',
        content: response.reply,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, botMsg]);
    } catch {
      // AI endpoint failed: answer honestly from local deal data only.
      // localZigAnswer never invents a deal, price, or code.
      let localDeals = providedDeals || [];
      if (localDeals.length === 0) {
        try {
          const res = await api.getDeals();
          localDeals = res.deals || [];
        } catch {
          localDeals = [];
        }
      }
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: localZigAnswer(textToSend, localDeals),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetConversation = () => {
    window.speechSynthesis?.cancel();
    setSpeakingIdx(null);
    setMessages([
      {
        role: 'assistant',
        content: ZIG_WELCOME_MESSAGE,
        time: 'Just now'
      }
    ]);
  };

  return (
    <div 
      id="zig-assistant-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-end sm:p-4 bg-black/75 backdrop-blur-sm transition-all"
      onClick={onClose}
      aria-label="ZIG — Your Deal Hunter"
    >
      <div 
        id="zig-deal-hunter-drawer"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[480px] h-full sm:h-[88vh] bg-[#101422] border-l sm:border border-[#222b3e] sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200"
      >
        {/* Header with ZIG Mascot Branding */}
        <div className="p-4 bg-[#0d101a] border-b border-[#222b3e] flex items-center justify-between">
          <ZigChatHeaderTitle />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleResetConversation}
              title="Reset conversation with ZIG"
              className="p-2 rounded-lg bg-[#141926] hover:bg-[#1a2133] border border-[#222b3e] text-slate-400 hover:text-white transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              id="btn-close-zig-assistant"
              type="button"
              onClick={onClose}
              aria-label="Close ZIG"
              className="p-2 rounded-lg bg-[#141926] hover:bg-[#1a2133] border border-[#222b3e] text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Chat Messages Body */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs leading-relaxed">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              {/* Avatar */}
              <div className="shrink-0 pt-0.5">
                {m.role === 'user' ? (
                  <div className="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold flex items-center justify-center shadow-md">
                    <User className="w-4 h-4" />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-lg bg-[#0d101a] border border-blue-500/30 flex items-center justify-center overflow-hidden shadow-md">
                    <ZigAvatar size={30} expression="confident" />
                  </div>
                )}
              </div>

              {/* Message Bubble */}
              <div className={`max-w-[86%] rounded-xl p-3.5 ${
                m.role === 'user'
                  ? 'bg-blue-600 text-white font-medium'
                  : 'bg-[#141926] border border-[#222b3e] text-slate-200 shadow-md'
              }`}>
                {m.role === 'assistant' && (
                  <div className="flex items-center gap-1 text-[10px] font-bold text-blue-400 uppercase tracking-wider mb-1">
                    <Zap className="w-3 h-3 fill-blue-400 text-blue-400" />
                    <span>ZIG</span>
                    <button
                      type="button"
                      disabled={!speechOutSupported}
                      onClick={() => toggleSpeak(idx, m.content)}
                      title={
                        !speechOutSupported
                          ? 'Read-aloud is not supported in this browser'
                          : speakingIdx === idx
                            ? 'Stop reading aloud'
                            : 'Read aloud'
                      }
                      aria-label={speakingIdx === idx ? 'Stop reading aloud' : 'Read ZIG response aloud'}
                      className={`ml-auto p-1 rounded-md transition-colors flex items-center gap-1 ${
                        speakingIdx === idx
                          ? 'text-red-400 bg-red-500/10 border border-red-500/40'
                          : 'text-slate-500 hover:text-blue-300 hover:bg-[#1a2133]'
                      }`}
                    >
                      {speakingIdx === idx ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5" />
                          <span className="text-[10px] font-bold">Stop</span>
                        </>
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}
                <div className="font-sans space-y-2">
                  {m.role === 'assistant' ? renderMarkdown(m.content) : m.content}
                </div>
                <span className={`text-[10px] block mt-2 ${m.role === 'user' ? 'text-blue-200' : 'text-slate-500'}`}>
                  {m.time}
                </span>
              </div>
            </div>
          ))}

          {/* Show ZIG Empty State Illustration if only welcome message is present */}
          {messages.length === 1 && (
            <div className="pt-2">
              <ZigEmptyChatIllustration onSelectPrompt={(p) => handleSend(p)} />
            </div>
          )}

          {/* Active Hunting Radar State */}
          {isLoading && (
            <div className="py-2">
              <ZigThinkingAnimation />
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Chips */}
        <div className="p-2.5 bg-[#0d101a] border-t border-[#222b3e] flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {samplePrompts.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSend(p)}
              className="px-2.5 py-1 rounded-md bg-[#141926] hover:bg-[#1a2133] border border-[#222b3e] text-[11px] text-slate-300 hover:text-blue-300 whitespace-nowrap transition-colors flex items-center gap-1 shrink-0 font-medium"
            >
              <span>{p}</span>
            </button>
          ))}
        </div>

        {(voiceNote || !speechInSupported || !speechOutSupported) && (
          <div className="px-3 py-1.5 bg-[#0d101a] border-t border-[#222b3e] text-[11px] text-slate-400">
            {voiceNote ||
              (!speechInSupported && !speechOutSupported
                ? 'Voice in/out is not supported in this browser — typing works fine.'
                : !speechInSupported
                  ? 'Voice input is not supported in this browser — type instead. Read-aloud still works.'
                  : 'Read-aloud is not supported in this browser. Voice input still works.')}
          </div>
        )}

        {/* Input Form */}
        <form 
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-3 bg-[#0d101a] border-t border-[#222b3e] flex items-center gap-2"
        >
          <div className="relative flex-1">
            <input
              id="input-zig-chat"
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Give ZIG a store, product, or budget (e.g. CVS deals)..."
              className="w-full pl-3.5 pr-8 py-2 rounded-lg bg-[#141926] border border-[#222b3e] text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
            {inputText && (
              <button
                type="button"
                onClick={() => setInputText('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={toggleListening}
            aria-label={isListening ? 'Stop voice input' : 'Ask ZIG by voice'}
            title={
              speechInSupported
                ? isListening
                  ? 'Listening… tap to stop'
                  : 'Ask by voice'
                : 'Voice input is not supported in this browser — type instead'
            }
            className={`p-2 rounded-lg border transition-all flex items-center justify-center shrink-0 ${
              isListening
                ? 'bg-rose-500/20 border-rose-400/60 text-rose-300 animate-pulse'
                : speechInSupported
                  ? 'bg-[#141926] hover:bg-[#1a2133] border-[#222b3e] text-slate-300 hover:text-white'
                  : 'bg-[#141926] border-[#222b3e] text-slate-600'
            }`}
          >
            {speechInSupported ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          </button>

          <button
            id="btn-send-zig-chat"
            type="submit"
            disabled={!inputText.trim() || isLoading}
            aria-label="Send to ZIG"
            title="Send to ZIG"
            className="p-2 rounded-lg bg-[#141926] hover:bg-[#1a2133] disabled:opacity-40 disabled:cursor-not-allowed border border-blue-500/40 text-blue-400 hover:text-blue-300 transition-all shadow-md flex items-center justify-center shrink-0"
          >
            <Brain className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
