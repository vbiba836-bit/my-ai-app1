
import React, { useState, useRef, useEffect } from 'react';
import { Message, Gender, ChatHistory } from '../types';
import { getGeminiResponse, speakText, stopAudio, togglePauseAudio } from '../services/gemini';

interface ChatProps {
  gender: Gender;
  userName: string;
  initialMessages?: Message[];
  isReadOnly?: boolean;
  onSaveHistory?: (history: ChatHistory) => void;
}

const Chat: React.FC<ChatProps> = ({ gender, userName, initialMessages, isReadOnly, onSaveHistory }) => {
  const [messages, setMessages] = useState<Message[]>(initialMessages || [
    { role: 'model', text: `Здравствуй, ${userName}! О чем ты хочешь спросить сегодня? Я здесь, чтобы помочь тебе разобраться в Слове Божием.`, timestamp: Date.now() }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isAudioPaused, setIsAudioPaused] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const themeColor = gender === Gender.MALE ? 'text-[#2E4632]' : 'text-[#B5838D]';
  const borderColor = gender === Gender.MALE ? 'border-[#2E4632]' : 'border-[#B5838D]';
  const accentColor = gender === Gender.MALE ? 'bg-[#2E4632]' : 'bg-[#B5838D]';

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, audioLoading]);

  const handleSend = async () => {
    if (!input.trim() || loading || isReadOnly) return;

    const userMsg: Message = { role: 'user', text: input, timestamp: Date.now() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const history = newMessages.map(m => ({ role: m.role, text: m.text }));
      const response = await getGeminiResponse(input, history, userName);
      
      const modelMsg: Message = { role: 'model', text: response || 'Прости, я не смог найти ответ. Попробуй спросить иначе.', timestamp: Date.now() };
      const finalMessages = [...newMessages, modelMsg];
      setMessages(finalMessages);
      setLoading(false); // Text finished
      
      if (onSaveHistory) {
        onSaveHistory({
          id: messages[0].timestamp.toString(),
          title: input.slice(0, 30) + (input.length > 30 ? '...' : ''),
          messages: finalMessages,
          timestamp: Date.now()
        });
      }

      if (response) {
        setAudioLoading(true); // Voice preparation started
        const success = await speakText(response, gender);
        setAudioLoading(false);
        if (success) {
          setIsAudioPlaying(true);
          setIsAudioPaused(false);
        }
      }

    } catch (err) {
      console.error(err);
      setLoading(false);
      setAudioLoading(false);
    }
  };

  const handleStopAudio = () => {
    stopAudio();
    setIsAudioPlaying(false);
    setIsAudioPaused(false);
    setAudioLoading(false);
  };

  const handleTogglePause = () => {
    const paused = togglePauseAudio();
    setIsAudioPaused(paused);
  };

  const startVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert('Голосовой ввод не поддерживается вашим браузером');
      return;
    }

    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.lang = 'ru-RU';
    recognition.continuous = true;
    recognition.interimResults = true;
    
    recognition.onstart = () => setIsRecording(true);
    recognition.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          setInput(prev => prev + event.results[i][0].transcript);
        }
      }
    };
    recognition.onend = () => setIsRecording(false);
    recognition.start();
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 space-y-4 mb-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] p-4 rounded-xl border-2 shadow-sm ${borderColor} ${m.role === 'user' ? 'bg-[#fcf8f2]' : 'bg-white'}`}>
              <p className="text-lg md:text-xl leading-relaxed whitespace-pre-wrap text-black font-serif">
                {m.text}
              </p>
              <span className="text-xs opacity-50 block mt-2 text-right">
                {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}
        
        {loading && (
          <div className="flex justify-start">
            <div className={`p-3 rounded-lg border-2 ${borderColor} bg-white italic animate-pulse shadow-sm text-lg text-black`}>
              {userName}, пишу тебе ответ...
            </div>
          </div>
        )}

        {audioLoading && (
          <div className="flex justify-start">
            <div className={`p-3 rounded-lg border-2 border-dashed ${borderColor} bg-white/50 italic animate-pulse shadow-sm text-lg text-black flex items-center gap-2`}>
              <span className="animate-spin text-xl">🕯️</span> Готовлю голос для тебя...
            </div>
          </div>
        )}
        
        <div ref={scrollRef} />
      </div>

      <div className="sticky bottom-0 space-y-3">
        {isAudioPlaying && (
          <div className="flex justify-center gap-4 bg-white/80 backdrop-blur p-2 rounded-full border border-black/10 shadow-lg animate-in slide-in-from-bottom-2">
            <button 
              onClick={handleTogglePause}
              className={`p-2 px-4 rounded-full border-2 ${borderColor} ${themeColor} hover:bg-black/5 transition-all font-bold uppercase text-xs`}
            >
              {isAudioPaused ? '▶️ Продолжить' : '⏸ Пауза'}
            </button>
            <button 
              onClick={handleStopAudio}
              className={`p-2 px-4 rounded-full border-2 ${borderColor} ${themeColor} hover:bg-red-50 transition-all font-bold uppercase text-xs`}
            >
              ⏹ Стоп
            </button>
          </div>
        )}

        {!isReadOnly && (
          <div className="bg-[#fdfaf5] shadow-lg p-3 rounded-xl flex items-end gap-3 border-2 border-black/10">
            <button
              onClick={startVoiceInput}
              className={`p-3 rounded-full border-2 ${borderColor} ${isRecording ? 'animate-pulse bg-red-100' : ''} ${themeColor} transition-transform hover:scale-105 active:scale-95 mb-1`}
            >
              {isRecording ? '●' : '🎤'}
            </button>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Спроси о Писании..."
              rows={2}
              className="flex-1 bg-transparent border-b-2 border-black/20 focus:outline-none py-2 text-xl text-black font-serif placeholder:italic resize-none min-h-[60px] max-h-[150px]"
            />
            <button
              onClick={handleSend}
              disabled={loading || audioLoading}
              className={`p-4 rounded-full ${accentColor} text-white shadow-md hover:scale-110 active:scale-90 transition-all disabled:opacity-50 mb-1`}
              aria-label="Отправить"
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;
