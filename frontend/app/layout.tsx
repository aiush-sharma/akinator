import type { Metadata } from "next";
import { Fredoka, Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/Toast";
import { GameProvider } from "@/context/GameContext";

const fredoka = Fredoka({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600"],
});

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "MindSpark",
  description:
    "MindSpark is a playful character-guessing game. Answer a few questions and see if it can read your mind.",
};

const themeInitScript = `
(() => {
  try {
    const stored = localStorage.getItem('mindspark-theme');
    const theme = stored === 'light' || stored === 'dark'
      ? stored
      : (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  } catch {
    document.documentElement.dataset.theme = 'dark';
    document.documentElement.style.colorScheme = 'dark';
  }
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fredoka.variable} ${inter.variable} h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full">
        <div className="ambient-backdrop" aria-hidden="true" />
        <ToastProvider>
          <GameProvider>{children}</GameProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
