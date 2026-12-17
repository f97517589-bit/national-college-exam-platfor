import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "بوابة الاختبارات التفاعلية الموحدة | الكلية الوطنية",
  description: "بوابة الاختبارات التفاعلية الموحدة لطلاب الكلية الوطنية الجامعية للعلوم الصحية",
  manifest: "/manifest.json",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}