import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ConfigAmplify } from "@/components/configAmplify";
import type { Viewport } from "next";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0B0B0C",
};

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LIFT",
  description: "Track your sets easily across your mobile devices.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon-192.png",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="h-dvh flex flex-col overflow-hidden">
        <ConfigAmplify />
        {children}
      </body>
    </html>
  );
}
