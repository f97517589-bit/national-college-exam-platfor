"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const specialties = [
  "المختبرات الطبية",
  "التمريض",
  "الصيدلة",
  "القبالة",
  "طب الأسنان",
  "التخدير",
  "الأشعة",
  "المساعد الطبي",
];

export default function Home() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [user, setUser] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setUser(data.user?.email ?? null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user.email ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  async function signIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) {
      setMessage("أضف إعدادات Supabase في متغيرات Vercel أولاً.");
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setMessage(error ? error.message : "تم تسجيل الدخول.");
  }

  return (
    <main className="shell">
      <header className="top">
        <div className="mark">و</div>
        <div>
          <strong>الكلية الوطنية الجامعية للعلوم الصحية</strong>
          <small>منصة الاختبارات الإلكترونية</small>
        </div>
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
        <span className="eyebrow">المسارات الأكاديمية</span>
        <h2>اختر تخصصك</h2>
        <div className="grid">
          {specialties.map((specialty, index) => (
            <article className="specialty" key={specialty}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <b>{specialty}</b>
              <small>4 مستويات · فصلان دراسيان</small>
            </article>
          ))}
        </div>
      </section>

      <section className="login">
        <div>
          <span className="eyebrow">بوابة المشرفين</span>
          <h2>دخول الإدارة</h2>
          <p>سجّل الدخول بحسابك المصرح لإدارة محتوى المنصة.</p>
        </div>
        {user ? (
          <p className="notice">تم تسجيل الدخول: {user}</p>
        ) : (
          <form onSubmit={signIn}>
            <input type="email" placeholder="البريد الإلكتروني" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input type="password" placeholder="كلمة المرور" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="submit">تسجيل الدخول</button>
            {message && <small>{message}</small>}
          </form>
        )}
      </section>

      <footer>إعداد وتصميم وتطوير: بسام عبدالله قادر المنصوري</footer>
    </main>
  );
}