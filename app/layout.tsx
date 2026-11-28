import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Public_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const publicSans = Public_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'FinSight Contábil AI — Análise Fundamentalista Executiva',
  description:
    'Plataforma executiva de análise fundamentalista de demonstrações contábeis brasileiras (CPC 00/26, Assaf Neto, Liquidez, Estrutura de Capital, Rentabilidade e Simulador de Sensibilidade).',
  openGraph: {
    title: 'FinSight Contábil AI — Análise Fundamentalista Executiva',
    description:
      'Plataforma executiva de análise fundamentalista de demonstrações contábeis brasileiras (CPC 00/26, Assaf Neto, Liquidez, Estrutura de Capital, Rentabilidade e Simulador de Sensibilidade).',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FinSight Contábil AI — Análise Fundamentalista Executiva',
    description:
      'Análise de Balanço Patrimonial, DRE e Balancetes com diagnóstico executivo, indicadores fundamentalistas e simulador de sensibilidade.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      className={`${plusJakartaSans.variable} ${publicSans.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#F8FAFC] text-[#0F172A] font-sans antialiased selection:bg-slate-900 selection:text-white"
      >
        {children}
      </body>
    </html>
  );
}
