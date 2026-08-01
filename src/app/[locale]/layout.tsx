// src/app/[locale]/layout.tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteNav } from "./components/SiteNav";
import "./globals.css"; 
import { Toaster } from "sonner";
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { locales } from "@/navigation";

import { CurrencyProvider } from "@/app/[locale]/context/CurrencyContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Rentaro | Каталог автомобилей",
  description: "Премиальный каталог автомобилей Rentaro",
};

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>; 
}>) {
  const { locale } = await params;

  if (!(locales as readonly string[]).includes(locale)) {
    notFound();
  }

  const messages = await getMessages();

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#0B0B0B] text-white">
        <NextIntlClientProvider messages={messages} locale={locale}>
          {/* 2. Оборачиваем в CurrencyProvider, чтобы контекст был доступен везде */}
          <CurrencyProvider>
            <SiteNav />
            {children}
            <Toaster richColors position="top-right" closeButton />
          </CurrencyProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
