"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Specialty = { id: string; name: string; slug: string };
type Level = { id: string; name: string; sort_order: number };
type Semester = { id: string; name: string; sort_order: number };
type Course = { id: string; name: string; description: string | null };
type Exam = { id: string; title: string; description: string | null; duration_minutes: number; question_count: number; mode: string };

const fallbackSpecialties = [
  "المختبرات الطبية", "التمريض", "الصيدلة", "القبالة",
  "طب الأسنان", "التخدير", "الأشعة", "المساعد الطبي",
];

export default function Home() {
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedSpecialty, setSelectedSpecialty] = useState<Specialty | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<Level | null>(null);
  const [selectedSemester, setSelectedSemester] = useState<Semester | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(false);
  const [dataMessage, setDataMessage] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [user, setUser] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.from("specialties").select("id,name,slug").eq("is_active", true).order("name")
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setDataMessage("تعذر تحميل التخصصات من قاعدة البيانات: " + error.message);
        else setSpecialties((data ?? []) as Specialty[]);
      });
    supabase.auth.getUser().then(({ data }) => { if (active) setUser(data.user?.email ?? null); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setUser(session?.user.email ?? null);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  async function chooseSpecialty(specialty: Specialty) {
    setSelectedSpecialty(specialty);
    setSelectedLevel(null); setSelectedSemester(null); setSelectedCourse(null);
    setLevels([]); setSemesters([]); setCourses([]); setExams([]);
    if (!supabase) { setDataMessage("إعداد الاتصال بقاعدة البيانات غير مكتمل."); return; }
    setLoading(true); setDataMessage("");
    const { data, error } = await supabase.from("academic_levels").select("id,name,sort_order")
      .eq("specialty_id", specialty.id).order("sort_order");
    setLevels((data ?? []) as Level[]);
    setDataMessage(error ? "تعذر تحميل المستويات: " + error.message : "");
    setLoading(false);
  }

  async function chooseLevel(level: Level) {
    setSelectedLevel(level); setSelectedSemester(null); setSelectedCourse(null);
    setSemesters([]); setCourses([]); setExams([]);
    if (!supabase) return;
    setLoading(true); setDataMessage("");
    const { data, error } = await supabase.from("semesters").select("id,name,sort_order")
      .eq("level_id", level.id).order("sort_order");
    setSemesters((data ?? []) as Semester[]);
    setDataMessage(error ? "تعذر تحميل الفصول: " + error.message : "");
    setLoading(false);
  }

  async function chooseSemester(semester: Semester) {
    setSelectedSemester(semester); setSelectedCourse(null); setCourses([]); setExams([]);
    if (!supabase || !selectedSpecialty) return;
    setLoading(true); setDataMessage("");
    const { data, error } = await supabase.from("courses").select("id,name,description")
      .eq("semester_id", semester.id).eq("specialty_id", selectedSpecialty.id)
      .eq("is_published", true).order("name");
    setCourses((data ?? []) as Course[]);
    setDataMessage(error ? "تعذر تحميل المقررات: " + error.message : "");
    setLoading(false);
  }

  async function chooseCourse(course: Course) {
    setSelectedCourse(course); setExams([]);
    if (!supabase) return;
    setLoading(true); setDataMessage("");
    const { data, error } = await supabase.from("exams")
      .select("id,title,description,duration_minutes,question_count,mode")
      .eq("course_id", course.id).eq("is_published", true).order("created_at", { ascending: false });
    setExams((data ?? []) as Exam[]);
    setDataMessage(error ? "تعذر تحميل الاختبارات: " + error.message : "");
    setLoading(false);
  }

  function goHome() {
    setSelectedSpecialty(null); setSelectedLevel(null); setSelectedSemester(null); setSelectedCourse(null);
    setLevels([]); setSemesters([]); setCourses([]); setExams([]); setDataMessage("");
  }

  async function signIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) { setMessage("إعدادات Supabase غير مكتملة في Vercel."); return; }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setMessage(error ? "تعذر تسجيل الدخول: " + error.message : "تم تسجيل الدخول بنجاح.");
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setMessage("تم تسجيل الخروج.");
  }

  const visibleSpecialties = specialties.length ? specialties : fallbackSpecialties.map((name, i) => ({ id: String(i), name, slug: String(i) }));

  return (
    <main className="shell">
      <header className="top">
        <div className="mark">و</div>
        <div><strong>الكلية الوطنية الجامعية للعلوم الصحية</strong><small>منصة الاختبارات الإلكترونية</small></div>
      </header>

      <section className="hero">
        <span className="eyebrow">بوابتك الأكاديمية</span>
        <h1>اختبر معرفتك،<br /><em>واصنع تميزك</em></h1>
        <p>منصة تعليمية لتنظيم الاختبارات الإلكترونية ومتابعة الأداء الأكاديمي لطلاب الكلية.</p>
        <div className="stats">
          <div><b>08</b><small>تخصصات</small></div>
          <div><b>04</b><small>مستويات لكل تخصص</small></div>
          <div><b>02</b><small>فصلان دراسيان</small></div>
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <div><span className="eyebrow">المسارات الأكاديمية</span><h2>اختر تخصصك</h2></div>
          {(selectedSpecialty || selectedLevel || selectedSemester || selectedCourse) && <button className="back-button" onClick={goHome}>العودة للتخصصات</button>}
        </div>
        <div className="breadcrumb">
          <span>التخصصات</span>{selectedSpecialty && <> ← {selectedSpecialty.name}</>}{selectedLevel && <> ← {selectedLevel.name}</>}{selectedSemester && <> ← {selectedSemester.name}</>}{selectedCourse && <> ← {selectedCourse.name}</>}
        </div>

        {!selectedSpecialty && <div className="grid">
          {visibleSpecialties.map((specialty, index) => (
            <button className="specialty" key={specialty.id} onClick={() => chooseSpecialty(specialty)}>
              <span>{String(index + 1).padStart(2, "0")}</span><b>{specialty.name}</b><small>عرض المستويات والفصول والمقررات</small>
            </button>
          ))}
        </div>}

        {selectedSpecialty && !selectedLevel && <div className="choice-grid">
          <h3>المستويات الدراسية – {selectedSpecialty.name}</h3>
          {levels.map((level) => <button className="choice-card" key={level.id} onClick={() => chooseLevel(level)}>{level.name}<small>عرض الفصلين الدراسيين</small></button>)}
          {!loading && levels.length === 0 && <p className="empty">لا توجد مستويات مسجلة لهذا التخصص حتى الآن.</p>}
        </div>}

        {selectedLevel && !selectedSemester && <div className="choice-grid">
          <h3>فصول {selectedLevel.name}</h3>
          {semesters.map((semester) => <button className="choice-card" key={semester.id} onClick={() => chooseSemester(semester)}>{semester.name}<small>عرض المقررات المنشورة</small></button>)}
          {!loading && semesters.length === 0 && <p className="empty">لا توجد فصول مسجلة لهذا المستوى.</p>}
        </div>}

        {selectedSemester && !selectedCourse && <div className="choice-grid">
          <h3>مقررات {selectedSemester.name}</h3>
          {courses.map((course) => <button className="choice-card" key={course.id} onClick={() => chooseCourse(course)}>{course.name}<small>{course.description || "اضغط لعرض الاختبارات المتاحة"}</small></button>)}
          {!loading && courses.length === 0 && <p className="empty">لا توجد مقررات منشورة في هذا الفصل حالياً. ستظهر المقررات هنا بعد إضافتها ونشرها من الإدارة.</p>}
        </div>}

        {selectedCourse && <div className="choice-grid">
          <h3>الاختبارات المتاحة في {selectedCourse.name}</h3>
          {exams.map((exam) => <article className="exam-card" key={exam.id}><b>{exam.title}</b><p>{exam.description || "اختبار إلكتروني"}</p><small>{exam.duration_minutes} دقيقة · {exam.question_count} سؤال</small><span className="coming-soon">تشغيل الاختبار قيد الإعداد</span></article>)}
          {!loading && exams.length === 0 && <p className="empty">لا توجد اختبارات منشورة لهذا المقرر حالياً.</p>}
        </div>}
        {loading && <p className="loading">جارٍ تحميل البيانات...</p>}
        {dataMessage && <p className="notice">{dataMessage}</p>}
      </section>

      <section className="login">
        <div><span className="eyebrow">بوابة المشرفين</span><h2>دخول الإدارة</h2><p>سجّل الدخول بحسابك المصرح لإدارة محتوى المنصة.</p></div>
        {user ? <div><p className="notice">تم تسجيل الدخول: {user}</p><button onClick={signOut}>تسجيل الخروج</button></div> : (
          <form onSubmit={signIn}>
            <input type="email" placeholder="البريد الإلكتروني" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input type="password" placeholder="كلمة المرور" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="submit">تسجيل الدخول</button>{message && <small>{message}</small>}
          </form>
        )}
      </section>
      <footer>إعداد وتصميم وتطوير: بسام عبدالله قادر المنصوري</footer>
    </main>
  );
}
