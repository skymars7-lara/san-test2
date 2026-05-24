import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  onSnapshot, 
  collection, 
  doc, 
  getDoc, 
  getDocs,
  setDoc, 
  updateDoc,
  deleteDoc,
  query, 
  where, 
  orderBy, 
  writeBatch,
  serverTimestamp,
  increment
} from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import { db, auth, OperationType, handleFirestoreError } from '../firebase';
import { Teacher, ClassInfo, Student, Comment } from '../types';

interface AppContextType {
  currentUser: User | null;
  currentTeacher: Teacher | null;
  allTeachers: Teacher[];
  classes: ClassInfo[];
  students: Student[];
  comments: Comment[];
  isLoading: boolean;
  isAuthLoading: boolean;
  registerTeacherProfile: (name: string, classId?: string) => Promise<void>;
  updateStudentScore: (student: Student, field: 'help' | 'growth' | 'praise' | 'service', amount: number) => Promise<void>;
  addComment: (studentId: string, studentName: string, classId: string, content: string) => Promise<void>;
  deleteComment: (commentId: string) => Promise<void>;
  approveTeacher: (teacherId: string) => Promise<void>;
  rejectOrDeleteTeacher: (teacherId: string) => Promise<void>;
  initializeSchoolData: () => Promise<void>;
  updateTeacherMyClass: (classId: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentTeacher, setCurrentTeacher] = useState<Teacher | null>(null);
  const [allTeachers, setAllTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // 1. Listen to Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      setIsAuthLoading(true);

      if (user) {
        // Fetch matching teacher profile
        const teacherDocRef = doc(db, 'teachers', user.uid);
        try {
          const docSnap = await getDoc(teacherDocRef);
          if (docSnap.exists()) {
            setCurrentTeacher(docSnap.data() as Teacher);
          } else {
            setCurrentTeacher(null);
          }
        } catch (error) {
          console.error("Error loading teacher profile:", error);
          setCurrentTeacher(null);
        }
      } else {
        setCurrentTeacher(null);
      }
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // 2. Real-time Subscription to Classes
  useEffect(() => {
    const unsub = onSnapshot(query(collection(db, 'classes'), orderBy('grade'), orderBy('classNum')), (snapshot) => {
      const classList: ClassInfo[] = [];
      snapshot.forEach((d) => {
        classList.push(d.data() as ClassInfo);
      });
      setClasses(classList);
    }, (error) => {
      console.error("Snapshot error on classes:", error);
    });

    return () => unsub();
  }, []);

  // 3. Real-time Subscription to Students
  useEffect(() => {
    const unsub = onSnapshot(query(collection(db, 'students'), orderBy('grade'), orderBy('classNum'), orderBy('number')), (snapshot) => {
      const studentList: Student[] = [];
      snapshot.forEach((d) => {
        studentList.push(d.data() as Student);
      });
      setStudents(studentList);
    }, (error) => {
      console.error("Snapshot error on students:", error);
    });

    return () => unsub();
  }, []);

  // 4. Real-time Subscription to Comments
  useEffect(() => {
    const unsub = onSnapshot(query(collection(db, 'comments'), orderBy('createdAt', 'desc')), (snapshot) => {
      const commentList: Comment[] = [];
      snapshot.forEach((d) => {
        const data = d.data();
        commentList.push({
          ...(data as Comment),
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt
        });
      });
      setComments(commentList);
      setIsLoading(false);
    }, (error) => {
      console.error("Snapshot error on comments:", error);
      setIsLoading(false);
    });

    return () => unsub();
  }, []);

  // 5. Subscription to all Teachers (Only for logged-in users, especially for the Admin check)
  useEffect(() => {
    if (!currentUser) {
      setAllTeachers([]);
      return;
    }

    const unsub = onSnapshot(query(collection(db, 'teachers'), orderBy('createdAt', 'desc')), (snapshot) => {
      const list: Teacher[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as Teacher);
      });
      setAllTeachers(list);
    }, (error) => {
      console.error("Snapshot error on teachers:", error);
    });

    return () => unsub();
  }, [currentUser]);

  // 6. Register/Update Teacher profile (During SignUp)
  const registerTeacherProfile = async (name: string, classId?: string) => {
    if (!currentUser) return;
    const uid = currentUser.uid;
    const email = currentUser.email || '';
    
    // skymars7swd@gmail.com is auto-approved system admin
    const isAdminUser = email.toLowerCase() === 'skymars7swd@gmail.com';
    
    const newTeacher: Teacher = {
      id: uid,
      email: email,
      name: name,
      isApproved: isAdminUser, // Admin auto-approved
      createdAt: new Date().toISOString(),
      ...(classId ? { classId } : {})
    };

    const path = `teachers/${uid}`;
    try {
      await setDoc(doc(db, 'teachers', uid), newTeacher);
      setCurrentTeacher(newTeacher);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  // Update Teacher's active class allocation
  const updateTeacherMyClass = async (classId: string) => {
    if (!currentUser || !currentTeacher) return;
    const path = `teachers/${currentUser.uid}`;
    try {
      await updateDoc(doc(db, 'teachers', currentUser.uid), { classId });
      setCurrentTeacher({
        ...currentTeacher,
        classId
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // 7. Update Student Score (Atomically updating Student's score and Class's aggregate score via Batch)
  const updateStudentScore = async (
    student: Student, 
    field: 'help' | 'growth' | 'praise' | 'service', 
    amount: number
  ) => {
    if (!currentUser || !currentTeacher || !currentTeacher.isApproved) {
      alert("로그인하여 승인된 교사만 점수를 부여할 수 있습니다.");
      return;
    }

    const batch = writeBatch(db);
    
    // A. Student Reference and updates
    const studentRef = doc(db, 'students', student.id);
    const updatedStudentFields = {
      [field]: increment(amount),
      totalScore: increment(amount)
    };
    batch.update(studentRef, updatedStudentFields);

    // B. Class Reference and updates
    const classRef = doc(db, 'classes', student.classId);
    const updatedClassFields = {
      totalScore: increment(amount),
      [`scores.${field}`]: increment(amount)
    };
    batch.update(classRef, updatedClassFields);

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `students/${student.id} + classes/${student.classId}`);
    }
  };

  // 8. Add a comment for a student
  const addComment = async (studentId: string, studentName: string, classId: string, content: string) => {
    if (!currentUser || !currentTeacher || !currentTeacher.isApproved) {
      alert("로그인하여 승인된 교사만 코멘트를 작성할 수 있습니다.");
      return;
    }

    const commentId = `${Date.now()}_${currentUser.uid}`;
    const commentData: Comment = {
      id: commentId,
      studentId,
      studentName,
      classId,
      authorId: currentUser.uid,
      authorName: currentTeacher.name,
      content,
      createdAt: serverTimestamp() // Firestore Server Timestamp for integrity
    };

    const path = `comments/${commentId}`;
    try {
      await setDoc(doc(db, 'comments', commentId), commentData);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  // 9. Delete comment (Only author or admin)
  const deleteComment = async (commentId: string) => {
    const isAuthor = comments.find(c => c.id === commentId)?.authorId === currentUser?.uid;
    const isAdminUser = currentUser?.email?.toLowerCase() === 'skymars7swd@gmail.com';

    if (!isAuthor && !isAdminUser) {
      alert("자신이 작성한 코멘트만 삭제할 수 있습니다.");
      return;
    }

    const path = `comments/${commentId}`;
    try {
      await deleteDoc(doc(db, 'comments', commentId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  // 10. Approve Teacher (Admin Only)
  const approveTeacher = async (teacherId: string) => {
    const isAdminUser = currentUser?.email?.toLowerCase() === 'skymars7swd@gmail.com';
    if (!isAdminUser) {
      alert("교사 승인은 관리자만 가능합니다.");
      return;
    }

    const path = `teachers/${teacherId}`;
    try {
      await updateDoc(doc(db, 'teachers', teacherId), { isApproved: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // 11. Reject or Delete Teacher (Admin Only)
  const rejectOrDeleteTeacher = async (teacherId: string) => {
    const isAdminUser = currentUser?.email?.toLowerCase() === 'skymars7swd@gmail.com';
    if (!isAdminUser) {
      alert("관리자만 실행할 수 있습니다.");
      return;
    }

    const path = `teachers/${teacherId}`;
    try {
      await deleteDoc(doc(db, 'teachers', teacherId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  // 12. Initialize default School Data (1st, 2nd, 3rd grades, class 1 to 3, and sample students)
  const initializeSchoolData = async () => {
    const batch = writeBatch(db);

    // Default classes to create: Grades 1, 2, 3 with classes 1, 2, 3
    const defaultClasses: ClassInfo[] = [];
    const defaultStudents: Student[] = [];

    const koreanNames = [
      '김민지', '이서준', '박지우', '최예준', '정하은', 
      '강도윤', '조수아', '윤시우', '장채원', '임주원',
      '한재현', '오지현', '서건우', '신유진', '권태현'
    ];

    for (let grade = 1; grade <= 3; grade++) {
      for (let classNum = 1; classNum <= 3; classNum++) {
        const classId = `${grade}-${classNum}`;
        defaultClasses.push({
          id: classId,
          grade,
          classNum,
          totalScore: 0,
          scores: { help: 0, growth: 0, praise: 0, service: 0 }
        });

        // 5 random students per class
        for (let num = 1; num <= 5; num++) {
          const studentId = `${classId}-${String(num).padStart(2, '0')}`;
          const nameIdx = (grade * 10 + classNum * 5 + num) % koreanNames.length;
          const studentName = `${koreanNames[nameIdx]}${grade}${classNum}${num}`; // Unique enough
          
          defaultStudents.push({
            id: studentId,
            name: studentName,
            classId,
            grade,
            classNum,
            number: num,
            help: 0,
            growth: 0,
            praise: 0,
            service: 0,
            totalScore: 0
          });
        }
      }
    }

    // Set classes documents in batch
    defaultClasses.forEach((cls) => {
      const ref = doc(db, 'classes', cls.id);
      batch.set(ref, cls);
    });

    // Set students documents in batch
    defaultStudents.forEach((std) => {
      const ref = doc(db, 'students', std.id);
      batch.set(ref, std);
    });

    try {
      await batch.commit();
      alert("산현중학교의 기본 1~3학년 (각 1~3반) 및 학생 데이터(45명)가 성공적으로 초기설정되었습니다!");
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'Bulk Class & Student Initializer');
    }
  };

  return (
    <AppContext.Provider value={{
      currentUser,
      currentTeacher,
      allTeachers,
      classes,
      students,
      comments,
      isLoading,
      isAuthLoading,
      registerTeacherProfile,
      updateStudentScore,
      addComment,
      deleteComment,
      approveTeacher,
      rejectOrDeleteTeacher,
      initializeSchoolData,
      updateTeacherMyClass
    }}>
      {children}
    </AppContext.Provider>
  );
};
