import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { loginWithGoogle, logout } from '../firebase';
import { LogIn, LogOut, CheckCircle, ShieldAlert, Award, School } from 'lucide-react';

export const TeacherAuth: React.FC = () => {
  const { currentUser, currentTeacher, registerTeacherProfile, isAuthLoading, classes } = useApp();
  const [name, setName] = useState('');
  const [classId, setClassId] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

  const handleGoogleLogin = async () => {
    try {
      await loginWithGoogle();
    } catch (err) {
      alert("로그인 중 오류가 발생했습니다: " + (err as Error).message);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert("이름을 입력해주세요.");
      return;
    }
    try {
      await registerTeacherProfile(name, classId || undefined);
      setIsRegistering(false);
    } catch (err) {
      alert("회원가입 신청 중 오류가 발생했습니다.");
    }
  };

  if (isAuthLoading) {
    return (
      <div className="flex items-center space-x-2 text-slate-500 font-mono text-sm">
        <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
        <span>인증 정보 확인 중...</span>
      </div>
    );
  }

  // 1. Not Logged In
  if (!currentUser) {
    return (
      <div className="bg-white/80 backdrop-blur-md rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="font-sans font-medium text-slate-800 text-lg flex items-center gap-2">
            <School className="w-5 h-5 text-indigo-500" />
            교사이신가요?
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            구글 계정으로 간편 가입 후, 관리자 승인을 받으면 학생들의 품앗이 점수를 부여할 수 있습니다.
          </p>
        </div>
        <button
          onClick={handleGoogleLogin}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-medium text-sm rounded-xl shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          구글 계정으로 로그인·가입
        </button>
      </div>
    );
  }

  // 2. Logged In but No Teacher Profile in DB yet
  if (!currentTeacher) {
    return (
      <div className="bg-amber-50/80 border border-amber-200/60 rounded-2xl p-6 shadow-sm">
        <div className="max-w-xl">
          <h3 className="font-sans font-semibold text-amber-900 text-lg flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-600" />
            교사 회원 신청서 작성
          </h3>
          <p className="text-sm text-amber-700/90 mt-1">
            구글 로그인이 완료되었습니다. 마지막으로 본인의 이름과 담당 학반을 선택해 신청서를 완료해주세요. (관리자 승인 대기 후 점수 입력 활성화)
          </p>
          <form onSubmit={handleRegister} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="교사 성명 (예: 홍길동)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-white border border-amber-200 focus:border-amber-500 rounded-xl px-4 py-2 text-sm text-slate-800 outline-none transition"
              required
            />
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="bg-white border border-amber-200 focus:border-amber-500 rounded-xl px-4 py-2 text-sm text-slate-700 outline-none transition cursor-pointer"
            >
              <option value="">담당 학급 선택 (없음)</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.grade}학년 {cls.classNum}반
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
            >
              가입 신청 완료
            </button>
          </form>
          <button 
            type="button" 
            onClick={() => logout()}
            className="text-xs text-amber-700 hover:underline mt-3 flex items-center gap-1 cursor-pointer"
          >
            다른 계정으로 로그인하기
          </button>
        </div>
      </div>
    );
  }

  // 3. Registered & Logged In (Approved vs Pending)
  const isAdminUser = currentUser.email?.toLowerCase() === 'skymars7swd@gmail.com';

  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-4 md:p-6 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
      <div className="flex items-start md:items-center gap-3.5">
        <div className={`p-2.5 rounded-xl flex-shrink-0 ${
          currentTeacher.isApproved 
            ? 'bg-emerald-50 text-emerald-600' 
            : 'bg-amber-50 text-amber-600'
        }`}>
          {currentTeacher.isApproved ? (
            <CheckCircle className="w-6 h-6" />
          ) : (
            <ShieldAlert className="w-6 h-6 animate-pulse" />
          )}
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-sans font-semibold text-slate-800 text-base">
              {currentTeacher.name} 선생님
            </span>
            <span className="text-slate-400 text-xs font-mono">
              ({currentTeacher.email})
            </span>
            {isAdminUser && (
              <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-md font-mono font-medium text-[10px] uppercase tracking-wider">
                관리자(Admin)
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {currentTeacher.classId ? (
              <span className="font-medium text-indigo-600">{currentTeacher.classId} 담당</span>
            ) : (
              <span>담당교실 미지정</span>
            )}
            {' · '}
            {currentTeacher.isApproved ? (
              <span className="text-emerald-600 font-semibold">정식 교사 승인 완료 (점수 부여 권한 있음)</span>
            ) : (
              <span className="text-amber-600 font-medium animate-pulse">가입 대기 중입니다. 관리자의 승인을 기다려주세요!</span>
            )}
          </p>
        </div>
      </div>
      
      <div className="flex items-center gap-2 self-end sm:self-center">
        <button
          onClick={() => logout()}
          className="flex items-center gap-1.5 px-4 py-2 border border-slate-100 hover:border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-800 font-medium text-sm rounded-xl transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          로그아웃
        </button>
      </div>
    </div>
  );
};
