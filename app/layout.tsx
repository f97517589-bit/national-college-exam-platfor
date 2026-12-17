import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "منصة الاختبارات الإلكترونية | الكلية الوطنية",
  description: "منصة الاختبارات الإلكترونية للكلية الوطنية الجامعية للعلوم الصحية",
  manifest: "/manifest.json",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}