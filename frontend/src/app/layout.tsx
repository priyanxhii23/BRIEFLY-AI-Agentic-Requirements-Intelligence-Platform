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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f2fc" },
    { media: "(prefers-color-scheme: dark)", color: "#24101f" },
  ],
};

// Applies the saved (or system) theme before first paint to avoid a flash.
const themeScript = `(function(){try{var t=localStorage.getItem('briefly-theme');if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${serif.variable} ${body.variable} ${label.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="theme-fade">{children}</body>
    </html>
  );
}
