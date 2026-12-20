import '@fontsource-variable/vazirmatn';
import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'کاربان — همراه کار', description: 'کاریابی مهارت‌محور' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body className="font-sans">{children}</body>
    </html>
  );
}
