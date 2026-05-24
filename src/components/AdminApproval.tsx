import React from 'react';
import { useApp } from '../context/AppContext';
import { Shield, Check, Trash2, Users } from 'lucide-react';

export const AdminApproval: React.FC = () => {
  const { currentUser, currentTeacher, allTeachers, approveTeacher, rejectOrDeleteTeacher } = useApp();

  const isAdminUser = currentUser?.email?.toLowerCase() === 'skymars7swd@gmail.com';

  // Only display if the logged-in user is indeed the admin
  if (!isAdminUser) return null;

  const pendingTeachers = allTeachers.filter(t => !t.isApproved && t.email.toLowerCase() !== 'skymars7swd@gmail.com');
  const approvedTeachers = allTeachers.filter(t => t.isApproved && t.email.toLowerCase() !== 'skymars7swd@gmail.com');

  return (
    <div className="bg-slate-900 text-slate-100 rounded-3xl p-6 shadow-xl border border-slate-800">
      <div className="flex items-center gap-2 pb-4 border-b border-slate-800">
        <Shield className="w-5 h-5 text-indigo-400" />
        <h3 className="font-sans font-semibold text-lg text-white">교사 가입 승인 및 관리 (최고 관리자 전용)</h3>
      </div>

      {/* Pending Teachers Section */}
      <div className="mt-5">
        <h4 className="text-xs font-mono font-semibold tracking-wider text-amber-400 uppercase mb-3 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping"></span>
          승인 대기 중 ({pendingTeachers.length})
        </h4>
        {pendingTeachers.length === 0 ? (
          <p className="text-sm text-slate-500 py-3 text-center bg-slate-950/45 rounded-xl border border-slate-850">
            대기 중인 교사 가입 신청이 없습니다.
          </p>
        ) : (
          <div className="space-y-2">
            {pendingTeachers.map((tc) => (
              <div 
                key={tc.id} 
                className="flex items-center justify-between p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80 hover:border-slate-700 transition"
              >
                <div>
                  <div className="font-medium text-sm text-white">{tc.name} 교사</div>
                  <div className="text-xs text-slate-400 mt-0.5">{tc.email} · {tc.classId ? `${tc.classId} 담당` : '담당학급 미정'}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => approveTeacher(tc.id)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow transition cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    승인
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`${tc.name} 선생님의 가입 신청을 거절하고 삭제하시겠습니까?`)) {
                        rejectOrDeleteTeacher(tc.id);
                      }
                    }}
                    className="p-1.5 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 rounded-lg transition cursor-pointer"
                    title="거절/삭제"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Approved Teachers Section */}
      <div className="mt-6">
        <h4 className="text-xs font-mono font-semibold tracking-wider text-indigo-400 uppercase mb-3 flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5" />
          승인 완료 교사 명단 ({approvedTeachers.length})
        </h4>
        {approvedTeachers.length === 0 ? (
          <p className="text-xs text-slate-600 py-2 text-center">
            승인된 교사가 아직 없습니다.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
            {approvedTeachers.map((tc) => (
              <div key={tc.id} className="flex items-center justify-between p-2.5 bg-slate-950/40 rounded-xl border border-slate-850 text-xs">
                <div>
                  <span className="font-semibold text-slate-200">{tc.name}</span>
                  <span className="text-slate-400 ml-1.5">({tc.classId || '담당무'})</span>
                </div>
                <button
                  onClick={() => {
                    if (confirm(`${tc.name} 선생님을 삭제하시겠습니까?`)) {
                      rejectOrDeleteTeacher(tc.id);
                    }
                  }}
                  className="text-slate-500 hover:text-rose-400 p-1 rounded hover:bg-slate-900 transition cursor-pointer"
                  title="교사 권한 회수"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
