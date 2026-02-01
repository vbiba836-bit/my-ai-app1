
import React from 'react';
import { Gender } from '../types';

interface BookLayoutProps {
  children: React.ReactNode;
  gender?: Gender;
  title?: string;
  onBack?: () => void;
}

const ByzantineOrnament = () => (
  <svg width="40" height="100%" viewBox="0 0 40 400" preserveAspectRatio="none" className="opacity-20 pointer-events-none">
    <pattern id="byz-pattern" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M20 0 L40 20 L20 40 L0 20 Z" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="20" cy="20" r="8" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M0 0 L10 10 M30 10 L40 0 M30 30 L40 40 M0 40 L10 30" stroke="currentColor" strokeWidth="1" />
    </pattern>
    <rect width="40" height="100%" fill="url(#byz-pattern)" />
  </svg>
);

const BookLayout: React.FC<BookLayoutProps> = ({ children, gender, title, onBack }) => {
  const themeColor = gender === Gender.MALE ? 'text-[#2E4632]' : 'text-[#B5838D]';
  const borderColor = gender === Gender.MALE ? 'border-[#2E4632]' : 'border-[#B5838D]';
  const accentColor = gender === Gender.MALE ? '#2E4632' : '#B5838D';
  
  return (
    <div className="min-h-screen flex items-center justify-center p-4 md:p-8 overflow-hidden bg-[#1a1a1a]">
      {/* Outer Cover */}
      <div className={`relative w-full max-w-3xl h-[90vh] bg-[#3d2b1f] rounded-lg shadow-2xl p-2 transition-all duration-700 transform hover:scale-[1.005] border-x-4 border-[#2a1d15]`}>
        {/* Book Spine Shadow */}
        <div className="absolute left-6 top-0 bottom-0 w-12 bg-black/30 pointer-events-none z-10" />
        
        {/* Paper Pages */}
        <div className="w-full h-full parchment-bg rounded shadow-inner overflow-hidden relative border-l-8 border-black/10 flex flex-col">
          
          {/* Header */}
          <header className={`p-4 md:p-6 border-b-2 ${borderColor} flex items-center justify-between relative bg-white/40`}>
            {onBack ? (
              <button 
                onClick={onBack}
                className={`text-lg font-bold hover:opacity-70 transition-opacity ${themeColor} uppercase tracking-tighter flex items-center gap-1`}
              >
                <span className="text-xl">«</span> Меню
              </button>
            ) : <div className="w-16" />}
            
            <h1 className={`text-xl md:text-3xl font-serif font-bold text-center tracking-[0.2em] uppercase ${themeColor}`}>
              {title || 'Книга Собеседник'}
            </h1>
            
            <div className="w-16" />

            {/* Top Corner Ornaments */}
            <div className={`absolute top-2 left-2 text-2xl opacity-30 ${themeColor}`}>⚜</div>
            <div className={`absolute top-2 right-2 text-2xl opacity-30 ${themeColor}`}>⚜</div>
          </header>

          <div className="flex-1 flex overflow-hidden relative">
            {/* Left Byzantine Ornament Side */}
            <div className={`w-8 md:w-12 h-full border-r ${borderColor} flex justify-center ${themeColor}`}>
              <ByzantineOrnament />
            </div>

            {/* Main Content Area */}
            <main className="flex-1 overflow-y-auto p-4 md:p-8 scroll-smooth bg-white/20">
              <div className={`ornament-border ${borderColor} min-h-full flex flex-col bg-white shadow-xl rounded-sm p-4 md:p-6 relative`}>
                {children}
              </div>
            </main>

            {/* Right Byzantine Ornament Side */}
            <div className={`w-8 md:w-12 h-full border-l ${borderColor} flex justify-center ${themeColor}`}>
              <ByzantineOrnament />
            </div>
          </div>

          {/* Footer Decoration */}
          <footer className={`h-10 border-t-2 ${borderColor} flex justify-center items-center ${themeColor} bg-white/40 pointer-events-none`}>
            <span className="text-2xl tracking-[1em] opacity-60">❦❧❦❧</span>
          </footer>
        </div>
      </div>
    </div>
  );
};

export default BookLayout;
