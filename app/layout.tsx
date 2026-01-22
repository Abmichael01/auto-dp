import type { Metadata } from "next";
import { Quicksand, JetBrains_Mono } from "next/font/google";
import "./globals.css";

import { ToastProvider } from "@/components/toast-provider";
import { Providers } from "@/components/providers";
import { WebSocketListener } from "@/components/websocket-listener";

const sans = Quicksand({
  variable: "--font-sans",
  subsets: ["latin"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AutoDp",
  description: "Self-Hosted Platform as a Service",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${sans.variable} ${mono.variable} antialiased bg-black text-white font-sans`}
      >
        <Providers>
          <WebSocketListener />
          {children}
          <ToastProvider />
        </Providers>
      </body>
    </html>
  );
}
