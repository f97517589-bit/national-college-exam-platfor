"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Specialty = { id: string; name: string; slug: string };
type Level = { id: string; name: string; sort_order: number };
type Semester = { id: string; name: string; sort_order: number };
type Course = { id: string; name: string; description: string | null };
type Exam = { id: string; course_id: string; title: string; description: string | null; duration_minutes: number; question_count: number; mode: string };
type QuizQuestion = { id: string; question_text: string; options: { id?: string; text: string; is_correct?: boolean }[]; explanation: string | null };

const fallbackSpecialties = ["المختبرات الطبية","التمريض","الصيدلة","القبالة","طب الأسنان","التخدير","الأشعة","المساعد الطبي"];
const banks = [
  { icon:"🩺", title:"بنك التخصصات المخبرية الشامل", en:"Comprehensive Medical Lab Specialties Bank", detail:"دم • بكتيريا • كيمياء • طفيليات • سوائل • إدارة", count:419, tag:"6 تخصصات", action:"lab-bank" },
  { icon:"📜", title:"نماذج مزاولة المهنة للمختبرات — دبلوم", en:"Medical Lab Licensure Exam Models (Diploma)", detail:"15 نموذجاً مرتّبة من الأحدث (2026) للأقدم (2021)", count:769, tag:"15 نموذجاً", action:"lab-diploma" },
  { icon:"🎓", title:"نماذج مزاولة المهنة للمختبرات — بكالوريوس", en:"Medical Lab Licensure Exam Models (Bachelor’s)", detail:"17 نموذجاً مرتّبة من الأحدث (2026) للأقدم (2019)", count:856, tag:"17 نموذجاً", action:"lab-bachelor" },
  { icon:"🩺", title:"نماذج مزاولة المهنة — مساعد طبيب", en:"Physician Assistant Licensure Exam Models", detail:"12 نموذجاً مرتّبة من الأحدث (2026) للأقدم (2020)", count:687, tag:"12 نموذجاً", action:"assistant" },
];
const courseStats = [
  { label:"أسئلة المواد", value:"1,634", icon:"📚" },
  { label:"مزاولة المهنة والتخصصات", value:"2,731", icon:"🧪" },
  { label:"الإجمالي الكلي", value:"4,365", icon:"📊" },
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
  const [dark, setDark] = useState(false);
  const [modal, setModal] = useState("");
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [dailyGoal, setDailyGoal] = useState(40);
  const [todayDone, setTodayDone] = useState(1);
  const [streak, setStreak] = useState(1);
  const [examDate, setExamDate] = useState("");
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [installVisible, setInstallVisible] = useState(false);
  const [notice, setNotice] = useState("");
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<string,string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("nc-theme");
    setDark(savedTheme === "dark");
    const savedProgress = localStorage.getItem("nc-progress");
    if (savedProgress) setProgress(JSON.parse(savedProgress));
    const savedGoal = localStorage.getItem("nc-goal");
    if (savedGoal) setDailyGoal(Number(savedGoal));
    const savedDone = localStorage.getItem("nc-today");
    if (savedDone) setTodayDone(Number(savedDone));
    const savedStreak = localStorage.getItem("nc-streak");
    if (savedStreak) setStreak(Number(savedStreak));
    const savedExam = localStorage.getItem("nc-exam-date");
    if (savedExam) setExamDate(savedExam);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    const onInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event);
      setInstallVisible(true);
    };
    window.addEventListener("beforeinstallprompt", onInstall);
    return () => window.removeEventListener("beforeinstallprompt", onInstall);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.from("specialties").select("id,name,slug").eq("is_active", true).order("name")
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setDataMessage("تعذر تحميل التخصصات: " + error.message);
        else setSpecialties((data ?? []) as Specialty[]);
      });
    supabase.auth.getUser().then(({ data }) => { if (active) setUser(data.user?.email ?? null); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setUser(session?.user.email ?? null);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  const mastered = useMemo(() => Object.values(progress).reduce((a, b) => a + b, 0), [progress]);
  const visibleSpecialties = specialties.length ? specialties : fallbackSpecialties.map((name, i) => ({ id: String(i), name, slug: String(i) }));
  const dailyPercent = Math.min(100, Math.round(todayDone / Math.max(dailyGoal, 1) * 100));

  function setTheme(next: boolean) {
    setDark(next);
    localStorage.setItem("nc-theme", next ? "dark" : "light");
  }
  function updateProgress(key: string, amount: number) {
    const next = { ...progress, [key]: Math.max(0, amount) };
    setProgress(next);
    localStorage.setItem("nc-progress", JSON.stringify(next));
  }
  function goHome() {
    setSelectedSpecialty(null); setSelectedLevel(null); setSelectedSemester(null); setSelectedCourse(null);
    setLevels([]); setSemesters([]); setCourses([]); setExams([]); setDataMessage("");
  }
  async function chooseSpecialty(specialty: Specialty) {
    setSelectedSpecialty(specialty); setSelectedLevel(null); setSelectedSemester(null); setSelectedCourse(null);
    setLevels([]); setSemesters([]); setCourses([]); setExams([]);
    if (!supabase || !specialty.id.match(/^[0-9a-f-]{36}$/i)) { setDataMessage("اربط التخصص ببياناته في قاعدة البيانات لعرض مستوياته."); return; }
    setLoading(true); setDataMessage("");
    const { data, error } = await supabase.from("academic_levels").select("id,name,sort_order").eq("specialty_id", specialty.id).order("sort_order");
    setLevels((data ?? []) as Level[]); setDataMessage(error ? "تعذر تحميل المستويات: " + error.message : ""); setLoading(false);
  }
  async function chooseLevel(level: Level) {
    setSelectedLevel(level); setSelectedSemester(null); setSelectedCourse(null); setSemesters([]); setCourses([]); setExams([]);
    if (!supabase) return;
    setLoading(true); setDataMessage("");
    const { data, error } = await supabase.from("semesters").select("id,name,sort_order").eq("level_id", level.id).order("sort_order");
    setSemesters((data ?? []) as Semester[]); setDataMessage(error ? "تعذر تحميل الفصول: " + error.message : ""); setLoading(false);
  }
  async function chooseSemester(semester: Semester) {
    setSelectedSemester(semester); setSelectedCourse(null); setCourses([]); setExams([]);
    if (!supabase || !selectedSpecialty) return;
    setLoading(true); setDataMessage("");
    const { data, error } = await supabase.from("courses").select("id,name,description").eq("semester_id", semester.id).eq("specialty_id", selectedSpecialty.id).eq("is_published", true).order("name");
    setCourses((data ?? []) as Course[]); setDataMessage(error ? "تعذر تحميل المقررات: " + error.message : ""); setLoading(false);
  }
  async function chooseCourse(course: Course) {
    setSelectedCourse(course); setExams([]);
    if (!supabase) return;
    setLoading(true); setDataMessage("");
    const { data, error } = await supabase.from("exams").select("id,title,description,duration_minutes,question_count,mode").eq("course_id", course.id).eq("is_published", true).order("created_at", { ascending: false });
    setExams((data ?? []) as Exam[]); setDataMessage(error ? "تعذر تحميل الاختبارات: " + error.message : ""); setLoading(false);
  }
  async function startDemoExam() {
    if (!supabase) { setNotice("تعذر الاتصال بقاعدة البيانات."); return; }
    setQuizLoading(true); setQuizAnswers({}); setQuizSubmitted(false);
    const { data: exam, error: examError } = await supabase.from("exams").select("id,course_id,title,description,duration_minutes,question_count,mode").eq("id","35910a22-d7d5-4aea-b3ce-18a4ea80f3a3").single();
    if (examError || !exam) { setNotice("تعذر تحميل الاختبار التجريبي: " + (examError?.message || "غير موجود")); setQuizLoading(false); return; }
    const { data: questions, error } = await supabase.from("questions").select("id,question_text,options,explanation").eq("course_id",exam.course_id).eq("is_published",true).order("created_at");
    if (error) { setNotice("تعذر تحميل الأسئلة: " + error.message); setQuizLoading(false); return; }
    setActiveExam(exam as Exam); setQuizQuestions((questions || []) as QuizQuestion[]); setQuizLoading(false);
  }
  function finishDemoExam() {
    setQuizSubmitted(true);
    const correct = quizQuestions.filter(q => q.options.some(o => o.id === quizAnswers[q.id] && o.is_correct)).length;
    updateProgress("lab-bank", (progress["lab-bank"] || 0) + correct);
    setTodayDone(v => { const next=v+quizQuestions.length; localStorage.setItem("nc-today",String(next)); return next; });
  }
  async function signIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) { setMessage("إعدادات Supabase غير مكتملة."); return; }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setMessage(error ? "تعذر تسجيل الدخول: " + error.message : "تم تسجيل الدخول بنجاح.");
  }
  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut(); setMessage("تم تسجيل الخروج.");
  }
  async function installApp() {
    if (!installPrompt) { setNotice("للتثبيت: افتح قائمة المتصفح ثم اختر «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق»."); return; }
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null); setInstallVisible(false);
  }

  return (
    <main className={dark ? "app-shell dark" : "app-shell"}>
      <header className="site-header">
        <a className="brand" href="#" onClick={(e) => { e.preventDefault(); goHome(); }}>
          <span className="brand-mark">🩺</span>
          <span><b>الملتقى الطلابي</b><small>الكلية الوطنية الجامعية للعلوم الصحية</small></span>
        </a>
        <nav className="main-nav">
          <button onClick={() => setModal("dictionary")}>📚 القاموس الطبي</button>
          <button onClick={() => setModal("attempts")}>📊 سجل المحاولات</button>
          <button onClick={() => setModal("symbols")}>💡 دليل الرموز</button>
          <button onClick={() => setModal("new")}>✨ الجديد</button>
          <button onClick={() => setTheme(!dark)}>{dark ? "☀️ نهاري" : "🌙 ليلي"}</button>
        </nav>
      </header>

      <section className="welcome-banner">
        <div className="welcome-copy">
          <span className="kicker">بوابة الاختبارات التفاعلية الموحّدة</span>
          <h1>🩺 دفعة المختبرات الطبية — بكالوريوس</h1>
          <p>تصحيح فوري • ترجمة ونبذ تعريفية • مراجعة منظمة • تعمل دون إنترنت بعد تحديث وتنزيل المواد</p>
          <div className="welcome-actions">
            <button className="primary-btn" onClick={() => document.getElementById("banks")?.scrollIntoView({behavior:"smooth"})}>ابدأ المراجعة ←</button>
            <button className="outline-btn" onClick={installApp}>📲 تثبيت كتطبيق</button>
          </div>
        </div>
        <div className="welcome-emblem">✚</div>
      </section>

      {installVisible && <div className="install-strip"><span>📲 تثبيت البوابة كتطبيق (للجوال والكمبيوتر) — يعمل دون إنترنت ووصول سريع من الشاشة الرئيسية</span><button onClick={installApp}>تثبيت ⬇</button><button className="plain-icon" onClick={() => setInstallVisible(false)}>✕</button></div>}

      <section className="intro-card">
        <h2>أهلاً وسهلاً بكم في البوابة الموحدة لبنوك الأسئلة 🩺✨</h2>
        <p>يسعدنا في قسم الأنشطة بالملتقى الطلابي ـ الكلية الوطنية ـ واللجنة العلمية تقديم هذه البوابة الإلكترونية لطلاب قسم المختبرات بكالوريوس؛ لتسهيل المراجعة، وتثبيت المعلومات، والاستعداد الأمثل للامتحانات.</p>
        <b>✍️ إعداد وتطوير وتنسيق: د/ بسام قادر</b>
      </section>

      <section className="motivation-row">
        <div className="motivation"><span>🌤️</span><div><b>استمر يا بطل!</b><p>نصف ساعة بتركيز الآن تختصر عليك ساعات من المراجعة 📚</p></div></div>
        <div className="quick-badges"><span>🩺 طالب مجتهد (المستوى 1)</span><span>🔥 سلسلة {streak} يوم</span><button onClick={() => setModal("plan")}>⚙️ خطة الامتحانات</button></div>
      </section>

      <section className="dashboard-grid">
        <article className="dashboard-card goal-card">
          <div className="card-heading"><span>🎯 الهدف اليومي</span><b>{todayDone} / {dailyGoal}</b></div>
          <div className="progress-track"><i style={{width: dailyPercent + "%"}} /></div>
          <p>متبقي {Math.max(0,dailyGoal-todayDone)} سؤالاً لإكمال هدف اليوم 💪</p>
          <button className="soft-btn" onClick={() => setModal("goal")}>تعديل الهدف اليومي</button>
        </article>
        <article className="dashboard-card">
          <div className="card-heading"><span>📅 أقرب امتحان</span><b>{examDate ? new Date(examDate + "T00:00:00").toLocaleDateString("ar") : "تحديد موعد"}</b></div>
          <p>{examDate ? "موعد الامتحان المسجل" : "اضغط لإضافة مواعيد امتحاناتك"}</p>
          <button className="soft-btn" onClick={() => setModal("plan")}>إضافة موعد</button>
        </article>
        <article className="dashboard-card rank-card">
          <div className="card-heading"><span>🏆 رتبتك العلمية</span><b>🔬 باحث مخبري</b></div>
          <p>متبقي {Math.max(0,50-mastered)} سؤالاً متقناً للرتبة التالية</p>
          <div className="progress-track"><i style={{width: Math.min(100,mastered/50*100) + "%"}} /></div>
        </article>
      </section>

      <section className="stats-grid">
        {courseStats.map((stat) => <article className="stat-card" key={stat.label}><span>{stat.icon}</span><b>{stat.value}</b><small>{stat.label}</small></article>)}
      </section>

      <section className="section-block" id="banks">
        <div className="section-title"><div><span className="kicker">بنوك الأسئلة التفاعلية</span><h2>🏛️ نماذج وبنوك الاختبارات</h2></div><span className="section-note">اختيار من متعدد • تصحيح فوري</span></div>
        <div className="bank-grid">
          {banks.map((bank) => {
            const done = progress[bank.action] || 0;
            return <article className="bank-card" key={bank.action}>
              <div className="bank-icon">{bank.icon}</div>
              <div className="bank-content"><h3>{bank.title}</h3><small className="english">{bank.en}</small><p>{bank.detail} {bank.action === "lab-bank" ? "• 419 سؤالاً" : ""}</p>
                <div className="bank-meta"><b>{bank.count.toLocaleString("en-US")} سؤالاً</b><span>{bank.tag}</span><span>اختيار من متعدد</span></div>
                <div className="mastery"><span>🏆 نسبة الإتقان: أتقنت {done} من {bank.count}</span><b>{Math.round(done/bank.count*100)}%</b></div>
                <div className="progress-track"><i style={{width: Math.min(100,done/bank.count*100) + "%"}} /></div>
                <button className="bank-open" onClick={() => { setModal(bank.action); }}>افتح {bank.title} <span>ابدأ الآن ⬅</span></button>
              </div>
            </article>;
          })}
        </div>
        <div className="demo-launch-card"><div><b>🧪 جرّب الاختبار الآن</b><p>اختبار تجريبي قصير من 5 أسئلة مع تصحيح فوري وشرح الإجابات.</p></div><button className="primary-btn" disabled={quizLoading} onClick={startDemoExam}>{quizLoading ? "جارٍ التحميل..." : "ابدأ الاختبار التجريبي ←"}</button></div>
      </section>

      <section className="section-block">
        <div className="section-title"><div><span className="kicker">المسار الأكاديمي</span><h2>🎓 بكالوريوس المختبرات الطبية</h2></div><span className="section-note">مواد المستوى والترم</span></div>
        <div className="semester-card">
          <div className="semester-icon">🎓</div><div className="semester-main"><span className="kicker">Level 1 — 2nd Semester (Bachelor of Medical Labs)</span><h3>المستوى الأول — الترم الثاني</h3><p>📚 9 مواد جامعية (النظري + العملي + مشاركة الزملاء) • 1,634 سؤالاً</p>
            <div className="bank-meta"><b>9 مواد</b><span>1,634 سؤالاً</span><span>🧪 العملي داخل الدم</span></div>
            <div className="mastery"><span>🏆 إتقان الترم الثاني: أتقنت {progress["level1-sem2"] || 0} من 1634</span><b>{Math.round((progress["level1-sem2"] || 0)/1634*100)}%</b></div>
            <div className="progress-track"><i style={{width: Math.min(100,(progress["level1-sem2"] || 0)/1634*100) + "%"}} /></div>
            <button className="bank-open" onClick={() => setModal("semester1")}>افتح مواد المستوى الأول — الترم الثاني <span>افتح المجلد ⬅</span></button>
          </div>
        </div>
        <div className="coming-card"><span>🩺</span><div><b>المستوى الثاني — بكالوريوس المختبرات</b><p>جاري تجهيز بنوك المواد</p></div><span className="soon">قريباً ⏳</span></div>
      </section>

      <section className="section-block academic-browser">
        <div className="section-title"><div><span className="kicker">قاعدة بيانات الكلية</span><h2>تصفح بقية التخصصات والمقررات</h2></div><span className="section-note">متصل بقاعدة البيانات</span></div>
        <div className="breadcrumb"><span>التخصصات</span>{selectedSpecialty && <> ← {selectedSpecialty.name}</>}{selectedLevel && <> ← {selectedLevel.name}</>}{selectedSemester && <> ← {selectedSemester.name}</>}{selectedCourse && <> ← {selectedCourse.name}</>}</div>
        {!selectedSpecialty && <div className="specialty-grid">{visibleSpecialties.map((specialty,index) => <button className="specialty-tile" key={specialty.id} onClick={() => chooseSpecialty(specialty)}><span>{String(index+1).padStart(2,"0")}</span><b>{specialty.name}</b><small>عرض المستويات والمقررات</small></button>)}</div>}
        {selectedSpecialty && !selectedLevel && <div className="choice-grid"><h3>المستويات الدراسية — {selectedSpecialty.name}</h3>{levels.map(level => <button className="choice-tile" key={level.id} onClick={() => chooseLevel(level)}>{level.name}</button>)}</div>}
        {selectedLevel && !selectedSemester && <div className="choice-grid"><h3>فصول {selectedLevel.name}</h3>{semesters.map(semester => <button className="choice-tile" key={semester.id} onClick={() => chooseSemester(semester)}>{semester.name}</button>)}</div>}
        {selectedSemester && !selectedCourse && <div className="choice-grid"><h3>مقررات {selectedSemester.name}</h3>{courses.map(course => <button className="choice-tile" key={course.id} onClick={() => chooseCourse(course)}>{course.name}</button>)}</div>}
        {selectedCourse && <div className="choice-grid"><h3>اختبارات {selectedCourse.name}</h3>{exams.map(exam => <article className="exam-row" key={exam.id}><b>{exam.title}</b><span>{exam.duration_minutes} دقيقة • {exam.question_count} سؤال</span><small>تشغيل الاختبار التفاعلي قيد التطوير</small></article>)}</div>}
        {loading && <p className="inline-notice">جارٍ تحميل البيانات...</p>}{dataMessage && <p className="inline-notice">{dataMessage}</p>}
        {(selectedSpecialty || selectedLevel || selectedSemester || selectedCourse) && <button className="soft-btn" onClick={goHome}>العودة للتخصصات</button>}
      </section>

      <section className="section-block">
        <button className="report-button" onClick={() => setModal("report")}>🚩 تبليغ عن خطأ أو ملاحظة لتطوير التطبيق</button>
        <p className="offline-note">✅ بعد إضافة الملفات وتنزيلها، يمكن تجهيز المواد للعمل دون إنترنت على هذا الجهاز.</p>
      </section>

      <section className="admin-panel">
        <div><span className="kicker">بوابة المشرفين</span><h2>دخول الإدارة</h2><p>إدارة التخصصات والمقررات والاختبارات بعد تسجيل الدخول.</p></div>
        {user ? <div><p className="inline-notice">تم تسجيل الدخول: {user}</p><button className="soft-btn" onClick={signOut}>تسجيل الخروج</button></div> : <form onSubmit={signIn}><input type="email" placeholder="البريد الإلكتروني" value={email} onChange={e=>setEmail(e.target.value)} required/><input type="password" placeholder="كلمة المرور" value={password} onChange={e=>setPassword(e.target.value)} required/><button className="primary-btn" type="submit">تسجيل الدخول</button>{message && <small>{message}</small>}</form>}
      </section>

      <footer className="site-footer"><b>الملتقى الطلابي واللجنة العلمية — الكلية الوطنية الجامعية للعلوم الصحية</b><span>إعداد وتصميم وتطوير: بسام عبدالله قادر المنصوري</span><small>منصة تعليمية للمراجعة والاستعداد للاختبارات</small></footer>

      {activeExam && <div className="modal-backdrop"><div className="modal-card quiz-modal"><button className="modal-close" onClick={() => {setActiveExam(null);setQuizSubmitted(false);}}>✕</button><span className="kicker">اختبار تدريبي تجريبي</span><h2>{activeExam.title}</h2><p className="quiz-subtitle">{activeExam.description} • {activeExam.duration_minutes} دقائق</p>
        {quizQuestions.map((q,i)=><article className="quiz-question" key={q.id}><b>{i+1}. {q.question_text}</b><div className="quiz-options">{q.options.map((option,j)=><label className={quizSubmitted ? (option.is_correct ? "correct-option" : quizAnswers[q.id]===option.id ? "wrong-option" : "") : ""} key={option.id || j}><input type="radio" name={q.id} disabled={quizSubmitted} checked={quizAnswers[q.id]===option.id} onChange={()=>setQuizAnswers(a=>({...a,[q.id]:option.id || String(j)}))}/>{option.text}</label>)}</div>{quizSubmitted && <p className="quiz-explanation">💡 {q.explanation}</p>}</article>)}
        {!quizSubmitted ? <button className="primary-btn" disabled={Object.keys(quizAnswers).length!==quizQuestions.length} onClick={finishDemoExam}>إنهاء الاختبار وتصحيح الإجابات</button> : <div className="quiz-result"><b>نتيجتك: {quizQuestions.filter(q=>q.options.some(o=>o.id===quizAnswers[q.id] && o.is_correct)).length} من {quizQuestions.length}</b><p>تم تصحيح إجاباتك وعرض التوضيحات.</p><button className="primary-btn" onClick={()=>{setActiveExam(null);setQuizSubmitted(false);}}>إغلاق</button></div>}
      </div></div>}
      {modal && <div className="modal-backdrop" onClick={() => setModal("")}><div className="modal-card" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setModal("")}>✕</button>{renderModal(modal, dailyGoal, setDailyGoal, setTodayDone, examDate, setExamDate, updateProgress, notice, setNotice, setModal)}</div></div>}
    </main>
  );
}

function renderModal(id: string, dailyGoal: number, setDailyGoal: (n:number)=>void, setTodayDone: (n:number)=>void, examDate: string, setExamDate: (s:string)=>void, updateProgress: (key:string,n:number)=>void, notice: string, setNotice: (s:string)=>void, setModal: (s:string)=>void) {
  const titles: Record<string,string> = {
    "dictionary":"📚 القاموس الطبي","attempts":"📊 سجل المحاولات","symbols":"💡 دليل الرموز","new":"✨ الجديد","plan":"⚙️ خطة الامتحانات","goal":"🎯 الهدف اليومي",
    "lab-bank":"🩺 بنك التخصصات المخبرية الشامل","lab-diploma":"📜 نماذج مزاولة المهنة — دبلوم","lab-bachelor":"🎓 نماذج مزاولة المهنة — بكالوريوس","assistant":"🩺 نماذج مزاولة المهنة — مساعد طبيب","semester1":"🎓 المستوى الأول — الترم الثاني","report":"🚩 تبليغ عن خطأ أو ملاحظة"
  };
  const [title] = [titles[id] || "تفاصيل"];
  return <><span className="kicker">بوابة الاختبارات التفاعلية</span><h2>{title}</h2>
    {id === "goal" && <div className="modal-form"><label>عدد الأسئلة المستهدف يومياً</label><input type="number" min="1" max="500" defaultValue={dailyGoal} id="goal-value"/><button className="primary-btn" onClick={() => { const el=document.getElementById("goal-value") as HTMLInputElement; const n=Math.max(1,Number(el.value)||40); setDailyGoal(n); localStorage.setItem("nc-goal",String(n)); setModal(""); }}>حفظ الهدف</button></div>}
    {id === "plan" && <div className="modal-form"><label>موعد أقرب امتحان</label><input type="date" value={examDate} onChange={e=>setExamDate(e.target.value)}/><button className="primary-btn" onClick={()=>{localStorage.setItem("nc-exam-date",examDate);setModal("");}}>حفظ الموعد</button></div>}
    {["lab-bank","lab-diploma","lab-bachelor","assistant","semester1"].includes(id) && <div className="modal-info"><p>تم تجهيز واجهة هذا البنك ضمن البوابة. لإظهار الأسئلة الفعلية والتصحيح الفوري، يجب استيراد ملفات الأسئلة الخاصة بهذا البنك إلى قاعدة البيانات.</p><p className="muted">الأعداد الظاهرة في الصفحة هي أعداد النماذج المذكورة في بيانات الموقع المرجعي، وليست دليلاً على أن كل الأسئلة قد تم استيرادها بعد.</p><button className="primary-btn" onClick={()=>setModal("")}>حسناً</button></div>}
    {id === "attempts" && <div className="modal-info"><p>عدد الأسئلة التي سجلت إتقانها على هذا الجهاز: <b>{Object.values(JSON.parse(localStorage.getItem("nc-progress") || "{}") as Record<string, number>).reduce<number>((a, b) => a + (Number(b) || 0), 0)}</b></p><p className="muted">سجل المحاولات التفصيلي وربطه بحساب الطالب سيُفعّل عند استكمال نظام الاختبارات.</p></div>}
    {id === "dictionary" && <div className="modal-info"><p>القاموس الطبي — مساحة مخصصة للمصطلحات الطبية وترجمتها ونبذة تعريفية.</p><p className="muted">سيتم ربط القاموس بمحتواه عند إضافة ملف المصطلحات.</p></div>}
    {id === "symbols" && <div className="modal-info"><p>دليل الرموز والاختصارات المخبرية والطبية.</p><p className="muted">يمكن إضافة قائمة الرموز من لوحة الإدارة لاحقاً.</p></div>}
    {id === "new" && <div className="modal-info"><p>تم اعتماد الواجهة الموحدة الجديدة وإضافة مؤشرات التقدم والهدف اليومي ودعم تثبيت التطبيق.</p></div>}
    {id === "report" && <div className="modal-info"><p>يمكنك كتابة الملاحظة هنا ليتم تجهيزها للإرسال بعد ربط خدمة البلاغات.</p><textarea placeholder="اكتب الخطأ أو الملاحظة..." rows={4}/><button className="primary-btn" onClick={()=>{setNotice("ميزة إرسال البلاغات تحتاج ربطاً بخدمة استقبال الملاحظات.");setModal("");}}>حفظ الملاحظة</button></div>}
    {notice && <p className="inline-notice">{notice}</p>}
  </>;
}
