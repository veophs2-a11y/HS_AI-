
import React from 'react';
import { AppTab } from '../types';

interface LayoutProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ activeTab, setActiveTab, children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <div className="bg-blue-600 p-2 rounded-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">HS 셀러 <span className="text-blue-600">빌더</span></h1>
            </div>
            
            <nav className="flex space-x-4">
              <button
                onClick={() => setActiveTab(AppTab.DETAIL)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  activeTab === AppTab.DETAIL 
                    ? 'bg-blue-100 text-blue-700' 
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                상세페이지 제작
              </button>
              <button
                onClick={() => setActiveTab(AppTab.THUMBNAIL)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  activeTab === AppTab.THUMBNAIL 
                    ? 'bg-blue-100 text-blue-700' 
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                썸네일 제작
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {children}
      </main>

      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-slate-500 text-sm">
            이 앱은 <a href="#" target="_blank" rel="noopener noreferrer" className="text-blue-600 font-semibold hover:underline">HS. PARK</a>의 지침으로 만들어졌습니다.
          </p>
          <p className="mt-2 text-slate-400 text-xs">
            © 2024 HS Seller. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Layout;