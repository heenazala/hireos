import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title:       'HireOS — The Cognitive Architect for Modern Recruitment',
  description: 'AI-powered recruitment platform. Parse resumes, score candidates, schedule interviews — all in one terminal.',
  keywords:    'AI recruitment, hiring platform, resume parsing, candidate matching, ATS replacement',
  openGraph: {
    title:       'HireOS — AI Recruitment Platform',
    description: 'Replace your ATS, LinkedIn sourcing, and manual screening with one AI platform.',
    type:        'website',
    url:         'https://hireos.io',
  },
};

export default function WebsiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Berkeley+Mono&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body className={`${inter.variable} font-sans bg-background text-on-surface antialiased`}>
        {children}
      </body>
    </html>
  );
}
