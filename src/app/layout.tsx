import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ExamVault - Bilingual Lecture Notes Extractor & Study Hub",
  description: "Extract clean English notes from Hindi/English lecture slides with side-by-side verification.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="h-full overflow-hidden bg-slate-100 text-slate-900">{children}</body>
    </html>
  );
}
