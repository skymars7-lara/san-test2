import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Student, ClassInfo, Comment } from '../types';
import { 
  Award, 
  HelpCircle, 
  TrendingUp, 
  Smile, 
  Heart, 
  Plus, 
  Minus, 
  MessageSquare, 
  Search, 
  Sparkles,
  School,
  Database,
  Calendar,
  X,
  Trash2,
  Filter,
  Download
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell
} from 'recharts';

export const Dashboard: React.FC = () => {
  const { 
    currentUser, 
    currentTeacher, 
    classes, 
    students, 
    comments, 
    updateStudentScore, 
    addComment, 
    deleteComment, 
    initializeSchoolData 
  } = useApp();

  // Filters State
  const [selectedGrade, setSelectedGrade] = useState<number | 'all'>('all');
  const [selectedClass, setSelectedClass] = useState<string | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Comment Input Modal/Drawer state
  const [commentingStudent, setCommentingStudent] = useState<Student | null>(null);
  const [commentContent, setCommentContent] = useState('');

  // Auto-approved editor check
  const isApprovedTeacher = currentTeacher?.isApproved || false;

  // 1. Calculate Grade Best Classes
  const getTopClassByGrade = (grade: number): ClassInfo | null => {
    const gradeClasses = classes.filter(c => c.grade === grade);
    if (gradeClasses.length === 0) return null;
    return gradeClasses.reduce((best, curr) => (curr.totalScore > best.totalScore ? curr : best), gradeClasses[0]);
  };

  const topGrade1 = getTopClassByGrade(1);
  const topGrade2 = getTopClassByGrade(2);
  const topGrade3 = getTopClassByGrade(3);

  // Overall Class Leaderboard
  const sortedClasses = [...classes].sort((a, b) => b.totalScore - a.totalScore);

  // 2. Filter Students
  const filteredStudents = students.filter(student => {
    const matchesGrade = selectedGrade === 'all' || student.grade === selectedGrade;
    const matchesClass = selectedClass === 'all' || student.classId === selectedClass;
    const matchesSearch = student.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          student.id.includes(searchQuery);
    return matchesGrade && matchesClass && matchesSearch;
  });

  // Available classes lists for dropdown filter
  const availableClassesInSelectedGrade = classes.filter(c => 
    selectedGrade === 'all' || c.grade === selectedGrade
  );

  // 3. Calculate chart data based on selectedGrade & selectedClass
  const getChartData = () => {
    let helpSum = 0;
    let growthSum = 0;
    let praiseSum = 0;
    let serviceSum = 0;

    if (selectedClass !== 'all') {
      const cls = classes.find(c => c.id === selectedClass);
      if (cls) {
        helpSum = cls.scores?.help || 0;
        growthSum = cls.scores?.growth || 0;
        praiseSum = cls.scores?.praise || 0;
        serviceSum = cls.scores?.service || 0;
      }
    } else {
      // Sum up classes matching selectedGrade
      const targetClasses = classes.filter(c => selectedGrade === 'all' || c.grade === selectedGrade);
      targetClasses.forEach(cls => {
        helpSum += cls.scores?.help || 0;
        growthSum += cls.scores?.growth || 0;
        praiseSum += cls.scores?.praise || 0;
        serviceSum += cls.scores?.service || 0;
      });
    }

    return [
      { name: '도움점수', score: helpSum, color: '#f59e0b' },
      { name: '발전점수', score: growthSum, color: '#10b981' },
      { name: '칭찬점수', score: praiseSum, color: '#ec4899' },
      { name: '봉사점수', score: serviceSum, color: '#6366f1' }
    ];
  };

  const chartData = getChartData();
  const currentClassLabel = selectedClass !== 'all' 
    ? `${selectedClass}반` 
    : (selectedGrade !== 'all' ? `${selectedGrade}학년 전체` : '전교 전체');

  const exportToCSV = () => {
    if (filteredStudents.length === 0) {
      alert("내보낼 학생 데이터가 없습니다.");
      return;
    }

    const headers = ["학번", "이름", "학년", "반", "번호", "도움점수", "발전점수", "칭찬점수", "봉사점수", "총점"];
    const rows = filteredStudents.map(std => [
      std.id,
      std.name,
      std.grade,
      std.classNum,
      std.number,
      std.help,
      std.growth,
      std.praise,
      std.service,
      std.totalScore
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(val => {
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      }).join(","))
    ].join("\n");

    // Excel support with UTF-8 BOM representation
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `산현중학교_품앗이_학생점수_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleScoreUpdate = async (student: Student, field: 'help' | 'growth' | 'praise' | 'service', delta: number) => {
    if (!isApprovedTeacher) {
      alert("로그인하여 승인된 교사만 점수를 부여할 수 있습니다!");
      return;
    }
    // Simple state locking: don't allow scores below 0
    if (student[field] + delta < 0) {
      alert("품앗이 점수는 0점 미만으로 낮출 수 없습니다.");
      return;
    }
    await updateStudentScore(student, field, delta);
  };

  const handleOpenCommentModal = (student: Student) => {
    if (!isApprovedTeacher) {
      alert("로그인하여 승인된 교사만 코멘트를 남길 수 있습니다.");
      return;
    }
    setCommentingStudent(student);
    setCommentContent('');
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentingStudent || !commentContent.trim()) return;
    
    try {
      await addComment(commentingStudent.id, commentingStudent.name, commentingStudent.classId, commentContent.trim());
      setCommentingStudent(null);
      setCommentContent('');
    } catch (e) {
      alert("코멘트 작성 실패");
    }
  };

  return (
    <div className="space-y-8">
      {/* 0. Missing Data Bootstrap Helper */}
      {classes.length === 0 && (
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-8 border border-indigo-500/30 shadow-lg text-center max-w-3xl mx-auto space-y-4">
          <Database className="w-12 h-12 text-indigo-400 mx-auto animate-bounce-slow" />
          <h3 className="font-sans font-bold text-xl">학반 데이터베이스가 비어 있습니다</h3>
          <p className="text-slate-300 max-w-lg mx-auto text-sm">
            산현중학교 품앗이 사이트에 가입하신 것을 환영합니다! 교사 로그인 상태에서 아래 버튼을 클릭하면 기본 학년/반(1~3학년)과 각 학급의 가상 학생 데이터가 자동으로 초기화되어 실시간 랭킹 보드를 바로 사용해볼 수 있습니다.
          </p>
          <button
            onClick={initializeSchoolData}
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 text-white font-semibold rounded-2xl shadow transition transform hover:scale-105 active:scale-95 cursor-pointer text-sm"
          >
            <Sparkles className="w-4 h-4" />
            산현중학교 학년·반·학생 데이터 생성하기 (Bulk)
          </button>
        </div>
      )}

      {classes.length > 0 && (
        <>
          {/* 1. TOP CLASSES RANKING BANNER ( bento style ) */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-600" />
              <h2 className="font-sans font-bold text-slate-800 text-xl tracking-tight">🏆 실시간 현재 우수학급 명예의 전당</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Grade 1 Best */}
              <div className="relative overflow-hidden bg-gradient-to-br from-indigo-50 to-indigo-100/50 border border-indigo-100 rounded-2xl p-5 flex items-center justify-between shadow-sm">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-mono font-bold text-indigo-500 tracking-wider">1학년 우수학급</span>
                  <h3 className="font-sans font-bold text-slate-800 text-2xl font-display">
                    {topGrade1 && topGrade1.totalScore > 0 ? `1학년 ${topGrade1.classNum}반` : '1학년 기록 대기'}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {topGrade1 && topGrade1.totalScore > 0 ? `누적 종합 점수: ${topGrade1.totalScore}점` : '활동을 시작해 보세요!'}
                  </p>
                </div>
                <div className="bg-indigo-600/10 text-indigo-600 p-3 rounded-2xl">
                  <Sparkles className="w-7 h-7" />
                </div>
              </div>

              {/* Grade 2 Best */}
              <div className="relative overflow-hidden bg-gradient-to-br from-emerald-50 to-emerald-100/50 border border-emerald-100 rounded-2xl p-5 flex items-center justify-between shadow-sm">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-mono font-bold text-emerald-600 tracking-wider">2학년 우수학급</span>
                  <h3 className="font-sans font-bold text-slate-800 text-2xl font-display">
                    {topGrade2 && topGrade2.totalScore > 0 ? `2학년 ${topGrade2.classNum}반` : '2학년 기록 대기'}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {topGrade2 && topGrade2.totalScore > 0 ? `누적 종합 점수: ${topGrade2.totalScore}점` : '활동을 시작해 보세요!'}
                  </p>
                </div>
                <div className="bg-emerald-600/10 text-emerald-600 p-3 rounded-2xl">
                  <Award className="w-7 h-7 animate-pulse" />
                </div>
              </div>

              {/* Grade 3 Best */}
              <div className="relative overflow-hidden bg-gradient-to-br from-pink-50 to-pink-100/50 border border-pink-100 rounded-2xl p-5 flex items-center justify-between shadow-sm">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-mono font-bold text-pink-600 tracking-wider">3학년 우수학급</span>
                  <h3 className="font-sans font-bold text-slate-800 text-2xl font-display">
                    {topGrade3 && topGrade3.totalScore > 0 ? `3학년 ${topGrade3.classNum}반` : '3학년 기록 대기'}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {topGrade3 && topGrade3.totalScore > 0 ? `누적 종합 점수: ${topGrade3.totalScore}점` : '활동을 시작해 보세요!'}
                  </p>
                </div>
                <div className="bg-pink-600/10 text-pink-600 p-3 rounded-2xl">
                  <Heart className="w-7 h-7" />
                </div>
              </div>
            </div>

            {/* Overall School Leaderboard Progress */}
            <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-sans font-semibold text-slate-800 text-sm flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-violet-500" />
                  산현중학교 전 학급 종합 점수 순위
                </h4>
                <span className="text-[10px] font-mono font-medium text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-full">
                  실시간 집계
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                {sortedClasses.slice(0, 8).map((cls, idx) => {
                  const maxScore = Math.max(...classes.map(c => c.totalScore), 1);
                  const parsedPercent = (cls.totalScore / maxScore) * 100;

                  return (
                    <div key={cls.id} className="p-3 bg-slate-50/60 hover:bg-slate-50 rounded-xl border border-slate-100 flex flex-col justify-between gap-2.5 transition">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`w-5 h-5 flex items-center justify-center rounded-full text-[10px] font-mono font-bold ${
                            idx === 0 ? 'bg-amber-100 text-amber-700 border border-amber-200' :
                            idx === 1 ? 'bg-slate-200 text-slate-700' :
                            idx === 2 ? 'bg-orange-100 text-orange-600' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {idx + 1}
                          </span>
                          <span className="font-sans font-bold text-slate-700 text-sm">
                            {cls.grade}학년 {cls.classNum}반
                          </span>
                        </div>
                        <span className="font-mono text-xs font-semibold text-indigo-600">{cls.totalScore}점</span>
                      </div>
                      
                      <div className="space-y-1">
                        <div className="w-full bg-slate-200/60 rounded-full h-1.5 overflow-hidden">
                          <div 
                            className="bg-indigo-600 h-1.5 rounded-full transition-all duration-750" 
                            style={{ width: `${parsedPercent}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[9px] text-slate-400 font-mono">
                          <span>도움:{cls.scores.help} · 발전:{cls.scores.growth}</span>
                          <span>칭찬:{cls.scores.praise} · 봉사:{cls.scores.service}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 1.1 Category score comparison bar chart using recharts */}
            <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-50 pb-3">
                <div className="space-y-1">
                  <h4 className="font-sans font-semibold text-slate-800 text-sm flex items-center gap-1.5">
                    <span className="p-1 px-1.5 bg-indigo-50 text-indigo-600 rounded text-xs font-bold">📊 분석</span>
                    <span>{currentClassLabel} 품앗이 분야별 점수 비교 차트</span>
                  </h4>
                  <p className="text-xs text-slate-400">
                    {selectedClass === 'all' 
                      ? '하단 학급 필터에서 특정 반을 선택하시면 해당 반의 분야별 점수 통계를 실시간으로 차트화합니다.' 
                      : `${currentClassLabel}의 각 분야별(도움, 발전, 칭찬, 봉사) 점수 현황입니다.`}
                  </p>
                </div>
                <div className="text-xs font-semibold text-slate-500 bg-slate-50 border border-slate-150 px-3 py-1.5 rounded-xl flex items-center gap-1.5 self-start sm:self-center">
                  <span>실시간 집계 대상:</span>
                  <strong className="text-slate-800 font-extrabold">{currentClassLabel}</strong>
                </div>
              </div>

              {/* Chart container */}
              <div className="h-64 sm:h-72 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#f8fafc' }}
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        border: 'none',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '11px',
                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                      }}
                      formatter={(value: any) => [`${value}점`, '종합 누계']}
                    />
                    <Bar 
                      dataKey="score" 
                      radius={[8, 8, 0, 0]}
                      maxBarSize={48}
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Legend with color boxes */}
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-slate-600 pt-1">
                {chartData.map((entry, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                    <span>{entry.name}: <strong className="text-slate-800 font-mono font-bold">{entry.score}점</strong></span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 2. REAL-TIME CLASS & STUDENT POINTS GRID */}
          <section className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-sans font-bold text-slate-800 text-xl tracking-tight flex items-center gap-2">
                  <School className="w-5 h-5 text-indigo-600" />
                  학급별 품앗이 점수 확인 및 기록판
                </h2>
                <p className="text-sm text-slate-500">
                  각 반의 버튼을 클릭하고 해당 반 학생들의 도움, 발전, 칭찬, 봉사 세부 점수를 확인하고 기록합니다.
                </p>
              </div>

              {/* Filtering Controller */}
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Grade selector */}
                <div className="flex border border-slate-150 rounded-xl overflow-hidden bg-slate-50 p-0.5 text-xs">
                  <button 
                    onClick={() => { setSelectedGrade('all'); setSelectedClass('all'); }}
                    className={`px-3 py-1.5 font-medium rounded-lg transition cursor-pointer ${selectedGrade === 'all' ? 'bg-white shadow text-indigo-600' : 'text-slate-600 hover:bg-white/40'}`}
                  >
                    전체학년
                  </button>
                  {[1, 2, 3].map(grade => (
                    <button 
                      key={grade}
                      onClick={() => { setSelectedGrade(grade); setSelectedClass('all'); }}
                      className={`px-3 py-1.5 font-medium rounded-lg transition cursor-pointer ${selectedGrade === grade ? 'bg-white shadow text-indigo-600' : 'text-slate-600 hover:bg-white/40'}`}
                    >
                      {grade}학년
                    </button>
                  ))}
                </div>

                {/* Class selector */}
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="bg-slate-50 border border-slate-150 focus:border-indigo-500 text-slate-700 rounded-xl px-3 py-1.5 text-xs outline-none cursor-pointer"
                >
                  <option value="all">전체 학급</option>
                  {availableClassesInSelectedGrade.map((cl) => (
                    <option key={cl.id} value={cl.id}>
                      {cl.grade}학년 {cl.classNum}반
                    </option>
                  ))}
                </select>

                {/* Search query input */}
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="학생명 또는 학번 검색..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8.5 pr-4 py-1.5 bg-slate-50 border border-slate-150 focus:border-indigo-500 rounded-xl text-xs outline-none text-slate-800 w-44 focus:w-56 transition-all"
                  />
                </div>

                {/* Export CSV button */}
                <button
                  onClick={exportToCSV}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-650 hover:bg-emerald-600 text-white font-medium text-xs rounded-xl shadow-sm transition active:scale-[0.98] cursor-pointer"
                  title="현재 필터링된 학생 명단 및 점수를 CSV 파일로 다운로드합니다."
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV 내보내기
                </button>
              </div>
            </div>

            {/* Students Grid List */}
            {filteredStudents.length === 0 ? (
              <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-150">
                <Filter className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">필터에 해당하는 학생 데이터를 찾을 수 없습니다.</p>
                <button
                  onClick={() => { setSelectedGrade('all'); setSelectedClass('all'); setSearchQuery(''); }}
                  className="mt-3 text-xs text-indigo-600 hover:underline font-semibold cursor-pointer"
                >
                  필터 초기화하기
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredStudents.map((std) => {
                  // Count total comments written for this student
                  const studentCommentsCount = comments.filter(c => c.studentId === std.id).length;

                  return (
                    <div 
                      key={std.id} 
                      className="bg-white hover:bg-slate-50/40 rounded-2xl border border-slate-100 p-4.5 shadow-sm transition hover:shadow-md flex flex-col justify-between gap-4"
                    >
                      {/* Top profile part */}
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-sans font-bold text-slate-800 text-base">{std.name}</span>
                            <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-600 text-[10px] font-mono rounded font-medium">
                              {std.grade}학년 {std.classNum}반 {std.number}번
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                            ID: {std.id}
                          </span>
                        </div>
                        
                        {/* Total Score Circle */}
                        <div className="flex flex-col items-center">
                          <span className="text-[9px] uppercase font-mono font-semibold tracking-wider text-slate-400">총점</span>
                          <span className="text-lg font-sans font-extrabold text-indigo-600 font-mono">{std.totalScore}</span>
                        </div>
                      </div>

                      {/* Middle metrics grid */}
                      <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100/50 text-xs">
                        {/* 1. Help Score */}
                        <div className="flex items-center justify-between p-1 bg-white rounded-lg border border-slate-100">
                          <span className="text-slate-600 flex items-center gap-1">
                            <HelpCircle className="w-3.5 h-3.5 text-amber-500" />
                            도움
                          </span>
                          <div className="flex items-center gap-1.5">
                            {isApprovedTeacher && (
                              <button 
                                onClick={() => handleScoreUpdate(std, 'help', -1)}
                                className="w-4 h-4 rounded bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 active:bg-slate-300 font-bold font-mono transition cursor-pointer"
                              >
                                <Minus className="w-2.5 h-2.5" />
                              </button>
                            )}
                            <span className="font-semibold font-mono text-slate-700 min-w-5 text-center">{std.help}</span>
                            {isApprovedTeacher && (
                              <button 
                                onClick={() => handleScoreUpdate(std, 'help', 1)}
                                className="w-4 h-4 rounded bg-amber-500 text-white flex items-center justify-center hover:bg-amber-400 active:bg-amber-600 font-bold font-mono transition cursor-pointer"
                              >
                                <Plus className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* 2. Growth Score */}
                        <div className="flex items-center justify-between p-1 bg-white rounded-lg border border-slate-100">
                          <span className="text-slate-600 flex items-center gap-1">
                            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                            발전
                          </span>
                          <div className="flex items-center gap-1.5">
                            {isApprovedTeacher && (
                              <button 
                                onClick={() => handleScoreUpdate(std, 'growth', -1)}
                                className="w-4 h-4 rounded bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 active:bg-slate-300 font-bold font-mono transition cursor-pointer"
                              >
                                <Minus className="w-2.5 h-2.5" />
                              </button>
                            )}
                            <span className="font-semibold font-mono text-slate-700 min-w-5 text-center">{std.growth}</span>
                            {isApprovedTeacher && (
                              <button 
                                onClick={() => handleScoreUpdate(std, 'growth', 1)}
                                className="w-4 h-4 rounded bg-emerald-500 text-white flex items-center justify-center hover:bg-emerald-400 active:bg-emerald-600 font-bold font-mono transition cursor-pointer"
                              >
                                <Plus className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* 3. Praise Score */}
                        <div className="flex items-center justify-between p-1 bg-white rounded-lg border border-slate-100">
                          <span className="text-slate-600 flex items-center gap-1">
                            <Smile className="w-3.5 h-3.5 text-pink-500" />
                            칭찬
                          </span>
                          <div className="flex items-center gap-1.5">
                            {isApprovedTeacher && (
                              <button 
                                onClick={() => handleScoreUpdate(std, 'praise', -1)}
                                className="w-4 h-4 rounded bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 active:bg-slate-300 font-bold font-mono transition cursor-pointer"
                              >
                                <Minus className="w-2.5 h-2.5" />
                              </button>
                            )}
                            <span className="font-semibold font-mono text-slate-700 min-w-5 text-center">{std.praise}</span>
                            {isApprovedTeacher && (
                              <button 
                                onClick={() => handleScoreUpdate(std, 'praise', 1)}
                                className="w-4 h-4 rounded bg-pink-500 text-white flex items-center justify-center hover:bg-pink-400 active:bg-pink-600 font-bold font-mono transition cursor-pointer"
                              >
                                <Plus className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* 4. Service Score */}
                        <div className="flex items-center justify-between p-1 bg-white rounded-lg border border-slate-100">
                          <span className="text-slate-600 flex items-center gap-1">
                            <Heart className="w-3.5 h-3.5 text-indigo-500" />
                            봉사
                          </span>
                          <div className="flex items-center gap-1.5">
                            {isApprovedTeacher && (
                              <button 
                                onClick={() => handleScoreUpdate(std, 'service', -1)}
                                className="w-4 h-4 rounded bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 active:bg-slate-300 font-bold font-mono transition cursor-pointer"
                              >
                                <Minus className="w-2.5 h-2.5" />
                              </button>
                            )}
                            <span className="font-semibold font-mono text-slate-700 min-w-5 text-center">{std.service}</span>
                            {isApprovedTeacher && (
                              <button 
                                onClick={() => handleScoreUpdate(std, 'service', 1)}
                                className="w-4 h-4 rounded bg-indigo-500 text-white flex items-center justify-center hover:bg-indigo-400 active:bg-indigo-600 font-bold font-mono transition cursor-pointer"
                              >
                                <Plus className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Bottom Footer Operations */}
                      <div className="flex items-center justify-between border-t border-slate-50 pt-3">
                        <div className="flex items-center gap-1 text-[11px] text-slate-400 font-sans">
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>작성된 격려 격문: <strong className="text-slate-700">{studentCommentsCount}개</strong></span>
                        </div>

                        {isApprovedTeacher && (
                          <button
                            onClick={() => handleOpenCommentModal(std)}
                            className="text-[11px] text-indigo-600 hover:text-indigo-700 font-semibold flex items-center gap-1 bg-indigo-50/50 hover:bg-indigo-50 px-2.5 py-1 rounded-lg transition cursor-pointer"
                          >
                            <Calendar className="w-3 h-3" />
                            코멘트 남기기
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 3. COMMENT FEED SECTION ( PII Isolation & Secure Lists ) */}
          <section className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-50">
              <div className="space-y-1">
                <h2 className="font-sans font-bold text-slate-800 text-lg flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-indigo-600" />
                  교사 격려 헌사(코멘트) 전체 피드
                </h2>
                <p className="text-xs text-slate-500">
                  산현중학교의 교사들이 헌신적으로 분투하는 학생들에게 보낸 응원의 한마디 한마디입니다.
                </p>
              </div>
              <span className="px-3 py-1 bg-indigo-50 border border-indigo-100 text-indigo-600 text-xs font-semibold rounded-xl">
                총 {comments.length}개의 칭찬 격문
              </span>
            </div>

            {comments.length === 0 ? (
              <p className="text-center py-12 text-slate-400 text-sm">
                아직 등록된 교사 격려 코멘트가 없습니다. 학생 카드 우측 하단 "코멘트 남기기"를 클릭해 첫 격문을 남겨보세요!
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-2">
                {comments.map((cm) => {
                  const isCommentAuthor = currentUser?.uid === cm.authorId;
                  const isSystemAdmin = currentUser?.email?.toLowerCase() === 'skymars7swd@gmail.com';

                  return (
                    <div 
                      key={cm.id} 
                      className="bg-slate-50/50 rounded-2xl p-4.5 border border-slate-100 hover:border-slate-200 transition flex flex-col justify-between gap-3 relative group"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="font-sans font-bold text-slate-800 text-indigo-600 text-xs block mb-1">
                            {cm.classId} {cm.studentName} 학생에게
                          </span>
                          <p className="text-slate-700 text-sm leading-relaxed whitespace-pre-wrap">
                            {cm.content}
                          </p>
                        </div>

                        {/* Delete button (Visible to author or System Admin) */}
                        {(isCommentAuthor || isSystemAdmin) && (
                          <button
                            onClick={() => {
                              if (confirm("이 격려 코멘트를 지우시겠습니까?")) {
                                deleteComment(cm.id);
                              }
                            }}
                            className="p-1 hover:bg-slate-200 hover:text-rose-500 text-slate-400 rounded-lg opacity-0 group-hover:opacity-100 transition cursor-pointer"
                            title="삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-sans border-t border-slate-100/60 pt-2.5">
                        <span className="font-semibold text-slate-500">
                          ✍️ {cm.authorName} 선생님
                        </span>
                        <span className="font-mono">
                          {cm.createdAt ? new Date(cm.createdAt).toLocaleDateString('ko-KR', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit'
                          }) : '작성 중...'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* 4. MODAL: Write comment */}
      {commentingStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-100 relative space-y-4">
            <button 
              onClick={() => setCommentingStudent(null)}
              className="absolute right-4 top-4 p-1 rounded-full text-slate-400 hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1 pr-6">
              <span className="text-[10px] font-mono font-bold text-indigo-600 block uppercase">교사 응원 헌사</span>
              <h3 className="font-sans font-bold text-slate-800 text-lg">
                🤝 {commentingStudent.name} 학생 격려하기
              </h3>
              <p className="text-slate-400 text-xs">
                {commentingStudent.grade}학년 {commentingStudent.classNum}반 국보급 학생에게 전할 격려와 칭찬의 고운 한 마디를 입력해주세요. 전체 피드에 실시간 공유됩니다.
              </p>
            </div>

            <form onSubmit={handleSubmitComment} className="space-y-4">
              <textarea
                rows={4}
                value={commentContent}
                onChange={(e) => setCommentContent(e.target.value)}
                placeholder="예: 오늘 자습 시간에 조용히 선행을 베풀어 반 분위기를 따뜻하게 해주었습니다. 항상 응원합니다!"
                className="w-full bg-slate-50 border border-slate-150 rounded-2xl p-4 text-sm text-slate-800 focus:border-indigo-500 focus:bg-white outline-none w-full transition"
                maxLength={400}
                required
              />
              <div className="flex justify-end text-[10px] text-slate-400 font-mono -mt-2">
                {commentContent.length} / 400자
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCommentingStudent(null)}
                  className="flex-1 py-3 text-slate-600 hover:bg-slate-100 rounded-2xl text-sm font-semibold transition cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 text-white font-semibold rounded-2xl text-sm shadow-sm transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  코멘트 등록
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
