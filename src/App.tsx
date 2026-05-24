/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider } from './context/AppContext';
import { TeacherAuth } from './components/TeacherAuth';
import { AdminApproval } from './components/AdminApproval';
import { Dashboard } from './components/Dashboard';
import { Heart, Sparkles, GraduationCap, Clock } from 'lucide-react';

export default function App() {
  // Current metadata time
  const currentTimeString = "2026-05-24";

  return (
    <AppProvider>
      <div className="min-h-screen text-slate-800 font-sans pb-16 selection:bg-indigo-100 selection:text-indigo-900">
        
        {/* Top Accent Gradient Bar */}
        <div className="h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 w-full" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 sm:mt-10 space-y-8">
          
          {/* Header section */}
          <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-200/60">
            <div className="flex items-start gap-4">
              <div className="p-3.5 bg-indigo-600 text-white rounded-3xl shadow-md flex-shrink-0">
                <GraduationCap className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 bg-indigo-150 text-indigo-700 font-mono font-bold text-[10px] rounded-full uppercase tracking-wider">
                    Pumassi Dashboard
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-100 font-medium">
                    <Sparkles className="w-3 h-3" />
                    실시간 동기화
                  </span>
                </div>
                <h1 className="font-sans font-extrabold text-slate-900 text-3xl sm:text-4xl tracking-tight">
                  산현중학교 품앗이 사이트
                </h1>
                <p className="text-sm sm:text-base text-slate-500 max-w-2xl leading-relaxed">
                  도움{" "}<span className="text-amber-500">🤝</span>, 발전{" "}<span className="text-emerald-500">📈</span>, 칭찬{" "}<span className="text-pink-500">🌸</span>, 봉사{" "}<span className="text-indigo-500">🧹</span>를 통해 서로를 북돋우고 함께 성장하는 자랑스러운 산현중학교 품앗이 공동체입니다.
                </p>
              </div>
            </div>

            {/* Sub Meta Info Corner */}
            <div className="flex flex-col items-end gap-1.5 self-start md:self-center">
              <div className="bg-white border border-slate-150 rounded-2xl px-4 py-2.5 flex items-center gap-2.5 text-xs text-slate-600 shadow-sm">
                <Clock className="w-4 h-4 text-indigo-500" />
                <span className="font-medium font-sans">학기: <strong className="text-slate-800">2026학년도 1학기</strong></span>
                <span className="text-slate-300">|</span>
                <span className="font-mono">{currentTimeString} 기준</span>
              </div>
            </div>
          </header>

          {/* Teacher Authorization Panel (Sign in/Up/State Check) */}
          <section className="space-y-2">
            <TeacherAuth />
          </section>

          {/* Admin Command Panel (Only visible if the admin is logged in) */}
          <section className="space-y-2">
            <AdminApproval />
          </section>

          {/* Main Dashboard Panel */}
          <main className="space-y-4">
            <Dashboard />
          </main>

          {/* Footer part */}
          <footer className="text-center pt-8 border-t border-slate-200/50 text-xs text-slate-400 space-y-1.5 font-sans">
            <p>산현중학교 품앗이 실시간 기록 시스템 © 2026. All rights Reserved.</p>
            <p className="flex items-center justify-center gap-1">
              Made with <Heart className="w-3 h-3 text-rose-500 fill-rose-500" /> for Sanhyun Middle School students.
            </p>
          </footer>

        </div>
      </div>
    </AppProvider>
  );
}

