import type { Metadata } from "next";
import { SiteNav } from "./components/SiteNav";
import "./globals.css"; 
import { Toaster } from "sonner";
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { locales } from "@/navigation";

import { CurrencyProvider } from "@/app/[locale]/context/CurrencyContext";

export const metadata: Metadata = {
  title: "Rentaro | Каталог автомобилей",
  description: "Премиальный каталог автомобилей Rentaro",
  icons: {
    icon: "/rentaro-logo.ico",
    shortcut: "/rentaro-logo.ico",
  },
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
      className="w-full antialiased"
    >
      <body className="flex min-h-screen w-full flex-col bg-[#0B0B0B] text-white">
        <NextIntlClientProvider messages={messages} locale={locale}>
          <CurrencyProvider>
            <SiteNav />
            <div className="w-full flex-1">
              {children}
            </div>
            <Toaster richColors position="top-right" closeButton />
          </CurrencyProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
