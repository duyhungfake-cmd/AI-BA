import type { Metadata } from 'next';
import { Be_Vietnam_Pro, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/lib/store';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { AiMentorFab } from '@/components/AiMentorFab';
import { Toast } from '@/components/Toast';

const beVietnam = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-be-vietnam',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'PREP AI-BA — Nền tảng Học & Luyện tập AI Engineer & Business Analyst',
  description:
    'Nền tảng học và luyện tập thông minh giúp sinh viên HTTT chinh phục lộ trình 20 tháng GenAI / AI Engineer kết hợp tư duy Business Analyst.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${beVietnam.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-[100dvh] flex flex-col bg-white text-slate-800 antialiased">
        <AppProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <AiMentorFab />
          <Toast />
        </AppProvider>
      </body>
    </html>
  );
}
