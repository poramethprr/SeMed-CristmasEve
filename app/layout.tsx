import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Sans_Thai, Mali } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const thai = Noto_Sans_Thai({
  variable: "--font-thai",
  subsets: ["thai", "latin"],
});

const hand = Mali({
  variable: "--font-hand",
  subsets: ["thai", "latin"],
  weight: ["400", "600"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#0b1224",
};

export const metadata: Metadata = {
  title: "Christmas Event 2026 🎄",
  description: "ต้นคริสต์มาส 3D ขององค์กร — รดน้ำ แต่งต้นไม้ และเขียนคำอธิษฐาน",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="th"
      className={`${thai.variable} ${hand.variable} ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
