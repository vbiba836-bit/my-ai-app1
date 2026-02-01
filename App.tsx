
import React, { useState, useEffect } from 'react';
import { AppState, UserProfile, Gender, ChatHistory, Saint } from './types';
import BookLayout from './components/BookLayout';
import Chat from './components/Chat';
import { PRAYERS, SAINTS } from './constants';
import { getDailyQuote, speakText, stopAudio, togglePauseAudio, getSaintLifeDetails } from './services/gemini';

const App: React.FC = () => {
  const [view, setView] = useState<AppState>('onboarding');
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [dailyQuote, setDailyQuote] = useState<any>(null);
  const [selectedHistory, setSelectedHistory] = useState<ChatHistory | null>(null);
  const [selectedSaint, setSelectedSaint] = useState<Saint | null>(null);
  const [loadingSaint, setLoadingSaint] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isAudioPaused, setIsAudioPaused] = useState(false);

  useEffect(() => {
    const savedProfiles = localStorage.getItem('orthodox_book_profiles');
    if (savedProfiles) {
      const parsed = JSON.parse(savedProfiles);
      setProfiles(parsed);
      
      const lastActiveId = localStorage.getItem('orthodox_book_active_id');
      if (lastActiveId) {
        const active = parsed.find((p: UserProfile) => p.id === lastActiveId);
        if (active) {
          setUser(active);
          setView('main_menu');
        }
      }
    }
  }, []);

  const saveProfile = (gender: Gender, name: string) => {
    const newProfile: UserProfile = { 
      id: Date.now().toString(), 
      name, 
      gender, 
      history: [] 
    };
    const updatedProfiles = [...profiles, newProfile];
    setProfiles(updatedProfiles);
    setUser(newProfile);
    localStorage.setItem('orthodox_book_profiles', JSON.stringify(updatedProfiles));
    localStorage.setItem('orthodox_book_active_id', newProfile.id);
    setView('main_menu');
  };

  const switchProfile = (p: UserProfile) => {
    setUser(p);
    localStorage.setItem('orthodox_book_active_id', p.id);
    setView('main_menu');
  };

  const saveChatToHistory = (chat: ChatHistory) => {
    if (!user) return;
    
    const updatedUser = {
      ...user,
      history: [chat, ...user.history.filter(h => h.id !== chat.id)]
    };
    
    const updatedProfiles = profiles.map(p => p.id === user.id ? updatedUser : p);
    setProfiles(updatedProfiles);
    setUser(updatedUser);
    localStorage.setItem('orthodox_book_profiles', JSON.stringify(updatedProfiles));
  };

  const handleFetchQuote = async () => {
    setView('daily_quote');
    const quote = await getDailyQuote();
    setDailyQuote(quote);
  };

  const handleOpenSaint = async (saint: Saint) => {
    setSelectedSaint(saint);
    setView('saint_detail');
    if (!saint.detailedLife) {
      setLoadingSaint(true);
      const detailed = await getSaintLifeDetails(saint.name);
      setSelectedSaint({ ...saint, detailedLife: detailed });
      setLoadingSaint(false);
    }
  };

  const handleSpeech = async (text: string) => {
    handleStopAudio();
    setAudioLoading(true);
    const success = await speakText(text, user!.gender);
    setAudioLoading(false);
    if (success) {
      setIsAudioPlaying(true);
      setIsAudioPaused(false);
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

  const renderContent = () => {
    const themeColor = user?.gender === Gender.MALE ? 'text-[#2E4632]' : 'text-[#B5838D]';
    const borderColor = user?.gender === Gender.MALE ? 'border-[#2E4632]' : 'border-[#B5838D]';
    const accentColor = user?.gender === Gender.MALE ? 'bg-[#2E4632]' : 'bg-[#B5838D]';

    switch (view) {
      case 'onboarding':
        return (
          <div className="flex flex-col items-center justify-center space-y-6 py-4">
            <div className="text-4xl text-[#3d2b1f] opacity-50">☦</div>
            <h2 className="text-2xl font-serif font-bold text-[#3d2b1f] text-center uppercase tracking-widest">Мир вашему дому</h2>
            
            {profiles.length > 0 && (
              <div className="w-full space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-lg italic opacity-70">Выберите существующий профиль:</p>
                  <button 
                    onClick={() => { localStorage.clear(); window.location.reload(); }} 
                    className="text-xs text-red-700 opacity-50 hover:opacity-100"
                  >
                    Сбросить всё
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto p-2 border rounded-lg bg-black/5">
                  {profiles.map(p => (
                    <button 
                      key={p.id}
                      onClick={() => switchProfile(p)}
                      className={`flex items-center justify-between p-3 bg-white border-2 rounded-lg shadow-sm hover:border-[#3d2b1f] transition-all`}
                    >
                      <span className="font-bold font-serif text-lg">{p.name}</span>
                      <span className={p.gender === Gender.MALE ? 'text-[#2E4632]' : 'text-[#B5838D]'}>☦</span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 py-2">
                  <div className="h-[1px] bg-black/10 flex-1"></div>
                  <span className="text-xs uppercase opacity-30">Или создайте новый</span>
                  <div className="h-[1px] bg-black/10 flex-1"></div>
                </div>
              </div>
            )}

            <p className="text-lg text-center italic">Как мне к вам обращаться?</p>
            <input 
              id="name-input"
              type="text" 
              placeholder="Ваше имя" 
              className="border-b-2 border-[#3d2b1f] bg-transparent text-center text-2xl focus:outline-none w-64 text-black font-serif"
            />
            <div className="flex gap-6">
              <button 
                onClick={() => {
                  const nameInput = document.getElementById('name-input') as HTMLInputElement;
                  saveProfile(Gender.MALE, nameInput.value || 'Брат');
                }}
                className="group flex flex-col items-center space-y-2 transition-transform hover:scale-105"
              >
                <div className="w-16 h-16 rounded-full border-4 border-[#2E4632] flex items-center justify-center text-2xl group-hover:bg-[#2E4632] group-hover:text-white transition-all shadow-md">☦</div>
                <span className="font-bold text-[#2E4632] uppercase text-xs tracking-tighter">Мужчина</span>
              </button>
              <button 
                onClick={() => {
                  const nameInput = document.getElementById('name-input') as HTMLInputElement;
                  saveProfile(Gender.FEMALE, nameInput.value || 'Сестра');
                }}
                className="group flex flex-col items-center space-y-2 transition-transform hover:scale-105"
              >
                <div className="w-16 h-16 rounded-full border-4 border-[#B5838D] flex items-center justify-center text-2xl group-hover:bg-[#B5838D] group-hover:text-white transition-all shadow-md">☦</div>
                <span className="font-bold text-[#B5838D] uppercase text-xs tracking-tighter">Женщина</span>
              </button>
            </div>
          </div>
        );

      case 'main_menu':
        return (
          <div className="flex flex-col space-y-4 py-2">
            <div className="text-center mb-4">
              <div className="flex justify-center items-center gap-2 mb-1">
                 <h2 className={`text-2xl font-serif font-bold ${themeColor} uppercase tracking-widest`}>{user?.name}</h2>
                 <button 
                   onClick={() => setView('onboarding')}
                   className={`text-[10px] p-1 px-2 border rounded uppercase font-bold opacity-60 hover:opacity-100 bg-white shadow-sm transition-all ${borderColor}`}
                 >
                   ⚙ Профили
                 </button>
              </div>
              <p className="opacity-70 text-lg italic">Мир вашему сердцу, {user?.name}</p>
            </div>
            
            <button onClick={() => setView('chat')} className={`p-4 border-2 ${borderColor} rounded-lg text-xl bg-white hover:bg-[#fcf8f2] transition-all text-left flex items-center justify-between shadow-md font-serif`}>
              <span className="text-black font-bold">📖 Беседа о Писании</span>
              <span className={themeColor}>→</span>
            </button>
            
            <button onClick={handleFetchQuote} className={`p-4 border-2 ${borderColor} rounded-lg text-xl bg-white hover:bg-[#fcf8f2] transition-all text-left flex items-center justify-between shadow-md font-serif`}>
              <span className="text-black font-bold">🕯️ Цитата дня</span>
              <span className={themeColor}>→</span>
            </button>

            <button onClick={() => setView('history')} className={`p-4 border-2 ${borderColor} rounded-lg text-xl bg-white hover:bg-[#fcf8f2] transition-all text-left flex items-center justify-between shadow-md font-serif`}>
              <span className="text-black font-bold">📜 История бесед</span>
              <span className={themeColor}>→</span>
            </button>
            
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setView('prayers')} className={`p-3 border-2 ${borderColor} rounded-lg text-lg bg-white hover:bg-[#fcf8f2] transition-all text-center flex flex-col items-center gap-1 shadow-md font-serif`}>
                <span className="text-black font-bold">🙏 Молитвы</span>
              </button>
              
              <button onClick={() => setView('saints')} className={`p-3 border-2 ${borderColor} rounded-lg text-lg bg-white hover:bg-[#fcf8f2] transition-all text-center flex flex-col items-center gap-1 shadow-md font-serif`}>
                <span className="text-black font-bold">🌟 Святые</span>
              </button>
            </div>

            <button 
              onClick={() => setView('onboarding')}
              className={`mt-4 py-2 text-sm text-center font-bold opacity-40 hover:opacity-100 uppercase tracking-widest ${themeColor}`}
            >
              ⚜ Сменить профиль ⚜
            </button>
          </div>
        );

      case 'chat':
        return <Chat gender={user!.gender} userName={user!.name} onSaveHistory={saveChatToHistory} />;

      case 'history':
        return (
          <div className="space-y-4 py-4">
            <h3 className={`text-2xl font-serif font-bold ${themeColor} border-b-2 ${borderColor} pb-2 uppercase tracking-widest`}>Ваши беседы</h3>
            {user?.history && user.history.length > 0 ? (
              <div className="space-y-3">
                {user.history.map(h => (
                  <button 
                    key={h.id}
                    onClick={() => {
                      setSelectedHistory(h);
                      setView('history_detail');
                    }}
                    className={`w-full p-4 border-2 ${borderColor} bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow text-left flex items-center justify-between group`}
                  >
                    <div className="flex flex-col">
                      <span className="font-bold text-lg text-black">{h.title}</span>
                      <span className="text-sm opacity-50">{new Date(h.timestamp).toLocaleDateString()}</span>
                    </div>
                    <span className={`text-xl group-hover:translate-x-1 transition-transform ${themeColor}`}>→</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 italic opacity-50 text-xl">
                {user?.name}, у тебя еще нет бесед...
              </div>
            )}
          </div>
        );

      case 'history_detail':
        return selectedHistory ? (
          <div className="h-full flex flex-col">
            <Chat gender={user!.gender} userName={user!.name} initialMessages={selectedHistory.messages} isReadOnly={true} />
            <button 
              onClick={() => {
                setView('chat'); 
              }}
              className={`mt-4 w-full p-3 border-2 ${borderColor} ${themeColor} font-bold rounded-lg hover:bg-black/5 uppercase tracking-widest transition-colors`}
            >
              ☦ Продолжить беседу
            </button>
          </div>
        ) : null;

      case 'daily_quote':
        return (
          <div className="space-y-6 py-4 flex flex-col items-center relative">
             {audioLoading && (
              <div className="fixed top-24 z-50 bg-white/90 shadow-xl p-3 rounded-full border-2 border-current items-center flex gap-2 animate-pulse text-xs font-bold uppercase">
                 🕯️ Готовлю голос...
              </div>
            )}
            {isAudioPlaying && (
              <div className="fixed top-24 z-50 flex gap-4 bg-white shadow-xl p-3 rounded-full border-2 border-current items-center">
                 <button onClick={handleTogglePause} className="font-bold text-xs uppercase px-2">{isAudioPaused ? '▶️' : '⏸'}</button>
                 <button onClick={handleStopAudio} className="font-bold text-xs uppercase px-2">⏹</button>
              </div>
            )}
            {dailyQuote ? (
              <>
                <div className={`p-8 border-x-8 ${borderColor} bg-[#fcf8f2] italic text-2xl text-center leading-relaxed shadow-lg text-black font-serif rounded-sm relative`}>
                  <div className={`absolute top-0 left-0 p-2 opacity-20 text-4xl ${themeColor}`}>❝</div>
                  «{dailyQuote.verse}»
                  <div className={`absolute bottom-0 right-0 p-2 opacity-20 text-4xl ${themeColor}`}>❞</div>
                </div>
                <div className={`text-lg font-bold ${themeColor} uppercase tracking-[0.3em]`}>
                  — {dailyQuote.reference} —
                </div>
                <div className="space-y-6 text-xl bg-[#fffdfa] p-6 rounded-lg shadow-inner border-2 border-black/5 w-full font-serif text-black">
                  <div className="space-y-2">
                    <h4 className={`font-bold border-b-2 ${borderColor} inline-block pr-4 ${themeColor} uppercase text-sm tracking-widest`}>Толкование:</h4>
                    <p className="leading-relaxed">{dailyQuote.interpretation}</p>
                  </div>
                  <div className="space-y-2">
                    <h4 className={`font-bold border-b-2 ${borderColor} inline-block pr-4 ${themeColor} uppercase text-sm tracking-widest`}>К размышлению:</h4>
                    <p className="italic leading-relaxed opacity-80">{dailyQuote.thought}</p>
                  </div>
                </div>
                <button 
                  onClick={() => handleSpeech(`${dailyQuote.verse}. ${dailyQuote.interpretation}`)}
                  disabled={audioLoading}
                  className={`mt-4 px-8 py-3 border-4 ${borderColor} bg-white rounded-full ${themeColor} hover:scale-105 active:scale-95 transition-all shadow-lg font-bold uppercase tracking-widest disabled:opacity-50`}
                >
                  🎧 Прослушать
                </button>
              </>
            ) : (
              <p className="animate-pulse text-black italic text-2xl font-serif">{user?.name}, книга открывается...</p>
            )}
          </div>
        );

      case 'prayers':
        return (
          <div className="space-y-6 py-4">
             {audioLoading && (
              <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-white/90 shadow-xl p-3 rounded-full border-2 border-current items-center flex gap-2 animate-pulse text-xs font-bold uppercase">
                 🕯️ Готовлю голос...
              </div>
            )}
            {PRAYERS.map(p => (
              <div key={p.id} className={`p-6 border-2 shadow-md ${borderColor} rounded-xl bg-white space-y-3 font-serif`}>
                <div className="flex justify-between items-start">
                  <h3 className={`font-bold text-2xl ${themeColor}`}>{p.title}</h3>
                  <span className={`text-sm opacity-60 uppercase font-bold tracking-tighter ${themeColor}`}>{p.category}</span>
                </div>
                <p className="text-xl leading-relaxed whitespace-pre-wrap italic text-black border-l-4 pl-4 border-black/5">"{p.text}"</p>
                <button 
                  onClick={() => handleSpeech(p.text)}
                  disabled={audioLoading}
                  className={`flex items-center gap-2 text-sm p-2 rounded-lg hover:bg-black/5 transition-colors ${themeColor} font-bold uppercase tracking-widest border border-current disabled:opacity-50`}
                >
                  🔊 Озвучить
                </button>
              </div>
            ))}
          </div>
        );

      case 'saints':
        return (
          <div className="space-y-8 py-4">
            {SAINTS.map(s => (
              <div key={s.id} className="space-y-4 bg-white p-6 rounded-xl shadow-md border-2 border-black/5 font-serif relative overflow-hidden text-black">
                <div className={`absolute top-0 right-0 p-4 opacity-10 text-6xl ${themeColor}`}>☦</div>
                <h3 className={`text-3xl font-bold border-b-4 ${borderColor} inline-block pr-6 ${themeColor} uppercase tracking-widest`}>{s.name}</h3>
                <div className="space-y-4 text-xl">
                  <p className="leading-relaxed">
                    <span className={`font-bold ${themeColor} block uppercase text-sm mb-1`}>Кратко:</span> 
                    {s.life}
                  </p>
                  <button 
                    onClick={() => handleOpenSaint(s)}
                    className={`text-sm font-bold uppercase tracking-widest underline decoration-2 ${themeColor}`}
                  >
                    📖 Открыть полное житие
                  </button>
                </div>
              </div>
            ))}
          </div>
        );

      case 'saint_detail':
        return selectedSaint ? (
          <div className="space-y-6 py-4 font-serif text-black relative">
            {audioLoading && (
              <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-white/90 shadow-xl p-3 rounded-full border-2 border-current items-center flex gap-2 animate-pulse text-xs font-bold uppercase">
                 🕯️ Готовлю голос...
              </div>
            )}
            {isAudioPlaying && (
              <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 flex gap-4 bg-white shadow-xl p-3 rounded-full border-2 border-current items-center">
                 <button onClick={handleTogglePause} className="font-bold text-xs uppercase px-2">{isAudioPaused ? '▶️' : '⏸'}</button>
                 <button onClick={handleStopAudio} className="font-bold text-xs uppercase px-2">⏹</button>
              </div>
            )}
            <h2 className={`text-4xl font-bold border-b-4 ${borderColor} inline-block pr-8 ${themeColor} uppercase tracking-[0.2em]`}>
              {selectedSaint.name}
            </h2>
            {loadingSaint ? (
              <div className="py-20 text-center italic text-2xl animate-pulse">
                Летопись составляется... {user?.name}, подождите немного...
              </div>
            ) : (
              <>
                <div className="bg-[#fffdfa] p-6 rounded-xl border-2 border-black/5 shadow-inner leading-relaxed text-xl whitespace-pre-wrap">
                  {selectedSaint.detailedLife}
                </div>
                <div className={`p-6 border-l-8 ${borderColor} bg-white shadow-md italic text-xl`}>
                  <span className={`font-bold block not-italic uppercase text-sm mb-2 ${themeColor}`}>О чем молятся святому:</span>
                  {selectedSaint.help}
                </div>
                <button 
                  onClick={() => handleSpeech(selectedSaint.detailedLife!)}
                  disabled={audioLoading}
                  className={`w-full py-4 border-4 ${borderColor} bg-white rounded-full ${themeColor} hover:scale-[1.02] transition-all shadow-lg font-bold uppercase tracking-widest flex items-center justify-center gap-3 disabled:opacity-50`}
                >
                  🎧 Прослушать житие
                </button>
              </>
            )}
          </div>
        ) : null;

      default:
        return <div>Unknown View</div>;
    }
  };

  return (
    <BookLayout 
      gender={user?.gender} 
      title={view === 'main_menu' ? 'Книга' : view === 'chat' ? 'Беседа' : view === 'daily_quote' ? 'Слово' : view === 'prayers' ? 'Молитвы' : view === 'saints' ? 'Святые' : view === 'history' ? 'История' : view === 'saint_detail' ? 'Житие' : 'Книга'}
      onBack={view !== 'onboarding' && view !== 'main_menu' ? () => setView('main_menu') : undefined}
    >
      {renderContent()}
    </BookLayout>
  );
};

export default App;
