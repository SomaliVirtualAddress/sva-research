import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { SiteHeader } from '@/components/site-header';
import { ThemeSync } from '@/components/theme-sync';
import './globals.css';
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const manrope = localFont({ src: '../fonts/Manrope-Variable.woff2', variable: '--font-manrope', weight: '200 800' });
const noto = localFont({ src: '../fonts/NotoSans-Variable.woff2', variable: '--font-noto', weight: '100 900' });
const jetbrains = localFont({ src: '../fonts/JetBrainsMono-Variable.woff2', variable: '--font-jetbrains', weight: '100 800' });

export const metadata: Metadata = {
  title: { default: 'SVA Research', template: '%s · SVA Research' },
  description: 'Somali Virtual Address algorithm research: encoder, decoder, grid and map library comparison.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={cn(manrope.variable, noto.variable, jetbrains.variable, "font-sans", geist.variable)} suppressHydrationWarning>
      <body className="flex min-h-full flex-col antialiased">
        <ThemeSync />
        <SiteHeader />
        <div className="flex flex-1 flex-col">{children}</div>
      </body>
    </html>
  );
}
