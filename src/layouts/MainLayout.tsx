import React from 'react';

export const MainLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen bg-[#F8F7F2] text-[#1F2933] flex flex-col font-sans">
      <header className="bg-white/95 backdrop-blur border-b border-[#D8D3C7] py-4 px-6 sticky top-0 z-50 shadow-xs">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <h1 className="text-xl font-bold tracking-tight text-[#256D5A]">Community Saver</h1>
          <span className="text-xs text-[#59636E] font-semibold">Status: Connected</span>
        </div>
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6">{children}</main>
      <footer className="bg-[#1F2933] text-[#C9C2B6] py-5 px-6 text-center text-sm border-t border-[#111827]">
        <p>© 2026 Community Saver. Civic operations platform.</p>
      </footer>
    </div>
  );
};
