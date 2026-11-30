import type { Metadata } from "next";
import { Archivo, Inter_Tight } from "next/font/google";
import { BRAND_NAME } from "@app/types";
import { AppToaster } from "@/components/layout/app-toaster";
import "./globals.css";

const interTight = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-inter-tight",
  display: "swap",
});

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: `${BRAND_NAME} — See Beyond the Image`,
  description:
    "FaceLens is a visual intelligence platform for organizing private image collections and performing visual similarity searches across user-provided datasets.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${interTight.variable} ${archivo.variable}`}>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        {children}
        <AppToaster />
      </body>
    </html>
  );
}
