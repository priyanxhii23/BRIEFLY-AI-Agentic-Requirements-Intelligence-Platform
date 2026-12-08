import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "@xyflow/react/dist/style.css";
import "./globals.css";

// Editorial serif for headings, a clean sans for reading, a technical grotesk for labels and numbers.
const serif = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz", "SOFT"], variable: "--font-serif" });
const body = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-body" });
const label = Space_Grotesk({ subsets: ["latin"], variable: "--font-label" });

export const metadata: Metadata = {
  title: "BRIEFLY AI: Clarity before code",
  description:
    "Turn scattered thoughts, vague requests and incomplete ideas into evidence-backed briefs that are ready to build.",
};

export const viewport: Viewport = {
  themeColor: "#24101f",
};

// Applies the saved theme before first paint (no flash). New visitors start in the dark world.
const themeScript = `(function(){var t='dark';try{var s=localStorage.getItem('briefly-theme');if(s==='light'||s==='dark')t=s}catch(e){}document.documentElement.dataset.theme=t})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" className={`${serif.variable} ${body.variable} ${label.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="theme-fade">{children}</body>
    </html>
  );
}
