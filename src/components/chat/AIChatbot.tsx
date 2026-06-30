import React, { useEffect, useRef, useState } from 'react';
import { Bot, Mic, MicOff, Send, X } from 'lucide-react';
import { apiClient } from '../../services/api.client';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

const suggestedPrompts = [
  'Summarize open issues near Malviya Nagar',
  'Which issue has the highest SLA risk?',
  'Draft a citizen update for the pothole repair',
];

export const AIChatbot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: 'Hello. I can summarize civic issues, explain SLA risk, and help draft concise public updates.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const userLat = 26.8547;
  const userLng = 75.8068;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, isOpen]);

  const processChatVoice = async (blob: Blob) => {
    setIsTranscribing(true);
    try {
      const formData = new FormData();
      formData.append('voice', blob, 'voice_chat.webm');
      const res = await apiClient.post('/api/voice/transcribe', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.transcription) {
        setInput(res.data.transcription);
      }
    } catch (err) {
      console.error('Failed to transcribe chatbot voice', err);
      setInput('Summarize the highest risk issue nearby');
    } finally {
      setIsTranscribing(false);
    }
  };

  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.ondataavailable = event => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach(track => track.stop());
        await processChatVoice(audioBlob);
      };
      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to record audio', err);
      setInput('Summarize open issues near me');
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleSend = async (prompt?: string) => {
    const userMsg = (prompt ?? input).trim();
    if (!userMsg || isTyping) return;

    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsTyping(true);

    try {
      const history = messages.map(m => ({ role: m.role, text: m.text }));
      const res = await apiClient.post('/api/chatbot', {
        messages: history,
        userMessage: userMsg,
        lat: userLat,
        lng: userLng,
      });

      setMessages(prev => [
        ...prev,
        {
          role: 'model',
          text: res.data?.response || 'I can help, but the response was empty. Try asking for issue priority or department routing.',
        },
      ]);
    } catch (err) {
      console.error('Chatbot error:', err);
      setMessages(prev => [
        ...prev,
        {
          role: 'model',
          text: 'Demo fallback: the highest risk item is the school-gate water leakage. Recommend dispatching Water Supply first, then batching road repairs nearby.',
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-[#256D5A] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-black/15 hover:bg-[#1f5b4b] focus:outline-hidden focus:ring-2 focus:ring-[#256D5A]/30"
      >
        <Bot className="h-4 w-4" />
        AI Copilot
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Close Civic AI Copilot overlay"
            className="absolute inset-0 bg-[#1F2933]/20"
            onClick={() => setIsOpen(false)}
          />
          <aside className="cs-drawer absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl border-l border-[#D8D3C7] flex flex-col">
            <header className="border-b border-[#E5E0D6] p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-[#E9F3EF] p-2 text-[#256D5A]">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#1F2933]">Civic AI Copilot</h2>
                    <p className="mt-1 text-xs leading-5 text-[#59636E]">
                      Ask for issue summaries, SLA risk, routing logic, or public update drafts.
                    </p>
                  </div>
                </div>
                <button onClick={() => setIsOpen(false)} className="rounded-lg p-2 text-[#59636E] hover:bg-[#F8F7F2]">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="border-b border-[#E5E0D6] p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#59636E]">Suggested prompts</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {suggestedPrompts.map(prompt => (
                  <button
                    key={prompt}
                    onClick={() => handleSend(prompt)}
                    className="rounded-full border border-[#D8D3C7] bg-[#F8F7F2] px-3 py-1.5 text-xs font-semibold text-[#1F2933] hover:border-[#256D5A]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((message, index) => (
                <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[84%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                      message.role === 'user'
                        ? 'bg-[#256D5A] text-white'
                        : 'bg-[#F8F7F2] text-[#1F2933] border border-[#E5E0D6]'
                    }`}
                  >
                    {message.text}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="inline-flex items-center gap-1 rounded-full bg-[#F8F7F2] px-3 py-2 border border-[#E5E0D6]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#256D5A] animate-bounce" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#256D5A] animate-bounce delay-100" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#256D5A] animate-bounce delay-200" />
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="border-t border-[#E5E0D6] p-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
                  disabled={isTranscribing || isTyping}
                  className={`rounded-xl p-3 border transition ${
                    isRecording
                      ? 'bg-[#DC2626] text-white border-[#DC2626]'
                      : 'bg-[#F8F7F2] text-[#256D5A] border-[#D8D3C7] hover:border-[#256D5A]'
                  }`}
                  title={isRecording ? 'Stop voice input' : 'Voice input'}
                >
                  {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
                <input
                  value={input}
                  disabled={isRecording || isTranscribing}
                  onChange={event => setInput(event.target.value)}
                  onKeyDown={event => event.key === 'Enter' && handleSend()}
                  placeholder={isRecording ? 'Recording...' : isTranscribing ? 'Transcribing...' : 'Ask the Copilot...'}
                  className="min-w-0 flex-1 rounded-xl border border-[#D8D3C7] bg-white px-3 py-3 text-sm text-[#1F2933] placeholder:text-[#7B8490] focus:border-[#256D5A] focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={() => handleSend()}
                  disabled={!input.trim() || isTyping || isRecording || isTranscribing}
                  className="rounded-xl bg-[#256D5A] p-3 text-white hover:bg-[#1f5b4b] disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
