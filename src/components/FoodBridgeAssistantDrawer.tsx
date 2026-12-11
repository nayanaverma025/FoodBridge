import React, { useState } from 'react';
import { Bot, Send, X, Loader2 } from 'lucide-react';
import { sendAssistantMessage } from '../services/apiService';
import { useAuth } from '../contexts/AuthContext';
import { useFoodBridge } from '../contexts/FoodBridgeContext';
import type { ChatMessage } from '../types';

interface FoodBridgeAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
}

const SUGGESTED_PROMPTS = [
  'How do I list surplus food safely?',
  'Explain the Smart Matching score weights',
  'What happens after an NGO requests a donation?',
  'Which donations are available right now?',
];

export const FoodBridgeAssistantDrawer: React.FC<FoodBridgeAssistantDrawerProps> = ({
  open,
  onClose,
}) => {
  const { profile } = useAuth();
  const { donations, volunteerTasks } = useFoodBridge();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Hello! I am the FoodBridge Assistant. Ask me how to list surplus meals, match with nearby NGOs, coordinate volunteer pickups, or navigate any FoodBridge workflow.',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  if (!open) return null;

  const platformContext = `Available listings: ${donations
    .filter((d) => d.status === 'AVAILABLE' || d.status === 'REQUESTED')
    .slice(0, 5)
    .map((d) => `${d.foodName} (${d.quantity} ${d.unit}, ${d.status})`)
    .join('; ')}. Open volunteer tasks: ${volunteerTasks.filter((t) => t.status === 'OPEN').length}.`;

  const handleSend = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      const { reply } = await sendAssistantMessage({
        message: text,
        history: messages.map((m) => ({ role: m.role, text: m.text })),
        userRole: profile?.role || 'visitor',
        platformContext,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: reply,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'model',
          text:
            err instanceof Error
              ? `Assistant notice: ${err.message}`
              : 'Could not reach FoodBridge Assistant right now.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-[1px]">
      <div className="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-[#166534] text-white">
          <div className="flex items-center gap-2.5">
            <Bot className="w-5 h-5 text-[#FACC15]" />
            <div>
              <h2 className="text-sm font-semibold">FoodBridge Assistant</h2>
              <p className="text-xs text-emerald-100">Powered by Gemini AI</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            aria-label="Close assistant"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAF8]">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#166534] text-white'
                    : 'bg-white border border-slate-200 text-[#1F2937]'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-500 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#10B981]" />
                <span>Thinking...</span>
              </div>
            </div>
          )}
        </div>

        <div className="p-3 border-t border-slate-200 bg-white space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_PROMPTS.map((q) => (
              <button
                key={q}
                onClick={() => handleSend(q)}
                disabled={sending}
                className="text-xs px-2.5 py-1 rounded-md border border-slate-200 bg-[#F8FAF8] hover:border-[#10B981] text-[#1F2937] transition-colors text-left"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about listings, matching, or pickups..."
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="px-3.5 py-2 rounded-lg bg-[#166534] text-white text-sm font-medium hover:bg-[#14532d] disabled:opacity-50 transition-colors flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
