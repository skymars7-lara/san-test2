export interface Teacher {
  id: string; // UID
  email: string;
  name: string;
  classId?: string; // 담당 학급 ID (선택)
  isApproved: boolean;
  createdAt: string;
}

export interface ClassInfo {
  id: string; // 예: "1-1"
  grade: number; // 1, 2, 3
  classNum: number; // 1, 2, 3...
  totalScore: number;
  scores: {
    help: number;      // 도움점수
    growth: number;    // 발전점수
    praise: number;    // 칭찬점수
    service: number;   // 봉사점수
  };
}

export interface Student {
  id: string; // 예: "1-1-05" (학년-반-번호)
  name: string;
  classId: string; // 예: "1-1"
  grade: number;
  classNum: number;
  number: number;
  help: number;
  growth: number;
  praise: number;
  service: number;
  totalScore: number;
}

export interface Comment {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: any; // Firestore Timestamp 또는 ISO string
}
