import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { HolidayProvider } from "@/components/providers/holiday-provider";
import { TelegramProvider } from "@/components/providers/telegram-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sweet Santa Bot",
  description: "Telegram Mini App for Secret Santa",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <TelegramProvider>
          <HolidayProvider>
            {children}
            <Toaster />
          </HolidayProvider>
        </TelegramProvider>
      </body>
    </html>
  );
}
