import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title:       'HireOS — Find Your Next Role',
  description: 'AI-powered job matching platform. Upload your resume, get matched to the right opportunities.',
  keywords:    'jobs, hiring, AI matching, career, recruitment',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Berkeley+Mono&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body className={`${inter.variable} font-sans bg-background text-on-surface antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

// Providers placeholder — filled with QueryClient, SessionProvider etc.
function Providers({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
